"""
Seed content for feature/secondary CMS pages.

These pages gate on a `pages` DB record (strict cloud-only: no frontend
fallback). Five records were missing in production, so visitors saw the
Under Work screen. The backend inserts any missing record on startup
(ON CONFLICT DO NOTHING - admin edits are never overwritten).

Copy is factual: no unverifiable claims (no "100% genuine", "certified",
degree/audit guarantees).
"""

FEATURE_PAGES = [
    {
        "slug": "247-coverage",
        "title": "24/7 Global Coverage | One Nine",
        "meta_description": "Upload in your evening and receive edited images by your morning - overnight turnaround support for photography studios across time zones.",
        "hero": {
            "badge": "Global Operations",
            "icon": "fa-solid fa-clock",
            "image": "fa-solid fa-clock",
            "title": "24/7 Global Time-Zone Coverage",
            "tagline": "Upload in your evening and receive edited images by your morning - overnight turnaround support for photography studios across time zones.",
            "subtitle": "Upload in your evening and receive edited images by your morning - overnight turnaround support for photography studios across time zones.",
        },
        "sections": [{
            "type": "sections",
            "heading": "24/7 Global Time-Zone Coverage",
            "items": [
                {"title": "Follow-the-Sun Workflow", "content": "Shoot today, upload in the evening, and receive your edited gallery before your morning client meetings."},
                {"title": "Direct Point of Contact", "content": "A direct contact for urgent requests, volume spikes, and customised production instructions."},
                {"title": "Overnight Turnaround", "content": "Files keep moving through editing and quality checks while your studio is closed, so work is ready when you reopen."},
            ],
        }],
    },
    {
        "slug": "compliant-software",
        "title": "Licensed Adobe Software | One Nine",
        "meta_description": "Editing work is carried out in Adobe Photoshop and Lightroom, keeping files compatible with standard professional workflows.",
        "hero": {
            "badge": "Software Integrity",
            "icon": "fa-solid fa-certificate",
            "image": "fa-solid fa-certificate",
            "title": "Licensed Adobe Software",
            "tagline": "Editing work is carried out in Adobe Photoshop and Lightroom, keeping files compatible with standard professional workflows.",
            "subtitle": "Editing work is carried out in Adobe Photoshop and Lightroom, keeping files compatible with standard professional workflows.",
        },
        "sections": [{
            "type": "sections",
            "heading": "Licensed Adobe Software",
            "items": [
                {"title": "Professional Adobe Tools", "content": "Retouching is done in Adobe Photoshop and Lightroom, the standard tools used by photography studios."},
                {"title": "Current Photoshop & Lightroom Features", "content": "Editors use current masking, colour, and Camera Raw tools for clean, consistent results."},
                {"title": "Compatible Deliverables", "content": "Files are delivered in common professional formats that open cleanly in your own Adobe workflow."},
            ],
        }],
    },
    {
        "slug": "adobe-specialized-artists",
        "title": "Adobe-Specialized Artists | One Nine",
        "meta_description": "Full-time retouching professionals specialised in Adobe Photoshop and Lightroom, organised by editing domain.",
        "hero": {
            "badge": "Expert Talent",
            "icon": "fa-solid fa-user-graduate",
            "image": "fa-solid fa-user-graduate",
            "title": "Adobe-Specialized Artists",
            "tagline": "Full-time retouching professionals specialised in Adobe Photoshop and Lightroom, organised by editing domain.",
            "subtitle": "Full-time retouching professionals specialised in Adobe Photoshop and Lightroom, organised by editing domain.",
        },
        "sections": [{
            "type": "sections",
            "heading": "Adobe-Specialized Artists",
            "items": [
                {"title": "Continuous Professional Training", "content": "Retouchers train continuously in techniques such as frequency separation, composite lighting, and colour theory."},
                {"title": "Domain-Specific Teams", "content": "Real estate editors focus on architectural imaging, while portrait artists focus on skin and beauty work."},
                {"title": "Senior Review", "content": "Batches are reviewed by a senior editor before delivery to keep quality consistent."},
            ],
        }],
    },
    {
        "slug": "glossary",
        "title": "Photo Editing Glossary | One Nine",
        "meta_description": "Definitions of common editing terms including HDR, frequency separation, clipping path, alpha masking, and focus stacking.",
        "hero": {
            "badge": "Reference",
            "icon": "fa-solid fa-book",
            "image": "fa-solid fa-book",
            "title": "Photo Editing & Retouching Glossary",
            "tagline": "Definitions of common editing terms including HDR, frequency separation, clipping path, alpha masking, and focus stacking.",
            "subtitle": "Definitions of common editing terms including HDR, frequency separation, clipping path, alpha masking, and focus stacking.",
        },
        "sections": [{
            "type": "sections",
            "heading": "Photo Editing & Retouching Glossary",
            "items": [
                {"title": "Clipping Path", "content": "A closed vector path created with Photoshop's Pen Tool to isolate a subject from its original background with sharp, clean edges."},
                {"title": "Frequency Separation", "content": "A retouching technique that separates high-frequency texture (pores, hairs) from low-frequency colour and tone, allowing independent editing."},
                {"title": "HDR (High Dynamic Range) Blending", "content": "Combining multiple bracketed exposures into a single image to capture highlights and shadows in high-contrast scenes."},
                {"title": "Alpha Channel Masking", "content": "A pixel-based selection technique used to separate semi-transparent subjects such as fine hair, smoke, glass, or fur from backgrounds."},
            ],
        }],
    },
    {
        "slug": "accessories",
        "title": "Recommended Photography Accessories | One Nine",
        "meta_description": "Practical accessory recommendations - colour calibration cards, polarising filters, and tethering gear - that make post-production smoother.",
        "hero": {
            "badge": "Equipment & Tips",
            "icon": "fa-solid fa-camera",
            "image": "fa-solid fa-camera",
            "title": "Recommended Photography Accessories & Studio Gear",
            "tagline": "Practical accessory recommendations - colour calibration cards, polarising filters, and tethering gear - that make post-production smoother.",
            "subtitle": "Practical accessory recommendations - colour calibration cards, polarising filters, and tethering gear - that make post-production smoother.",
        },
        "sections": [{
            "type": "sections",
            "heading": "Recommended Photography Accessories & Studio Gear",
            "items": [
                {"title": "Colour Calibration Cards", "content": "Including a colour checker card in your first frame helps editors apply accurate white-balance and colour corrections."},
                {"title": "Polarising Filters for Jewellery & Automotive", "content": "Circular polarisers reduce glare on car windscreens and jewellery glass, preserving underlying texture."},
                {"title": "Tethering Cables & Clamps", "content": "Reliable shielded USB-C tethering cables keep direct capture stable during studio shoots."},
            ],
        }],
    },
]
