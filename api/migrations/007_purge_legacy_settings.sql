-- 007_purge_legacy_settings.sql
-- Removes deprecated legacy address keys and replaces any legacy SmartPHOTOeditors /
-- old phone / old email / old logo values stored in site_settings with canonical
-- One Nine Image Services values from COMPANY_FACT_SHEET.md.

DELETE FROM site_settings
WHERE key IN (
    'footer_address_usa',
    'footer_address_usa_title',
    'footer_address_india',
    'footer_address_india_title',
    'footer_address_philippines',
    'footer_address_philippines_title'
);

UPDATE site_settings
SET value = 'One Nine Image Services', updated_at = CURRENT_TIMESTAMP
WHERE key = 'site_name'
  AND (
    value ILIKE '%smartphoto%'
    OR value ILIKE '%lirisha%'
    OR value IS NULL
    OR BTRIM(value) = ''
  );

UPDATE site_settings
SET value = '/images/onenine-logo-dark.png', updated_at = CURRENT_TIMESTAMP
WHERE key = 'site_logo'
  AND (
    value ILIKE '%SPE-logo%'
    OR value ILIKE '%camera-logo%'
    OR value ILIKE '%lirisha%'
    OR value IS NULL
    OR BTRIM(value) = ''
  );

UPDATE site_settings
SET value = '/images/logo-white.png', updated_at = CURRENT_TIMESTAMP
WHERE key = 'site_footer_logo'
  AND (
    value ILIKE '%SPE-logo%'
    OR value ILIKE '%camera-logo%'
    OR value ILIKE '%lirisha%'
    OR value IS NULL
    OR BTRIM(value) = ''
  );

UPDATE site_settings
SET value = '+91 7719191992', updated_at = CURRENT_TIMESTAMP
WHERE key IN ('contact_phone', 'contact_whatsapp')
  AND (
    value LIKE '%855%'
    OR REGEXP_REPLACE(COALESCE(value, ''), '\D', '', 'g') IN ('8556956028', '18556956028', '8559240830', '18559240830', '8557291549', '18557291549')
    OR value IS NULL
    OR BTRIM(value) = ''
  );

UPDATE site_settings
SET value = 'info@onenineimageservices.com', updated_at = CURRENT_TIMESTAMP
WHERE key = 'contact_email'
  AND (
    value ILIKE '%smartphoto%'
    OR value ILIKE '%imageeditingagency%'
    OR value ILIKE '%admin@lirisha.com%'
    OR value IS NULL
    OR BTRIM(value) = ''
  );

UPDATE site_settings
SET value = '[{"id":"loc-india","title":"INDIA","address":"No 9, 1st Floor, KVN Complex, NRI Layout Main Road, Ramamurthy Nagar, Bangalore - 560016","countryCode":"IN","phone":"+91 7719191992"}]',
    updated_at = CURRENT_TIMESTAMP
WHERE key = 'footer_locations_json'
  AND (
    value ILIKE '%116 Village Blvd%'
    OR value ILIKE '%Princeton%'
    OR value ILIKE '%Banaswadi%'
    OR value ILIKE '%560 043%'
    OR value ILIKE '%Aeon Towers%'
    OR value ILIKE '%Davao%'
    OR value ILIKE '%Philippines%'
    OR value IS NULL
    OR BTRIM(value) = ''
  );

INSERT INTO site_settings (key, value, metadata)
VALUES (
    'footer_locations_json',
    '[{"id":"loc-india","title":"INDIA","address":"No 9, 1st Floor, KVN Complex, NRI Layout Main Road, Ramamurthy Nagar, Bangalore - 560016","countryCode":"IN","phone":"+91 7719191992"}]',
    '{"label": "Footer Headquarters"}'::jsonb
)
ON CONFLICT (key) DO NOTHING;

UPDATE site_settings
SET value = REPLACE(value, 'Â©', '©'), updated_at = CURRENT_TIMESTAMP
WHERE key = 'footer_copyright' AND value LIKE '%Â©%';

UPDATE site_settings
SET value = '© 2026 One Nine Image Services. All Rights Reserved.', updated_at = CURRENT_TIMESTAMP
WHERE key = 'footer_copyright'
  AND (
    value ILIKE '%smartphoto%'
    OR value ILIKE '%lirisha%'
    OR value ILIKE '%imageeditingagency%'
  );

UPDATE site_settings
SET value = 'One Nine Image Services is a global outsourced image editing studio with 50+ dedicated photo artists, delivering 12–24h turnaround, multi-stage QA consistency, and pixel-level accuracy for top commercial photographers and e-commerce brands.',
    updated_at = CURRENT_TIMESTAMP
WHERE key = 'footer_brand_desc'
  AND (
    value ILIKE '%smartphoto%'
    OR value ILIKE '%(SPE)%'
    OR value ILIKE '%over 200%'
    OR value ILIKE '%since 2010%'
    OR value ILIKE '%lirisha%'
  );
