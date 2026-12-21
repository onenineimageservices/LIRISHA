-- 008: Seed missing feature/secondary CMS pages (Under Work fix).
-- Idempotent: ON CONFLICT DO NOTHING - admin edits are never overwritten.
-- Safe to run in Supabase SQL editor as a one-off, or via scripts/migrate.py.

INSERT INTO pages (slug, title, meta_description, hero, sections, is_published, updated_at) VALUES (
  '247-coverage', '24/7 Global Coverage | One Nine', 'Upload in your evening and receive edited images by your morning - overnight turnaround support for photography studios across time zones.',
  '{"badge": "Global Operations", "icon": "fa-solid fa-clock", "image": "fa-solid fa-clock", "title": "24/7 Global Time-Zone Coverage", "tagline": "Upload in your evening and receive edited images by your morning - overnight turnaround support for photography studios across time zones.", "subtitle": "Upload in your evening and receive edited images by your morning - overnight turnaround support for photography studios across time zones."}'::jsonb,
  '[{"type": "sections", "heading": "24/7 Global Time-Zone Coverage", "items": [{"title": "Follow-the-Sun Workflow", "content": "Shoot today, upload in the evening, and receive your edited gallery before your morning client meetings."}, {"title": "Direct Point of Contact", "content": "A direct contact for urgent requests, volume spikes, and customised production instructions."}, {"title": "Overnight Turnaround", "content": "Files keep moving through editing and quality checks while your studio is closed, so work is ready when you reopen."}]}]'::jsonb,
  TRUE, CURRENT_TIMESTAMP
) ON CONFLICT (slug) DO NOTHING;

INSERT INTO pages (slug, title, meta_description, hero, sections, is_published, updated_at) VALUES (
  'compliant-software', 'Licensed Adobe Software | One Nine', 'Editing work is carried out in Adobe Photoshop and Lightroom, keeping files compatible with standard professional workflows.',
  '{"badge": "Software Integrity", "icon": "fa-solid fa-certificate", "image": "fa-solid fa-certificate", "title": "Licensed Adobe Software", "tagline": "Editing work is carried out in Adobe Photoshop and Lightroom, keeping files compatible with standard professional workflows.", "subtitle": "Editing work is carried out in Adobe Photoshop and Lightroom, keeping files compatible with standard professional workflows."}'::jsonb,
  '[{"type": "sections", "heading": "Licensed Adobe Software", "items": [{"title": "Professional Adobe Tools", "content": "Retouching is done in Adobe Photoshop and Lightroom, the standard tools used by photography studios."}, {"title": "Current Photoshop & Lightroom Features", "content": "Editors use current masking, colour, and Camera Raw tools for clean, consistent results."}, {"title": "Compatible Deliverables", "content": "Files are delivered in common professional formats that open cleanly in your own Adobe workflow."}]}]'::jsonb,
  TRUE, CURRENT_TIMESTAMP
) ON CONFLICT (slug) DO NOTHING;

INSERT INTO pages (slug, title, meta_description, hero, sections, is_published, updated_at) VALUES (
  'adobe-specialized-artists', 'Adobe-Specialized Artists | One Nine', 'Full-time retouching professionals specialised in Adobe Photoshop and Lightroom, organised by editing domain.',
  '{"badge": "Expert Talent", "icon": "fa-solid fa-user-graduate", "image": "fa-solid fa-user-graduate", "title": "Adobe-Specialized Artists", "tagline": "Full-time retouching professionals specialised in Adobe Photoshop and Lightroom, organised by editing domain.", "subtitle": "Full-time retouching professionals specialised in Adobe Photoshop and Lightroom, organised by editing domain."}'::jsonb,
  '[{"type": "sections", "heading": "Adobe-Specialized Artists", "items": [{"title": "Continuous Professional Training", "content": "Retouchers train continuously in techniques such as frequency separation, composite lighting, and colour theory."}, {"title": "Domain-Specific Teams", "content": "Real estate editors focus on architectural imaging, while portrait artists focus on skin and beauty work."}, {"title": "Senior Review", "content": "Batches are reviewed by a senior editor before delivery to keep quality consistent."}]}]'::jsonb,
  TRUE, CURRENT_TIMESTAMP
) ON CONFLICT (slug) DO NOTHING;

INSERT INTO pages (slug, title, meta_description, hero, sections, is_published, updated_at) VALUES (
  'glossary', 'Photo Editing Glossary | One Nine', 'Definitions of common editing terms including HDR, frequency separation, clipping path, alpha masking, and focus stacking.',
  '{"badge": "Reference", "icon": "fa-solid fa-book", "image": "fa-solid fa-book", "title": "Photo Editing & Retouching Glossary", "tagline": "Definitions of common editing terms including HDR, frequency separation, clipping path, alpha masking, and focus stacking.", "subtitle": "Definitions of common editing terms including HDR, frequency separation, clipping path, alpha masking, and focus stacking."}'::jsonb,
  '[{"type": "sections", "heading": "Photo Editing & Retouching Glossary", "items": [{"title": "Clipping Path", "content": "A closed vector path created with Photoshop''s Pen Tool to isolate a subject from its original background with sharp, clean edges."}, {"title": "Frequency Separation", "content": "A retouching technique that separates high-frequency texture (pores, hairs) from low-frequency colour and tone, allowing independent editing."}, {"title": "HDR (High Dynamic Range) Blending", "content": "Combining multiple bracketed exposures into a single image to capture highlights and shadows in high-contrast scenes."}, {"title": "Alpha Channel Masking", "content": "A pixel-based selection technique used to separate semi-transparent subjects such as fine hair, smoke, glass, or fur from backgrounds."}]}]'::jsonb,
  TRUE, CURRENT_TIMESTAMP
) ON CONFLICT (slug) DO NOTHING;

INSERT INTO pages (slug, title, meta_description, hero, sections, is_published, updated_at) VALUES (
  'accessories', 'Recommended Photography Accessories | One Nine', 'Practical accessory recommendations - colour calibration cards, polarising filters, and tethering gear - that make post-production smoother.',
  '{"badge": "Equipment & Tips", "icon": "fa-solid fa-camera", "image": "fa-solid fa-camera", "title": "Recommended Photography Accessories & Studio Gear", "tagline": "Practical accessory recommendations - colour calibration cards, polarising filters, and tethering gear - that make post-production smoother.", "subtitle": "Practical accessory recommendations - colour calibration cards, polarising filters, and tethering gear - that make post-production smoother."}'::jsonb,
  '[{"type": "sections", "heading": "Recommended Photography Accessories & Studio Gear", "items": [{"title": "Colour Calibration Cards", "content": "Including a colour checker card in your first frame helps editors apply accurate white-balance and colour corrections."}, {"title": "Polarising Filters for Jewellery & Automotive", "content": "Circular polarisers reduce glare on car windscreens and jewellery glass, preserving underlying texture."}, {"title": "Tethering Cables & Clamps", "content": "Reliable shielded USB-C tethering cables keep direct capture stable during studio shoots."}]}]'::jsonb,
  TRUE, CURRENT_TIMESTAMP
) ON CONFLICT (slug) DO NOTHING;
