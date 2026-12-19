-- 004_site_settings.sql
CREATE TABLE IF NOT EXISTS site_settings (
    key VARCHAR(100) PRIMARY KEY,
    value TEXT,
    metadata JSONB DEFAULT '{}'::jsonb,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO site_settings (key, value, metadata)
VALUES 
    ('site_name', 'One Nine Image Services', '{"label": "Site Name"}'::jsonb),
    ('site_tagline', 'Outsource Image Editing Services', '{"label": "Tagline"}'::jsonb),
    ('site_logo', '/images/onenine-logo-dark.png', '{"label": "Header Logo"}'::jsonb),
    ('site_footer_logo', '/images/logo-white.png', '{"label": "Footer Logo"}'::jsonb),
    ('site_favicon', '/favicon.png?v=2', '{"label": "Favicon / Top Page Icon"}'::jsonb),
    ('contact_phone', '+91 7719191992', '{"label": "Phone"}'::jsonb),
    ('contact_email', 'info@onenineimageservices.com', '{"label": "Email"}'::jsonb),
    (
        'footer_locations_json',
        '[{"id":"loc-india","title":"INDIA","address":"No 9, 1st Floor, KVN Complex, NRI Layout Main Road, Ramamurthy Nagar, Bangalore - 560016","countryCode":"IN","phone":"+91 7719191992"}]',
        '{"label": "Footer Headquarters"}'::jsonb
    )
ON CONFLICT (key) DO NOTHING;
