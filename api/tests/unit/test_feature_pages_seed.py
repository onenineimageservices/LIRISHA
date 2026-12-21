"""Feature-page CMS seed: 5 missing pages, factual copy, idempotent insert."""
import importlib.util
import json
import os

_spec = importlib.util.spec_from_file_location(
    "seeds_feature_pages",
    os.path.join(os.path.dirname(__file__), "..", "..", "app", "seeds_feature_pages.py"),
)
_mod = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_mod)
FEATURE_PAGES = _mod.FEATURE_PAGES

EXPECTED = {"247-coverage", "compliant-software", "adobe-specialized-artists",
            "glossary", "accessories"}


def test_all_five_pages_present_with_renderable_content():
    assert {p["slug"] for p in FEATURE_PAGES} == EXPECTED
    for p in FEATURE_PAGES:
        assert p["title"] and p["meta_description"]
        assert p["hero"]["title"] and p["hero"]["badge"]
        items = p["sections"][0]["items"]
        assert len(items) >= 3
        assert all(i["title"] and i["content"] for i in items)
        json.dumps(p)  # must be JSON-serialisable for jsonb columns


def test_no_unverifiable_claims():
    blob = json.dumps(FEATURE_PAGES).lower()
    for banned in ("100%", "certified", "guarantee", "degrees", "audit",
                   "air-gapped", "10+ years", "zero piracy"):
        assert banned not in blob


def test_migration_sql_idempotent():
    path = os.path.join(os.path.dirname(__file__), "..", "..",
                        "migrations", "008_seed_feature_pages.sql")
    sql = open(path).read()
    assert sql.count("ON CONFLICT (slug) DO NOTHING") == 5
    for slug in EXPECTED:
        assert f"'{slug}'" in sql
