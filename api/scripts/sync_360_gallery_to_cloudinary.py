"""Upload curated 360 Virtual Staging / Enhancement scenes to Cloudinary and upsert them into gallery_tabs."""
from __future__ import annotations

import json
import sys
import tempfile
from pathlib import Path

import psycopg

SCRIPTS_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(SCRIPTS_DIR))
import migrate_local_images_to_cloudinary as m  # noqa: E402

PAIRS = [
    (
        "re-360-bedroom1",
        "360° Virtual Staging — Modern Bedroom",
        "/Portfolio/Real Estate/360 Virtual Staging/bedroom1.jpg",
        "/Portfolio/Real Estate/360 Virtual Staging/bedroom1_final.jpg",
    ),
    (
        "re-360-masterbedroom",
        "360° Virtual Staging — Master Suite",
        "/Portfolio/Real Estate/360 Virtual Staging/masterbedroom.jpg",
        "/Portfolio/Real Estate/360 Virtual Staging/masterbedroom_final.jpg",
    ),
    (
        "re-360-kitchen-living",
        "360° Virtual Staging — Kitchen & Living Room",
        "/Portfolio/Real Estate/360 Virtual Staging/kitchen.livingroompano.jpg",
        "/Portfolio/Real Estate/360 Virtual Staging/kitchen.livingroompano_final.jpg",
    ),
    (
        "re-360-open-living",
        "360° Virtual Staging — Open Plan Lounge",
        "/Portfolio/Real Estate/360 Virtual Staging/Kitchen.Livingroompano1.jpg",
        "/Portfolio/Real Estate/360 Virtual Staging/Kitchen.Livingroompano1_final.jpg",
    ),
    (
        "re-360-hallway",
        "360° Virtual Staging — Entryway & Hallway",
        "/Portfolio/Real Estate/360 Virtual Staging/hallway.jpg",
        "/Portfolio/Real Estate/360 Virtual Staging/hallway_final.jpg",
    ),
    (
        "re-360-enhance-2",
        "360° Panorama Enhancement — Living & Window Pull",
        "/Portfolio/Real Estate/360 Enhancement/R0011263_20220813120950.jpg",
        "/Portfolio/Real Estate/360 Enhancement/R0011263_20220813120950_panoa.jpg",
    ),
]


def main() -> int:
    cloud_name, api_key, api_secret, base_folder, db_url = m.load_credentials()
    existing = m.fetch_existing_cloudinary_resources(
        cloud_name, api_key, api_secret, f"{base_folder}/migrated"
    )

    def get_cld_url(rel: str, tmp_path: Path) -> str:
        folder_suffix, public_id = m.build_public_id(rel)
        target_folder = f"{base_folder}/migrated/{folder_suffix}"
        full_pid = f"{target_folder}/{public_id}"
        if full_pid in existing:
            print(f"Reused: {rel}", flush=True)
            return existing[full_pid]
        src = m.resolve_local_source(rel, tmp_path)
        if not src:
            raise RuntimeError(f"Missing source: {rel}")
        opt = m.ensure_cloudinary_limits(src, tmp_path)
        url = m.upload_file_to_cloudinary(
            opt, target_folder, public_id, cloud_name, api_key, api_secret
        )
        existing[full_pid] = url
        print(f"Uploaded: {rel} -> {url}", flush=True)
        return url

    with tempfile.TemporaryDirectory() as td:
        tp = Path(td)
        new_items = []
        for pid, title, b_rel, a_rel in PAIRS:
            b_url = get_cld_url(b_rel, tp)
            a_url = get_cld_url(a_rel, tp)
            new_items.append(
                {
                    "id": pid,
                    "title": title,
                    "beforeSrc": b_url,
                    "afterSrc": a_url,
                    "beforeAlt": f"{title} Before",
                    "afterAlt": f"{title} After",
                    "viewMode": "360",
                    "panoramaBeforeSrc": b_url,
                    "panoramaSrc": a_url,
                }
            )

    with psycopg.connect(db_url) as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT items FROM gallery_tabs WHERE id = 'tab-real-estate'")
            row = cur.fetchone()
            items = row[0] if isinstance(row[0], list) else json.loads(row[0] or "[]")
            by_id = {it.get("id"): it for it in items if isinstance(it, dict)}
            for ni in new_items:
                if ni["id"] not in by_id:
                    items.append(ni)
                else:
                    by_id[ni["id"]].update(ni)
            for it in items:
                if isinstance(it, dict) and it.get("id") == "re-9":
                    it["viewMode"] = "360"
                    it["panoramaBeforeSrc"] = it.get("beforeSrc")
                    it["panoramaSrc"] = it.get("afterSrc")
            cur.execute(
                "UPDATE gallery_tabs SET items = %s::jsonb WHERE id = 'tab-real-estate'",
                (json.dumps(items),),
            )
            conn.commit()

    print("Updated tab-real-estate with 360 Cloudinary items!", flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
