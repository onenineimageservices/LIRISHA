"""Migrate all remaining local image paths (/Portfolio/..., /images/...) in PostgreSQL to Cloudinary.

Sources:
1. Local files under `web/public/...`
2. Deleted `/Portfolio/...` files recovered from git commit `1c5885c~1`

Usage:
    python scripts/migrate_local_images_to_cloudinary.py --dry-run
    python scripts/migrate_local_images_to_cloudinary.py
"""
from __future__ import annotations

import argparse
import base64
import hashlib
import json
import mimetypes
import os
import re
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request
import uuid
from pathlib import Path

from dotenv import load_dotenv
import psycopg

ROOT_DIR = Path(__file__).resolve().parent.parent.parent
WEB_DIR = ROOT_DIR / "web"
PUBLIC_DIR = WEB_DIR / "public"
WEB_ENV_PATH = WEB_DIR / ".env.local"
API_ENV_PATH = ROOT_DIR / "api" / ".env"
SEED_DATA_DIR = ROOT_DIR / "api" / "scripts" / "seed_data"
GIT_PORTFOLIO_COMMIT = "1c5885c~1"

LOCAL_IMAGE_RE = re.compile(
    r"^/(?:Portfolio|images)/.+\.(?:jpe?g|png|webp|gif|svg|ico|avif)$",
    re.IGNORECASE,
)

ALIAS_SOURCE_MAP = {
    "/images/about/test4.webp": "images/about/test1.webp",
    "/images/contact/contact-banner.webp": "images/banner-contact-us.webp",
}


def load_credentials() -> tuple[str, str, str, str, str]:
    load_dotenv(API_ENV_PATH)
    load_dotenv(WEB_ENV_PATH, override=False)

    cloud_name = os.getenv("CLOUDINARY_CLOUD_NAME", "").strip()
    api_key = os.getenv("CLOUDINARY_API_KEY", "").strip()
    api_secret = os.getenv("CLOUDINARY_API_SECRET", "").strip()
    base_folder = os.getenv("CLOUDINARY_BASE_FOLDER", "onenine").strip("/") or "onenine"
    db_url = os.getenv("DATABASE_URL", "").strip()

    if not cloud_name or not api_key or not api_secret:
        raise RuntimeError("Missing Cloudinary credentials in web/.env.local")
    if not db_url:
        raise RuntimeError("Missing DATABASE_URL in api/.env")

    return cloud_name, api_key, api_secret, base_folder, db_url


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


def fetch_existing_cloudinary_resources(
    cloud_name: str, api_key: str, api_secret: str, prefix: str
) -> dict[str, str]:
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


def build_public_id(rel_path: str) -> tuple[str, str]:
    clean = rel_path.lstrip("/")
    parts = clean.split("/")
    filename = parts[-1]
    sub_parts = [re.sub(r"[^a-zA-Z0-9_-]", "_", p).strip("_") for p in parts[:-1]]
    folder_suffix = "/".join(p for p in sub_parts if p) or "misc"
    stem = Path(filename).stem
    safe_stem = re.sub(r"[^a-zA-Z0-9._-]", "_", stem).strip("_") or f"asset_{int(time.time())}"
    return folder_suffix.lower(), safe_stem


def ensure_cloudinary_limits(file_path: Path, tmp_dir: Path, max_bytes: int = 9_500_000) -> Path:
    size = file_path.stat().st_size
    ext = file_path.suffix.lower()
    if ext in (".svg", ".ico"):
        return file_path

    # Always check pixel dimensions & size via System.Drawing on Windows if file > 4 MB or potentially huge
    if size <= max_bytes:
        try:
            ps_dim = (
                "Add-Type -AssemblyName System.Drawing; "
                f"$img = [System.Drawing.Image]::FromFile('{str(file_path).replace(chr(39), chr(39)*2)}'); "
                "Write-Output ($img.Width * $img.Height); "
                "$img.Dispose();"
            )
            res = subprocess.run(
                ["powershell", "-NoProfile", "-Command", ps_dim],
                check=True,
                capture_output=True,
                text=True,
            )
            pixels = int((res.stdout or "0").strip().splitlines()[-1])
            if pixels <= 20_000_000:
                return file_path
        except Exception:
            if size <= max_bytes:
                return file_path

    out_path = tmp_dir / f"{file_path.stem}_cld.jpg"
    for max_edge, quality in ((3200, 90), (2600, 86), (2200, 82), (1800, 76)):
        ps_script = (
            "Add-Type -AssemblyName System.Drawing; "
            f"$src = [System.Drawing.Image]::FromFile('{str(file_path).replace(chr(39), chr(39)*2)}'); "
            "$w = $src.Width; $h = $src.Height; "
            f"$scale = [Math]::Min(1.0, {max_edge}.0 / [Math]::Max($w, $h)); "
            "$nw = [int][Math]::Round($w * $scale); $nh = [int][Math]::Round($h * $scale); "
            "$bmp = New-Object System.Drawing.Bitmap($nw, $nh); "
            "$g = [System.Drawing.Graphics]::FromImage($bmp); "
            "$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic; "
            "$g.DrawImage($src, 0, 0, $nw, $nh); "
            "$enc = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }; "
            "$ep = New-Object System.Drawing.Imaging.EncoderParameters(1); "
            f"$ep.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality, [long]{quality}); "
            f"$bmp.Save('{str(out_path).replace(chr(39), chr(39)*2)}', $enc, $ep); "
            "$g.Dispose(); $bmp.Dispose(); $src.Dispose();"
        )
        subprocess.run(
            ["powershell", "-NoProfile", "-Command", ps_script],
            check=True,
            capture_output=True,
            text=True,
        )
        if out_path.exists() and out_path.stat().st_size <= max_bytes:
            print(
                f"  Resized/compressed {file_path.name} "
                f"({size / 1_048_576:.2f} MB -> {out_path.stat().st_size / 1_048_576:.2f} MB)"
            )
            return out_path

    raise RuntimeError(f"Could not optimize {file_path.name} under Cloudinary limits")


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
    fields = {**sign_params, "api_key": api_key, "signature": signature}
    body, content_type = encode_multipart(fields, file_path)
    req = urllib.request.Request(
        f"https://api.cloudinary.com/v1_1/{cloud_name}/image/upload",
        data=body,
        headers={"Content-Type": content_type},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=60) as resp:
        payload = json.loads(resp.read().decode("utf-8"))
    secure_url = payload.get("secure_url")
    if not secure_url:
        raise RuntimeError(f"Cloudinary upload returned no secure_url for {file_path}")
    return add_auto_optimization(secure_url, file_path.name)


def resolve_local_source(rel_path: str, tmp_dir: Path) -> Path | None:
    clean = ALIAS_SOURCE_MAP.get(rel_path, rel_path.lstrip("/"))
    disk_path = PUBLIC_DIR / clean
    if disk_path.exists() and disk_path.is_file():
        return disk_path

    # Extract from git commit history if it was in web/public/Portfolio/...
    git_spec = f"{GIT_PORTFOLIO_COMMIT}:web/public/{clean}"
    proc = subprocess.run(
        ["git", "-C", str(ROOT_DIR), "show", git_spec],
        capture_output=True,
    )
    if proc.returncode == 0 and proc.stdout:
        safe_name = re.sub(r"[^a-zA-Z0-9._-]", "_", Path(clean).name)
        target = tmp_dir / f"{uuid.uuid4().hex[:8]}_{safe_name}"
        target.write_bytes(proc.stdout)
        return target

    return None


def collect_local_paths_from_value(value, out: set[str]) -> None:
    if isinstance(value, str):
        stripped = value.strip()
        if LOCAL_IMAGE_RE.match(stripped):
            out.add(stripped)
    elif isinstance(value, list):
        for item in value:
            collect_local_paths_from_value(item, out)
    elif isinstance(value, dict):
        for v in value.values():
            collect_local_paths_from_value(v, out)


def rewrite_value(value, mapping: dict[str, str]):
    if isinstance(value, str):
        stripped = value.strip()
        return mapping.get(stripped, value)
    if isinstance(value, list):
        return [rewrite_value(item, mapping) for item in value]
    if isinstance(value, dict):
        return {k: rewrite_value(v, mapping) for k, v in value.items()}
    return value


def main() -> int:
    parser = argparse.ArgumentParser(description="Migrate all local image paths in DB to Cloudinary.")
    parser.add_argument("--dry-run", action="store_true", help="Inspect without uploading or writing DB.")
    args = parser.parse_args()

    cloud_name, api_key, api_secret, base_folder, db_url = load_credentials()

    with tempfile.TemporaryDirectory() as tmpdir:
        tmp_path = Path(tmpdir)
        local_paths: set[str] = set()

        with psycopg.connect(db_url) as conn:
            with conn.cursor() as cur:
                for query in (
                    "SELECT hero, sections FROM pages",
                    "SELECT hero_image, before_src, after_src, sub_services FROM services",
                    "SELECT items FROM gallery_tabs",
                    "SELECT image, client_details FROM resources",
                    "SELECT avatar FROM testimonials",
                    "SELECT value FROM site_settings",
                ):
                    cur.execute(query)
                    for row in cur.fetchall():
                        for col in row:
                            collect_local_paths_from_value(col, local_paths)

        print(f"Found {len(local_paths)} unique local image path(s) in live PostgreSQL.", flush=True)
        if not local_paths:
            print("Nothing to migrate!", flush=True)
            return 0

        existing = {}
        if not args.dry_run:
            existing = fetch_existing_cloudinary_resources(
                cloud_name, api_key, api_secret, f"{base_folder}/migrated"
            )
            print(f"Found {len(existing)} existing asset(s) under '{base_folder}/migrated'.", flush=True)

        url_map: dict[str, str] = {}
        missing_sources: list[str] = []

        for idx, rel in enumerate(sorted(local_paths), start=1):
            folder_suffix, public_id = build_public_id(rel)
            target_folder = f"{base_folder}/migrated/{folder_suffix}"
            full_public_id = f"{target_folder}/{public_id}"

            if not args.dry_run and full_public_id in existing:
                url_map[rel] = existing[full_public_id]
                print(f"  [{idx}/{len(local_paths)}] Reused existing Cloudinary: {rel}", flush=True)
                continue

            src = resolve_local_source(rel, tmp_path)
            if not src:
                missing_sources.append(rel)
                print(f"  [{idx}/{len(local_paths)}] MISSING SOURCE: {rel}", flush=True)
                continue

            if args.dry_run:
                url_map[rel] = f"https://res.cloudinary.com/{cloud_name}/image/upload/f_auto,q_auto/{full_public_id}{src.suffix}"
                print(f"  [DRY-RUN {idx}/{len(local_paths)}] {rel} -> {full_public_id}", flush=True)
            else:
                optimized = ensure_cloudinary_limits(src, tmp_path)
                uploaded_url = upload_file_to_cloudinary(
                    optimized, target_folder, public_id, cloud_name, api_key, api_secret
                )
                url_map[rel] = uploaded_url
                print(f"  [{idx}/{len(local_paths)}] Uploaded {rel} -> {uploaded_url}", flush=True)

        if missing_sources:
            print(f"\nWARNING: {len(missing_sources)} source file(s) not found:", flush=True)
            for m in missing_sources:
                print(f"  - {m}", flush=True)

        if args.dry_run or not url_map:
            return 0

        with psycopg.connect(db_url) as conn:
            with conn.cursor() as cur:
                # 1. pages
                cur.execute("SELECT slug, hero, sections FROM pages")
                for slug, hero, sections in cur.fetchall():
                    nh, ns = rewrite_value(hero, url_map), rewrite_value(sections, url_map)
                    if nh != hero or ns != sections:
                        cur.execute(
                            "UPDATE pages SET hero=%s::jsonb, sections=%s::jsonb, updated_at=CURRENT_TIMESTAMP WHERE slug=%s",
                            (json.dumps(nh), json.dumps(ns), slug),
                        )
                        print(f"  Updated pages/{slug}", flush=True)

                # 2. services
                cur.execute("SELECT id, hero_image, before_src, after_src, sub_services FROM services")
                for sid, hi, bs, asrc, subs in cur.fetchall():
                    nhi = rewrite_value(hi, url_map)
                    nbs = rewrite_value(bs, url_map)
                    nas = rewrite_value(asrc, url_map)
                    nsubs = rewrite_value(subs, url_map)
                    if nhi != hi or nbs != bs or nas != asrc or nsubs != subs:
                        cur.execute(
                            "UPDATE services SET hero_image=%s, before_src=%s, after_src=%s, sub_services=%s::jsonb, updated_at=CURRENT_TIMESTAMP WHERE id=%s",
                            (nhi, nbs, nas, json.dumps(nsubs), sid),
                        )
                        print(f"  Updated services/{sid}", flush=True)

                # 3. gallery_tabs
                cur.execute("SELECT id, items FROM gallery_tabs")
                for gid, items in cur.fetchall():
                    ni = rewrite_value(items, url_map)
                    if ni != items:
                        cur.execute(
                            "UPDATE gallery_tabs SET items=%s::jsonb WHERE id=%s",
                            (json.dumps(ni), gid),
                        )
                        print(f"  Updated gallery_tabs/{gid}", flush=True)

                # 4. resources
                cur.execute("SELECT id, image, client_details FROM resources")
                for rid, img, cd in cur.fetchall():
                    nimg, ncd = rewrite_value(img, url_map), rewrite_value(cd, url_map)
                    if nimg != img or ncd != cd:
                        cur.execute(
                            "UPDATE resources SET image=%s, client_details=%s::jsonb, updated_at=CURRENT_TIMESTAMP WHERE id=%s",
                            (nimg, json.dumps(ncd), rid),
                        )
                        print(f"  Updated resources/{rid}", flush=True)

                # 5. testimonials
                cur.execute("SELECT id, avatar FROM testimonials")
                for tid, av in cur.fetchall():
                    nav = rewrite_value(av, url_map)
                    if nav != av:
                        cur.execute("UPDATE testimonials SET avatar=%s WHERE id=%s", (nav, tid))
                        print(f"  Updated testimonials/{tid}", flush=True)

                # 6. site_settings
                cur.execute("SELECT key, value FROM site_settings")
                for skey, sval in cur.fetchall():
                    nsval = rewrite_value(sval, url_map)
                    if nsval != sval:
                        cur.execute(
                            "UPDATE site_settings SET value=%s, updated_at=CURRENT_TIMESTAMP WHERE key=%s",
                            (nsval, skey),
                        )
                        print(f"  Updated site_settings/{skey}", flush=True)

            conn.commit()
        print("\nPostgreSQL committed successfully!", flush=True)

        # Update local seed JSON files too so future seeds match
        for json_name in ("services.json", "galleryTabs.json"):
            jp = SEED_DATA_DIR / json_name
            if jp.exists():
                data = json.loads(jp.read_text(encoding="utf-8"))
                updated = rewrite_value(data, url_map)
                if updated != data:
                    jp.write_text(json.dumps(updated, indent=2) + "\n", encoding="utf-8")
                    print(f"Updated {jp.name}")

        # Verify uploaded URLs return HTTP 200
        import concurrent.futures
        unique_urls = list(set(url_map.values()))
        print(f"Verifying {len(unique_urls)} Cloudinary URLs respond HTTP 200...", flush=True)
        def _check(u: str) -> None:
            req = urllib.request.Request(u, method="HEAD")
            with urllib.request.urlopen(req, timeout=10) as resp:
                if resp.status >= 400:
                    raise RuntimeError(f"Verification failed ({resp.status}) for {u}")
        with concurrent.futures.ThreadPoolExecutor(max_workers=16) as pool:
            list(pool.map(_check, unique_urls))
        print("All migrated Cloudinary URLs verified HTTP 200!", flush=True)

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
