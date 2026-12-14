# Cloudinary Image Storage & Daily Quota Setup

All website image uploads (Admin CMS images and Contact / Enquiry form sample images) now upload to **Cloudinary** and serve from Cloudinary's CDN (`res.cloudinary.com`) with automatic format/quality optimization (`f_auto,q_auto`).

---

## 1. Cloudinary Free Plan Storage & Limits

Cloudinary's Free plan uses a **25 monthly credits** pool (no credit card required to start):

| Resource | Credit Cost on Free Plan | Equivalent if used alone |
| :--- | :--- | :--- |
| **Managed Storage** | `1 GB = 1 credit` | Up to `25 GB` |
| **Monthly CDN Bandwidth** | `1 GB = 1 credit` | Up to `25 GB / month` |
| **Image Transformations** | `1,000 = 1 credit` | Up to `25,000 / month` |
| **Max File Size per Image** | Platform max `10 MB` | Contact/Enquiry forms restrict users to **images only (`JPG`, `PNG`, `WEBP`) up to `2 MB`** |
| **Admin API (Usage Check)** | `500 calls / hour` | Daily check uses `1` cached call per 24 hours (`0` media credits) |

> **How the Daily Usage Monitor Works:**
> When you open `/admin`, the **Cloudinary Storage & Daily Quota Monitor** calls `GET /api/cloudinary/usage`, which queries Cloudinary's Usage API (`GET https://api.cloudinary.com/v1_1/<cloud>/usage`) and caches the result on the server for **24 hours** (click **Refresh Usage** anytime for an immediate live check).
> - **80%+ credits used:** Shows a yellow warning banner in `/admin`.
> - **100%+ credits used:** Shows a red alert banner in `/admin` so you know to clean up unused files or upgrade before CDN delivery is throttled.

---

## 2. Create Your Free Cloudinary Account & Copy Keys

1. Go to [https://cloudinary.com/users/register_free](https://cloudinary.com/users/register_free) and create a free account.
2. Open the **Cloudinary Console / Dashboard** (`Programmable Media` -> `Dashboard` or `Settings` -> `API Keys`).
3. Copy these 3 values:
   - **Cloud Name** (e.g. `dxyz123abc`)
   - **API Key**
   - **API Secret**

---

## 3. Add Environment Variables

### Local Development (`web/.env.local`)
Open `web/.env.local` and fill in your credentials:

```env
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
CLOUDINARY_BASE_FOLDER=onenine
```

### Production (Vercel Dashboard)
1. Open your Vercel project -> **Settings** -> **Environment Variables**.
2. Add the same 4 variables for **Production** (and Preview if needed):
   - `CLOUDINARY_CLOUD_NAME`
   - `CLOUDINARY_API_KEY`
   - `CLOUDINARY_API_SECRET`
   - `CLOUDINARY_BASE_FOLDER` = `onenine`
3. Trigger a **Redeploy** in Vercel so the new environment variables take effect.

*(If you also deploy via `render.yaml`, set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` in the Render web service environment variables.)*

---

## 4. Upload Rules & Folder Structure

Uploads are signed server-side via `POST /api/cloudinary/upload` (your `CLOUDINARY_API_SECRET` never reaches the browser):

- **Contact & Enquiry Form (`scope: "contact"`)**
  - Folder: `onenine/contact-samples`
  - Allowed types: `JPG`, `JPEG`, `PNG`, `WEBP` images only
  - Max file size: **2 MB** per image (enforced on both client and server)
- **Admin CMS (`scope: "admin"`)**
  - Folders: `onenine/about`, `onenine/banners`, `onenine/services`, `onenine/resources`, `onenine/gallery`, `onenine/site`, etc.
  - Allowed types: `JPG`, `JPEG`, `PNG`, `WEBP`, `GIF`, `SVG`, `ICO`, `AVIF`
  - Max file size: **10 MB** per image (Cloudinary Free tier limit)

---

## 5. How Images Show on the Website

1. When you upload an image in `/admin` (for Services, About, Banners, Gallery, Site Logo/OG image, etc.), `POST /api/cloudinary/upload` returns the optimized `https://res.cloudinary.com/.../image/upload/f_auto,q_auto/...` URL.
2. Admin saves that Cloudinary URL directly into your backend CMS database, and public pages render images from `res.cloudinary.com` (whitelisted in `web/next.config.ts`).
3. If you want **previously uploaded Supabase images** to also live in Cloudinary, simply re-upload them in `/admin` or upload them to Cloudinary and paste the new URL.
