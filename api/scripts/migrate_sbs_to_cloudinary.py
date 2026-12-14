"""Migrate local SBS Supabase Storage backup photos to Cloudinary and rewrite DB URLs.

Usage:
    python scripts/migrate_sbs_to_cloudinary.py --dry-run
    python scripts/migrate_sbs_to_cloudinary.py --delete-local

Reads Cloudinary credentials from `web/.env.local` (or env vars) and PostgreSQL
`DATABASE_URL` from `api/.env`.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import mimetypes
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request
import uuid
from pathlib import Path

from dotenv import load_dotenv
import psycopg


ROOT_DIR = Path(__file__).resolve().parent.parent.parent
WEB_ENV_PATH = ROOT_DIR / "web" / ".env.local"
API_ENV_PATH = ROOT_DIR / "api" / ".env"
DEFAULT_SBS_DIR = ROOT_DIR / "SBS"

SUPABASE_PUBLIC_URL_RE = re.compile(
    r"https://[a-z0-9-]+\.supabase\.co/storage/v1/object/public/([^\s\"'<>\\]+)",
    re.IGNORECASE,
)


def load_credentials() -> tuple[str, str, str, str, str]:
    load_dotenv(API_ENV_PATH)
    load_dotenv(WEB_ENV_PATH, override=False)

    cloud_name = os.getenv("CLOUDINARY_CLOUD_NAME", "").strip()
    api_key = os.getenv("CLOUDINARY_API_KEY", "").strip()
    api_secret = os.getenv("CLOUDINARY_API_SECRET", "").strip()
    base_folder = os.getenv("CLOUDINARY_BASE_FOLDER", "onenine").strip("/") or "onenine"
    db_url = os.getenv("DATABASE_URL", "").strip()

    if not cloud_name or not api_key or not api_secret:
        raise RuntimeError(
            "Missing CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, or CLOUDINARY_API_SECRET in web/.env.local"
        )
    if not db_url:
        raise RuntimeError("Missing DATABASE_URL in api/.env")

    return cloud_name, api_key, api_secret, base_folder, db_url


def verify_cloudinary_credentials(cloud_name: str, api_key: str, api_secret: str) -> None:
    import base64

    token = base64.b64encode(f"{api_key}:{api_secret}".encode("utf-8")).decode("ascii")
    req = urllib.request.Request(
        f"https://api.cloudinary.com/v1_1/{cloud_name}/usage",
        headers={"Authorization": f"Basic {token}"},
    )
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            if resp.status != 200:
                raise RuntimeError(f"Cloudinary usage check returned HTTP {resp.status}")
    except urllib.error.HTTPError as err:
        body = err.read().decode("utf-8", errors="ignore")
        raise RuntimeError(
            f"Cloudinary authentication failed for cloud_name='{cloud_name}' "
            f"(HTTP {err.code}): {body}. Check CLOUDINARY_CLOUD_NAME in web/.env.local "
            f"(make sure it is your Dashboard Cloud Name, not an API key label like 'Root')."
        ) from err


def fetch_existing_cloudinary_resources(
    cloud_name: str, api_key: str, api_secret: str, prefix: str
) -> dict[str, str]:
    """Return {public_id: optimized_secure_url} for assets already in Cloudinary."""
    import base64
    import urllib.parse

    token = base64.b64encode(f"{api_key}:{api_secret}".encode("utf-8")).decode("ascii")
    existing: dict[str, str] = {}
    next_cursor: str | None = None

    while True:
        params: dict[str, str] = {"prefix": prefix, "max_results": "500"}
        if next_cursor:
            params["next_cursor"] = next_cursor
        qs = urllib.parse.urlencode(params)
        req = urllib.request.Request(
            f"https://api.cloudinary.com/v1_1/{cloud_name}/resources/image/upload?{qs}",
            headers={"Authorization": f"Basic {token}"},
        )
        with urllib.request.urlopen(req, timeout=30) as resp:
            payload = json.loads(resp.read().decode("utf-8"))
        for item in payload.get("resources", []):
            pid = item.get("public_id")
            url = item.get("secure_url")
            if pid and url:
                existing[pid] = add_auto_optimization(url, url)
        next_cursor = payload.get("next_cursor")
        if not next_cursor:
            break

    return existing


def ensure_under_max_bytes(file_path: Path, tmp_dir: Path, max_bytes: int = 10_000_000) -> Path:
    """Re-encode large JPEG/PNG images below Cloudinary's 10 MB free-tier upload cap."""
    if file_path.stat().st_size <= max_bytes:
        return file_path

    out_path = tmp_dir / f"{file_path.stem}_optimized.jpg"
    for quality in (92, 85, 78, 70):
        ps_script = (
            "Add-Type -AssemblyName System.Drawing; "
            f"$img = [System.Drawing.Image]::FromFile('{str(file_path).replace(chr(39), chr(39)*2)}'); "
            "$enc = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }; "
            "$ep = New-Object System.Drawing.Imaging.EncoderParameters(1); "
            f"$ep.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality, [long]{quality}); "
            f"$img.Save('{str(out_path).replace(chr(39), chr(39)*2)}', $enc, $ep); "
            "$img.Dispose();"
        )
        subprocess.run(
            ["powershell", "-NoProfile", "-Command", ps_script],
            check=True,
            capture_output=True,
            text=True,
        )
        if out_path.exists() and out_path.stat().st_size <= max_bytes:
            print(
                f"  Compressed oversized file {file_path.name} "
                f"({file_path.stat().st_size / 1_048_576:.2f} MB -> {out_path.stat().st_size / 1_048_576:.2f} MB at Q={quality})"
            )
            return out_path

    raise RuntimeError(f"Could not compress {file_path.name} below {max_bytes} bytes")


def add_auto_optimization(secure_url: str, filename: str) -> str:
    lower = filename.lower()
    if lower.endswith(".svg") or lower.endswith(".ico"):
        return secure_url
    marker = "/image/upload/"
    if marker not in secure_url:
        return secure_url
    idx = secure_url.find(marker) + len(marker)
    rest = secure_url[idx:]
    if rest.startswith("f_auto,q_auto/"):
        return secure_url
    return f"{secure_url[:idx]}f_auto,q_auto/{rest}"


def encode_multipart(fields: dict[str, str], file_path: Path) -> tuple[bytes, str]:
    boundary = f"----CodexBoundary{uuid.uuid4().hex}"
    chunks: list[bytes] = []
    for k, v in fields.items():
        chunks.append(f"--{boundary}\r\n".encode("utf-8"))
        chunks.append(
            f'Content-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode("utf-8")
        )

    mime_type = mimetypes.guess_type(file_path.name)[0] or "application/octet-stream"
    chunks.append(f"--{boundary}\r\n".encode("utf-8"))
    chunks.append(
        (
            f'Content-Disposition: form-data; name="file"; filename="{file_path.name}"\r\n'
            f"Content-Type: {mime_type}\r\n\r\n"
        ).encode("utf-8")
    )
    chunks.append(file_path.read_bytes())
    chunks.append(f"\r\n--{boundary}--\r\n".encode("utf-8"))
    return b"".join(chunks), f"multipart/form-data; boundary={boundary}"


def upload_file_to_cloudinary(
    file_path: Path,
    folder: str,
    public_id: str,
    cloud_name: str,
    api_key: str,
    api_secret: str,
) -> str:
    timestamp = str(int(time.time()))
    sign_params = {
        "folder": folder,
        "overwrite": "true",
        "public_id": public_id,
        "timestamp": timestamp,
        "unique_filename": "false",
    }
    sorted_pairs = "&".join(f"{k}={sign_params[k]}" for k in sorted(sign_params))
    signature = hashlib.sha1(f"{sorted_pairs}{api_secret}".encode("utf-8")).hexdigest()

    fields = {
        **sign_params,
        "api_key": api_key,
        "signature": signature,
    }
    body, content_type = encode_multipart(fields, file_path)
    req = urllib.request.Request(
        f"https://api.cloudinary.com/v1_1/{cloud_name}/image/upload",
        data=body,
        headers={"Content-Type": content_type},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=60) as resp:
            payload = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as err:
        detail = err.read().decode("utf-8", errors="ignore")
        raise RuntimeError(f"Failed uploading {file_path}: HTTP {err.code} {detail}") from err

    secure_url = payload.get("secure_url")
    if not secure_url:
        raise RuntimeError(f"Cloudinary returned no secure_url for {file_path}: {payload}")
    return add_auto_optimization(secure_url, file_path.name)


def build_public_id(filename: str) -> str:
    stem = Path(filename).stem
    safe = re.sub(r"[^a-zA-Z0-9._-]", "_", stem).strip("_")
    return safe or f"asset_{int(time.time())}"


def verify_url_reachable(url: str) -> None:
    req = urllib.request.Request(url, method="HEAD")
    with urllib.request.urlopen(req, timeout=15) as resp:
        if resp.status >= 400:
            raise RuntimeError(f"URL check failed ({resp.status}): {url}")


def collect_live_db_urls(conn: psycopg.Connection) -> set[str]:
    urls: set[str] = set()
    content_tables = ("pages", "site_settings", "services", "resources", "testimonials", "gallery_tabs")
    with conn.cursor() as cur:
        for table in content_tables:
            cur.execute(f'SELECT * FROM "{table}"')
            for row in cur.fetchall():
                serialized = json.dumps(row, default=str)
                for match in re.finditer(
                    r"https://[a-z0-9-]+\.supabase\.co/storage/v1/object/public/[^\s\"'<>\\]+",
                    serialized,
                    re.IGNORECASE,
                ):
                    urls.add(match.group(0))
    return urls


def rewrite_db_urls(conn: psycopg.Connection, url_map_by_relpath: dict[str, str], dry_run: bool) -> dict[str, int]:
    """Rewrite all Supabase Storage public URLs across live content tables."""
    replacements = 0
    rows_updated: dict[str, int] = {}

    def replace_match(m: re.Match[str]) -> str:
        nonlocal replacements
        full_path = m.group(1)  # e.g. lirisha/about/foo.png or lirisha-assets/homepage/bar.jpg
        parts = full_path.split("/", 1)
        rel_path = parts[1] if len(parts) > 1 else parts[0]
        if rel_path in url_map_by_relpath:
            replacements += 1
            return url_map_by_relpath[rel_path]
        filename = rel_path.split("/")[-1]
        for candidate_rel, new_url in url_map_by_relpath.items():
            if candidate_rel.endswith(f"/{filename}") or candidate_rel == filename:
                replacements += 1
                return new_url
        return m.group(0)

    def rewrite_value(val):
        if isinstance(val, str):
            return SUPABASE_PUBLIC_URL_RE.sub(replace_match, val)
        if isinstance(val, list):
            return [rewrite_value(v) for v in val]
        if isinstance(val, dict):
            return {k: rewrite_value(v) for k, v in val.items()}
        return val

    with conn.cursor() as cur:
        # 1. pages
        cur.execute("SELECT slug, hero, sections FROM pages")
        for slug, hero, sections in cur.fetchall():
            new_hero = rewrite_value(hero)
            new_sections = rewrite_value(sections)
            if new_hero != hero or new_sections != sections:
                rows_updated["pages"] = rows_updated.get("pages", 0) + 1
                if not dry_run:
                    cur.execute(
                        "UPDATE pages SET hero = %s::jsonb, sections = %s::jsonb, updated_at = CURRENT_TIMESTAMP WHERE slug = %s",
                        (json.dumps(new_hero), json.dumps(new_sections), slug),
                    )

        # 2. site_settings
        cur.execute("SELECT key, value, metadata FROM site_settings")
        for key, value, metadata in cur.fetchall():
            new_val = rewrite_value(value)
            new_meta = rewrite_value(metadata)
            if new_val != value or new_meta != metadata:
                rows_updated["site_settings"] = rows_updated.get("site_settings", 0) + 1
                if not dry_run:
                    cur.execute(
                        "UPDATE site_settings SET value = %s, metadata = %s::jsonb, updated_at = CURRENT_TIMESTAMP WHERE key = %s",
                        (new_val, json.dumps(new_meta), key),
                    )

        # 3. services
        cur.execute(
            "SELECT id, hero_image, before_src, after_src, deliverables, key_benefits, sub_services FROM services"
        )
        for row in cur.fetchall():
            sid, hero_image, before_src, after_src, deliverables, key_benefits, sub_services = row
            nh = rewrite_value(hero_image)
            nb = rewrite_value(before_src)
            na = rewrite_value(after_src)
            nd = rewrite_value(deliverables)
            nk = rewrite_value(key_benefits)
            ns = rewrite_value(sub_services)
            if (nh, nb, na, nd, nk, ns) != (
                hero_image, before_src, after_src, deliverables, key_benefits, sub_services
            ):
                rows_updated["services"] = rows_updated.get("services", 0) + 1
                if not dry_run:
                    cur.execute(
                        """UPDATE services
                           SET hero_image=%s, before_src=%s, after_src=%s,
                               deliverables=%s::jsonb, key_benefits=%s::jsonb, sub_services=%s::jsonb,
                               updated_at=CURRENT_TIMESTAMP
                           WHERE id=%s""",
                        (nh, nb, na, json.dumps(nd), json.dumps(nk), json.dumps(ns), sid),
                    )

        # 4. resources
        cur.execute("SELECT id, image, content, client_details FROM resources")
        for rid, image, content, client_details in cur.fetchall():
            ni = rewrite_value(image)
            nc = rewrite_value(content)
            ncd = rewrite_value(client_details)
            if (ni, nc, ncd) != (image, content, client_details):
                rows_updated["resources"] = rows_updated.get("resources", 0) + 1
                if not dry_run:
                    cur.execute(
                        "UPDATE resources SET image=%s, content=%s, client_details=%s::jsonb, updated_at=CURRENT_TIMESTAMP WHERE id=%s",
                        (ni, nc, json.dumps(ncd), rid),
                    )

        # 5. testimonials
        cur.execute("SELECT id, avatar FROM testimonials")
        for tid, avatar in cur.fetchall():
            na = rewrite_value(avatar)
            if na != avatar:
                rows_updated["testimonials"] = rows_updated.get("testimonials", 0) + 1
                if not dry_run:
                    cur.execute("UPDATE testimonials SET avatar=%s WHERE id=%s", (na, tid))

        # 6. gallery_tabs
        cur.execute("SELECT id, items FROM gallery_tabs")
        for gid, items in cur.fetchall():
            ni = rewrite_value(items)
            if ni != items:
                rows_updated["gallery_tabs"] = rows_updated.get("gallery_tabs", 0) + 1
                if not dry_run:
                    cur.execute("UPDATE gallery_tabs SET items=%s::jsonb WHERE id=%s", (json.dumps(ni), gid))

    if not dry_run:
        conn.commit()
    rows_updated["_url_replacements"] = replacements
    return rows_updated


def main() -> int:
    parser = argparse.ArgumentParser(description="Upload SBS Supabase backup to Cloudinary and update DB URLs.")
    parser.add_argument("--sbs-dir", type=Path, default=DEFAULT_SBS_DIR, help="Path to local SBS backup directory.")
    parser.add_argument("--dry-run", action="store_true", help="Inspect without uploading or changing DB/files.")
    parser.add_argument(
        "--delete-local",
        action="store_true",
        help="Delete the local SBS directory after all uploads and DB updates succeed.",
    )
    parser.add_argument(
        "--force-reupload",
        action="store_true",
        help="Re-upload files even if their public_id already exists in Cloudinary.",
    )
    args = parser.parse_args()

    cloud_name, api_key, api_secret, base_folder, db_url = load_credentials()
    sbs_dir: Path = args.sbs_dir

    if not sbs_dir.exists():
        print(f"ERROR: SBS folder not found at {sbs_dir}")
        return 1

    local_files = sorted(p for p in sbs_dir.rglob("*") if p.is_file())
    print(f"Found {len(local_files)} files in {sbs_dir}")

    existing_resources: dict[str, str] = {}
    if not args.dry_run:
        print(f"Verifying Cloudinary credentials for cloud_name='{cloud_name}'...")
        verify_cloudinary_credentials(cloud_name, api_key, api_secret)
        print("Cloudinary credentials verified OK.")
        if not args.force_reupload:
            existing_resources = fetch_existing_cloudinary_resources(
                cloud_name, api_key, api_secret, base_folder
            )
            print(f"Found {len(existing_resources)} existing assets in Cloudinary under '{base_folder}/'.")

    relpath_to_cloudinary: dict[str, str] = {}

    with psycopg.connect(db_url) as conn, tempfile.TemporaryDirectory() as tmpdir:
        tmp_path = Path(tmpdir)
        live_db_urls = collect_live_db_urls(conn)
        print(f"Found {len(live_db_urls)} unique live Supabase Storage URLs in DB.")

        # 1. Upload every file in local SBS folder (skipping already-uploaded assets unless --force-reupload)
        for idx, file_path in enumerate(local_files, start=1):
            rel_posix = file_path.relative_to(sbs_dir).as_posix()
            sub_folder = file_path.parent.relative_to(sbs_dir).as_posix()
            target_folder = base_folder if sub_folder == "." else f"{base_folder}/{sub_folder}"
            public_id = build_public_id(file_path.name)
            full_public_id = f"{target_folder}/{public_id}"

            if args.dry_run:
                print(f"  [DRY-RUN {idx}/{len(local_files)}] {rel_posix} -> {full_public_id}")
                relpath_to_cloudinary[rel_posix] = f"https://res.cloudinary.com/{cloud_name}/image/upload/f_auto,q_auto/{full_public_id}{file_path.suffix}"
            elif not args.force_reupload and full_public_id in existing_resources:
                relpath_to_cloudinary[rel_posix] = existing_resources[full_public_id]
                print(f"  [{idx}/{len(local_files)}] Skipped (already in Cloudinary) {rel_posix}")
            else:
                upload_source = ensure_under_max_bytes(file_path, tmp_path)
                new_url = upload_file_to_cloudinary(
                    upload_source, target_folder, public_id, cloud_name, api_key, api_secret
                )
                relpath_to_cloudinary[rel_posix] = new_url
                print(f"  [{idx}/{len(local_files)}] Uploaded {rel_posix} -> {new_url}")

        # 2. Check for any live DB URLs pointing to older buckets not inside SBS (e.g. lirisha-assets/*)
        missing_live_urls: list[tuple[str, str]] = []
        for db_url_item in sorted(live_db_urls):
            match = SUPABASE_PUBLIC_URL_RE.match(db_url_item)
            if not match:
                continue
            full_path = match.group(1)
            rel = full_path.split("/", 1)[1] if "/" in full_path else full_path
            if rel not in relpath_to_cloudinary:
                missing_live_urls.append((db_url_item, rel))

        if missing_live_urls:
            print(f"\nFound {len(missing_live_urls)} live DB URLs not in local SBS folder; migrating directly from URL:")
            for orig_url, rel in missing_live_urls:
                filename = rel.split("/")[-1]
                sub_folder = "/".join(rel.split("/")[:-1]) or "homepage"
                target_folder = f"{base_folder}/{sub_folder}"
                public_id = build_public_id(filename)
                full_public_id = f"{target_folder}/{public_id}"
                if args.dry_run:
                    print(f"  [DRY-RUN EXTRA] {orig_url} -> {full_public_id}")
                    relpath_to_cloudinary[rel] = f"https://res.cloudinary.com/{cloud_name}/image/upload/f_auto,q_auto/{full_public_id}"
                elif not args.force_reupload and full_public_id in existing_resources:
                    relpath_to_cloudinary[rel] = existing_resources[full_public_id]
                    print(f"  [EXTRA] Skipped (already in Cloudinary) {rel} -> {existing_resources[full_public_id]}")
                else:
                    dl_file = tmp_path / filename
                    urllib.request.urlretrieve(orig_url, dl_file)
                    upload_source = ensure_under_max_bytes(dl_file, tmp_path)
                    new_url = upload_file_to_cloudinary(
                        upload_source, target_folder, public_id, cloud_name, api_key, api_secret
                    )
                    relpath_to_cloudinary[rel] = new_url
                    print(f"  [EXTRA] Migrated {rel} -> {new_url}")

        # 3. Rewrite DB URLs
        stats = rewrite_db_urls(conn, relpath_to_cloudinary, dry_run=args.dry_run)
        print("\nDatabase rewrite summary:", stats)

        if not args.dry_run:
            remaining = collect_live_db_urls(conn)
            print(f"Remaining Supabase Storage URLs in live content tables: {len(remaining)}")
            if remaining:
                print("WARNING: Some Supabase URLs were not rewritten:", remaining)
                return 2

            # Verify every rewritten URL used in DB is reachable
            unique_target_urls = set()
            for r in live_db_urls:
                m = SUPABASE_PUBLIC_URL_RE.match(r)
                if m:
                    rel = m.group(1).split("/", 1)[1]
                    if rel in relpath_to_cloudinary:
                        unique_target_urls.add(relpath_to_cloudinary[rel])
            print(f"Verifying {len(unique_target_urls)} live Cloudinary URLs respond HTTP 200...")
            for target_url in sorted(unique_target_urls):
                verify_url_reachable(target_url)
            print("All live Cloudinary URLs verified reachable!")

    if args.delete_local and not args.dry_run:
        shutil.rmtree(sbs_dir)
        print(f"Deleted local backup folder: {sbs_dir}")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
