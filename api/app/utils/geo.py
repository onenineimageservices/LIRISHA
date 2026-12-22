"""Geo gate helpers for public pricing content.

Pricing is shown outside India and hidden for visitors located in India
(IP-location based; VPN use can bypass it, which the owner accepts).
Unknown country = show pricing.

Country is read only from platform/CDN-set headers (Cloudflare, Vercel,
Netlify, CloudFront). Arbitrary client-supplied country values are never
trusted. Note the public site's browser calls this API directly, so these
headers are present only when the API itself sits behind such a platform;
the frontend middleware is the primary gate, this is defence in depth.
"""

PLATFORM_COUNTRY_HEADERS = (
    "X-Vercel-IP-Country",
    "CF-IPCountry",
    "X-NF-Country",
    "CloudFront-Viewer-Country",
)


def normalize_country(value):
    if not isinstance(value, str):
        return None
    code = value.strip().upper()
    if len(code) != 2 or not code.isalpha():
        return None
    if code in ("XX", "T1"):  # Cloudflare unknown / Tor
        return None
    return code


def country_from_headers(headers):
    for name in PLATFORM_COUNTRY_HEADERS:
        country = normalize_country(headers.get(name))
        if country:
            return country
    return None


def should_show_pricing(country):
    return normalize_country(country) != "IN"
