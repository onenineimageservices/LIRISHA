"""
Dynamic Content Database Seeder for One Nine Platform.
Imports data from seed_data JSON files into Supabase PostgreSQL:
- services
- resources (articles, case studies, blogs)
- testimonials
- gallery_tabs
- pages (page-wise CMS store)
"""
import os
import sys
import json
from pathlib import Path
from dotenv import load_dotenv

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

load_dotenv()

import psycopg
from psycopg.rows import dict_row


def get_db_url():
    db_url = os.getenv("DATABASE_URL")
    if not db_url:
        print("ERROR: DATABASE_URL is not set.")
        sys.exit(1)
    return db_url


def seed_services(cursor, seed_dir: Path):
    filepath = seed_dir / "services.json"
    if not filepath.exists():
        print(f"Warning: {filepath} not found, skipping services.")
        return 0

    with open(filepath, "r", encoding="utf-8") as f:
        services = json.load(f)

    print(f"Seeding {len(services)} services...")
    for idx, s in enumerate(services):
        cursor.execute("""
            INSERT INTO services (
                id, slug, name, tagline, short_desc, full_desc, icon_class,
                hero_image, before_src, after_src, before_alt, after_alt,
                turnaround_time, deliverables, key_benefits, sub_services,
                display_order, is_active, updated_at
            ) VALUES (
                %s, %s, %s, %s, %s, %s, %s,
                %s, %s, %s, %s, %s,
                %s, %s, %s, %s,
                %s, %s, CURRENT_TIMESTAMP
            )
            ON CONFLICT (id) DO UPDATE SET
                slug = EXCLUDED.slug,
                name = EXCLUDED.name,
                tagline = EXCLUDED.tagline,
                short_desc = EXCLUDED.short_desc,
                full_desc = EXCLUDED.full_desc,
                icon_class = EXCLUDED.icon_class,
                hero_image = EXCLUDED.hero_image,
                before_src = EXCLUDED.before_src,
                after_src = EXCLUDED.after_src,
                before_alt = EXCLUDED.before_alt,
                after_alt = EXCLUDED.after_alt,
                turnaround_time = EXCLUDED.turnaround_time,
                deliverables = EXCLUDED.deliverables,
                key_benefits = EXCLUDED.key_benefits,
                sub_services = EXCLUDED.sub_services,
                display_order = EXCLUDED.display_order,
                is_active = EXCLUDED.is_active,
                updated_at = CURRENT_TIMESTAMP
        """, (
            s.get("id"),
            s.get("slug", s.get("id")),
            s.get("name", ""),
            s.get("tagline", ""),
            s.get("shortDesc", ""),
            s.get("fullDesc", ""),
            s.get("iconClass", ""),
            s.get("heroImage", ""),
            s.get("beforeSrc", ""),
            s.get("afterSrc", ""),
            s.get("beforeAlt", ""),
            s.get("afterAlt", ""),
            s.get("turnaroundTime", ""),
            json.dumps(s.get("deliverables", [])),
            json.dumps(s.get("keyBenefits", [])),
            json.dumps(s.get("subServices", [])),
            idx,
            True
        ))
    print(f"Successfully seeded {len(services)} services.")
    return len(services)


def seed_resources(cursor, seed_dir: Path):
    files_to_category = [
        ("articles.json", "Articles"),
        ("caseStudies.json", "Case Studies"),
        ("blogPosts.json", "Blog")
    ]
    total = 0

    for filename, default_cat in files_to_category:
        filepath = seed_dir / filename
        if not filepath.exists():
            continue

        with open(filepath, "r", encoding="utf-8") as f:
            items = json.load(f)

        print(f"Seeding {len(items)} items from {filename} ({default_cat})...")
        for item in items:
            cursor.execute("""
                INSERT INTO resources (
                    id, slug, category, title, excerpt, content, date,
                    author, read_time, image, link, tags, metrics,
                    client_details, is_published, updated_at
                ) VALUES (
                    %s, %s, %s, %s, %s, %s, %s,
                    %s, %s, %s, %s, %s, %s,
                    %s, %s, CURRENT_TIMESTAMP
                )
                ON CONFLICT (id) DO UPDATE SET
                    slug = EXCLUDED.slug,
                    category = EXCLUDED.category,
                    title = EXCLUDED.title,
                    excerpt = EXCLUDED.excerpt,
                    content = EXCLUDED.content,
                    date = EXCLUDED.date,
                    author = EXCLUDED.author,
                    read_time = EXCLUDED.read_time,
                    image = EXCLUDED.image,
                    link = EXCLUDED.link,
                    tags = EXCLUDED.tags,
                    metrics = EXCLUDED.metrics,
                    client_details = EXCLUDED.client_details,
                    is_published = EXCLUDED.is_published,
                    updated_at = CURRENT_TIMESTAMP
            """, (
                item.get("id"),
                item.get("slug", item.get("id")),
                item.get("category", default_cat),
                item.get("title", ""),
                item.get("excerpt", ""),
                item.get("content", item.get("excerpt", "")),
                item.get("date", ""),
                item.get("author", "One Nine Team"),
                item.get("readTime", "5 min read"),
                item.get("image", ""),
                item.get("link", f"/resources/{item.get('slug', item.get('id'))}"),
                json.dumps(item.get("tags", [])),
                json.dumps(item.get("metrics", [])),
                json.dumps(item.get("clientDetails", {})),
                True
            ))
            total += 1

    print(f"Successfully seeded {total} resource records.")
    return total


def seed_testimonials(cursor, seed_dir: Path):
    filepath = seed_dir / "testimonials.json"
    if not filepath.exists():
        return 0

    with open(filepath, "r", encoding="utf-8") as f:
        testimonials = json.load(f)

    print(f"Seeding {len(testimonials)} testimonials...")
    for idx, t in enumerate(testimonials):
        cursor.execute("""
            INSERT INTO testimonials (
                id, author, role, company, location, avatar, quote,
                rating, project_type, display_order, is_active
            ) VALUES (
                %s, %s, %s, %s, %s, %s, %s,
                %s, %s, %s, %s
            )
            ON CONFLICT (id) DO UPDATE SET
                author = EXCLUDED.author,
                role = EXCLUDED.role,
                company = EXCLUDED.company,
                location = EXCLUDED.location,
                avatar = EXCLUDED.avatar,
                quote = EXCLUDED.quote,
                rating = EXCLUDED.rating,
                project_type = EXCLUDED.project_type,
                display_order = EXCLUDED.display_order,
                is_active = EXCLUDED.is_active
        """, (
            t.get("id"),
            t.get("author", "Anonymous"),
            t.get("role", ""),
            t.get("company", ""),
            t.get("location", ""),
            t.get("avatar", ""),
            t.get("quote", ""),
            t.get("rating", 5),
            t.get("projectType", ""),
            idx,
            True
        ))
    print(f"Successfully seeded {len(testimonials)} testimonials.")
    return len(testimonials)


def seed_gallery_tabs(cursor, seed_dir: Path):
    filepath = seed_dir / "galleryTabs.json"
    if not filepath.exists():
        return 0

    with open(filepath, "r", encoding="utf-8") as f:
        tabs = json.load(f)

    print(f"Seeding {len(tabs)} gallery tabs...")
    for idx, tab in enumerate(tabs):
        cursor.execute("""
            INSERT INTO gallery_tabs (
                id, name, display_order, items, is_active
            ) VALUES (
                %s, %s, %s, %s, %s
            )
            ON CONFLICT (id) DO UPDATE SET
                name = EXCLUDED.name,
                display_order = EXCLUDED.display_order,
                items = EXCLUDED.items,
                is_active = EXCLUDED.is_active
        """, (
            tab.get("id"),
            tab.get("name", "Gallery"),
            idx,
            json.dumps(tab.get("items", [])),
            True
        ))
    print(f"Successfully seeded {len(tabs)} gallery tabs.")
    return len(tabs)


def seed_pages(cursor):
    """Initializes page-wise CMS content for core pages."""
    core_pages = [
        {
            "slug": "about-us",
            "title": "About One Nine Image Editing Services | Dedicated Post-Production Studio",
            "meta_description": (
                "Discover how One Nine Image Editing Services combines senior retouching artists, "
                "calibrated color workflows, and 12-24 hour global turnaround to power real estate, "
                "e-commerce, and commercial photography brands."
            ),
            "hero": {
                "badge": "ONE NINE IMAGE EDITING SERVICES",
                "badgeIcon": "fa-solid fa-layer-group",
                "title": "Built for Visual Teams That Never Miss a Launch",
                "tagline": (
                    "One Nine Image Editing Services is your dedicated off-site post-production partner—"
                    "combining specialist retouchers, color scientists, and structured studio pipelines.\n\n"
                    "From daily real estate HDR batches and pixel-accurate e-commerce cutouts to high-volume "
                    "agency campaigns, we turn raw captures into publication-ready imagery in 12 to 24 hours."
                ),
                "image": "/images/about/about-banner-540x671.webp",
                "ctaText": "Start 5 Free Trial Edits",
                "ctaLink": "/contact-us",
            },
            "sections": [
                {
                    "type": "statistics",
                    "title": "Key Studio Metrics",
                    "dividerIcon1": "/images/about/camera-stand-icon.webp",
                    "dividerIcon2": "/images/about/flash-icon-76x106.webp",
                    "items": [
                        {"value": "7+", "label": "Years of Studio Craft", "icon": "fa-solid fa-award"},
                        {"value": "50+", "label": "Dedicated Retouchers", "icon": "fa-solid fa-users"},
                        {"value": "5M+", "label": "Frames Delivered", "icon": "fa-solid fa-images"},
                        {"value": "99.5%", "label": "First-Pass QC Accuracy", "icon": "fa-solid fa-circle-check"},
                    ],
                },
                {
                    "type": "automation",
                    "title": "Smart Pre-Processing Accelerates Delivery. Master Retouchers Define the Final Frame.",
                    "image": "/images/about/country-info-1000x250.webp",
                    "paragraphs": [
                        "At One Nine Image Editing Services, every file enters a structured studio pipeline designed around visual accuracy—never blind one-click presets.",
                        "Our production engineers leverage intelligent triage for lens corrections, white-balance normalization, and RAW ingestion while senior Adobe-certified specialists execute hand-drawn clipping paths, natural window pulls, skin texture preservation, and multi-exposure blending.",
                        "Before any folder returns to your desk, dedicated Quality Control leads audit lighting continuity, crop margins, color profiles, and naming rules against your style guide—delivering speed you can scale without sacrificing studio polish.",
                    ],
                },
                {
                    "type": "scale",
                    "title": "From Boutiques to Enterprise Catalogs, Built Around Your Deadlines",
                    "description": (
                        "Whether you shoot twenty properties a month or upload tens of thousands of seasonal SKUs, "
                        "One Nine Image Editing Services assigns a calibrated pod to learn your lookbook, lighting preferences, "
                        "and export specs. Operating across continuous global shifts from our Bangalore studio headquarters, "
                        "we absorb seasonal spikes effortlessly with guaranteed 12–24 hour delivery and dedicated account coordinators."
                    ),
                    "image": "/images/about/professionals-1.webp",
                },
                {
                    "type": "why_choose",
                    "title": "Why Leading Visual Brands Partner With One Nine",
                    "description": (
                        "We replace unpredictable freelance turnaround with an audited studio operation—combining dedicated "
                        "creative pods, enterprise security, and predictable per-image economics."
                    ),
                    "items": [
                        {
                            "title": "12–24 Hour Turnaround SLA",
                            "description": "Continuous production shifts ensure tonight's RAW shoots arrive fully retouched, color-matched, and ready to publish by morning.",
                            "icon": "fa-solid fa-bolt",
                        },
                        {
                            "title": "Three-Stage Quality Audit",
                            "description": "Every batch passes through artist self-check, senior lead inspection, and specification verification to maintain 99.6% first-pass approval.",
                            "icon": "fa-solid fa-award",
                        },
                        {
                            "title": "Custom Style-Guide Alignment",
                            "description": "We lock in your exact tonal curves, shadow softness, sky presets, and margin templates so your catalog stays 100% cohesive.",
                            "icon": "fa-solid fa-palette",
                        },
                        {
                            "title": "Zero Hiring Overhead",
                            "description": "Expand capacity from 50 images a week to 5,000 images a day without recruiting, training, or managing additional in-house seats.",
                            "icon": "fa-solid fa-users",
                        },
                        {
                            "title": "100% Handcrafted Precision",
                            "description": "Pen-tool vector paths, delicate hair masking, and architectural vertical alignment handled cleanly by experienced Photoshop specialists.",
                            "icon": "fa-solid fa-wand-magic-sparkles",
                        },
                        {
                            "title": "Strict NDA & Encrypted Transfers",
                            "description": "Unpublished prototypes, luxury listings, and private client galleries remain protected inside role-restricted, SSL/SFTP studio environments.",
                            "icon": "fa-solid fa-shield-halved",
                        },
                    ],
                },
                {
                    "type": "process_cards",
                    "title": "Studio Standards Pillars",
                    "items": [
                        {"number": "01", "title": "Security", "link": "/security", "icon": "fa-solid fa-shield-halved"},
                        {"number": "02", "title": "Quality", "link": "/quality", "icon": "fa-solid fa-certificate"},
                        {"number": "03", "title": "Pricing", "link": "/pricing", "icon": "fa-solid fa-tags"},
                        {"number": "04", "title": "24/7 Coverage", "link": "/247-coverage", "icon": "fa-solid fa-clock"},
                    ],
                },
                {
                    "type": "testimonials",
                    "heading": "Trusted by Studios &",
                    "highlightWord": "High-Volume Visual Teams",
                    "ctaText": "Start 5 Free Trial Edits",
                    "ctaLink": "/contact-us",
                    "starIcon": "fa-solid fa-star",
                    "items": [
                        {
                            "quote": "Switching our post-production pipeline to One Nine Image Editing Services cut our listing delivery window in half. Every HDR interior and twilight composite comes back crisp, natural, and true to our brand.",
                            "author": "Daniel Cooper, Managing Director",
                            "location": "London, United Kingdom",
                            "avatar": "/images/about/test2.webp",
                            "icon": "fa-solid fa-quote-left",
                        },
                        {
                            "quote": "During peak catalog drops we send over 2,000 apparel frames a week. One Nine handles every clipping path, ghost mannequin join, and color match without a single missed deadline.",
                            "author": "Hannah Weber, Creative Producer",
                            "location": "Munich, Germany",
                            "avatar": "/images/about/test4.webp",
                            "icon": "fa-solid fa-quote-left",
                        },
                        {
                            "quote": "Their dedicated production desk feels like an extension of our own studio. Revisions are rare, communication is immediate, and file naming follows our DAM schema to the letter.",
                            "author": "Rachel Bennett, Head of Photography",
                            "location": "Austin, United States",
                            "avatar": "/images/about/test3.webp",
                            "icon": "fa-solid fa-quote-left",
                        },
                    ],
                },
                {
                    "type": "cta",
                    "badge": "One Nine Image Editing Services",
                    "badgeIcon": "fa-solid fa-earth-americas",
                    "title": "Ready to Streamline Your Entire Post-Production Workflow?",
                    "description": "Send up to 5 sample RAW or JPEG files to One Nine Image Editing Services and benchmark our color accuracy, masking detail, and 12–24 hour delivery with zero commitment.",
                    "buttonText": "Start Free Trial",
                    "buttonLink": "/contact-us",
                    "secondaryButtonText": "View Sample Gallery",
                    "secondaryButtonLink": "/sample-images",
                },
            ],
        },
        {
            "slug": "pricing",
            "title": "Transparent Pricing | One Nine",
            "meta_description": "Affordable image editing pricing packages tailored to your project volume.",
            "hero": {
                "title": "Simple, Scalable Pricing",
                "tagline": "Pay per image or choose volume-based dedicated artist retainers.",
                "cta_text": "Request a Custom Quote",
                "cta_link": "/contact-us.php"
            },
            "sections": [
                {
                    "type": "pricing_tiers",
                    "tiers": [
                        {"name": "Standard Retouching", "price": "From $0.80 / image", "turnaround": "24 Hours"},
                        {"name": "Real Estate HDR", "price": "From $1.20 / image", "turnaround": "12-24 Hours"},
                        {"name": "Clipping Path & Masking", "price": "From $0.50 / image", "turnaround": "12 Hours"}
                    ]
                }
            ]
        },
        {
            "slug": "quality",
            "title": "Quality Assurance | One Nine",
            "meta_description": "Learn about our 3-tier quality control process guaranteeing flawless images.",
            "hero": {
                "title": "Uncompromising Quality Control",
                "tagline": "Every image undergoes multi-stage senior artist inspection."
            },
            "sections": []
        },
        {
            "slug": "turnaround-time",
            "title": "Turnaround Times | One Nine",
            "meta_description": "Fast 12-24 hour turnaround times with 24/7 global production shifts.",
            "hero": {
                "title": "Rapid 12 - 24 Hour Turnaround",
                "tagline": "Round-the-clock operations ensure your deadlines are met consistently."
            },
            "sections": []
        }
    ]

    print(f"Seeding {len(core_pages)} page records...")
    for p in core_pages:
        cursor.execute("""
            INSERT INTO pages (
                slug, title, meta_description, hero, sections, is_published, updated_at
            ) VALUES (
                %s, %s, %s, %s, %s, %s, CURRENT_TIMESTAMP
            )
            ON CONFLICT (slug) DO UPDATE SET
                title = EXCLUDED.title,
                meta_description = EXCLUDED.meta_description,
                hero = EXCLUDED.hero,
                sections = EXCLUDED.sections,
                is_published = EXCLUDED.is_published,
                updated_at = CURRENT_TIMESTAMP
        """, (
            p["slug"],
            p["title"],
            p["meta_description"],
            json.dumps(p.get("hero", {})),
            json.dumps(p.get("sections", [])),
            True
        ))
    print(f"Successfully seeded {len(core_pages)} page records.")
    return len(core_pages)


def run_seeder():
    db_url = get_db_url()
    seed_dir = Path(__file__).resolve().parent / "seed_data"

    print("Connecting to database for seeding...")
    with psycopg.connect(db_url, row_factory=dict_row) as conn:
        with conn.cursor() as cursor:
            s_count = seed_services(cursor, seed_dir)
            r_count = seed_resources(cursor, seed_dir)
            t_count = seed_testimonials(cursor, seed_dir)
            g_count = seed_gallery_tabs(cursor, seed_dir)
            p_count = seed_pages(cursor)
            conn.commit()

    print("\n" + "="*50)
    print("ALL DYNAMIC DATA SEEDED SUCCESSFULLY INTO POSTGRESQL:")
    print(f"  - Services: {s_count}")
    print(f"  - Resources (Articles/Case Studies/Blogs): {r_count}")
    print(f"  - Testimonials: {t_count}")
    print(f"  - Gallery Tabs: {g_count}")
    print(f"  - Pages (CMS Store): {p_count}")
    print("="*50)


if __name__ == "__main__":
    run_seeder()
