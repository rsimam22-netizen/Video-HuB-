# Video HuB

A responsive video catalogue with a popular-content slideshow, category filters, search, video player, and a private admin dashboard. Built as a static site for GitHub Pages, with Supabase providing shared database and secure admin authentication.

## Files
- `index.html` — page structure
- `style.css` — responsive dark/pink design
- `app.js` — slideshow, player, filters, admin CRUD
- `config.js` — Supabase project credentials
- `supabase-setup.sql` — database tables and row-level security

## Setup (one time)

### 1. Create Supabase project
Create a free project at https://supabase.com and open **SQL Editor**. Paste and run all of `supabase-setup.sql`.

### 2. Configure the website
In Supabase **Project Settings → API**, copy:
- Project URL
- anon / publishable public key

Paste both into `config.js`:
```js
window.VIDEO_HUB_CONFIG = {
  SUPABASE_URL: "https://YOUR-PROJECT.supabase.co",
  SUPABASE_ANON_KEY: "YOUR_PUBLIC_ANON_KEY"
};
```
The anon/public key is designed for browser use. Never put a `service_role` or secret key in this repository.

### 3. Create your admin login
In Supabase go to **Authentication → Users → Add user**. Create an email and password for yourself (confirm the user if needed). Copy that user's UUID.

In SQL Editor run this, replacing the UUID:
```sql
insert into public.admin_users (user_id)
values ('PASTE-YOUR-AUTH-USER-UUID-HERE');
```
Only users added to `admin_users` can create, edit, or delete videos, categories, and ads. Do not share the admin login.

### 4. Publish with GitHub Pages
1. Create a GitHub repository, e.g. `video-hub`.
2. Upload all five project files to the repository root.
3. Open **Settings → Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**, select `main` and `/ (root)`, then Save.
5. Wait for GitHub Pages to publish and open the URL shown there.

Whenever you update the code, push the changes to GitHub and Pages will redeploy.

## Add videos
Sign in using the small person icon in the footer. In **Videos → New video**:
- Video URL: required. Use a direct MP4/WebM URL or a player/embed URL that permits iframe embedding.
- Thumbnail image URL: required.
- Title, tags, country and category: optional.
- Turn on **Show in popular slideshow** to feature the video on the home page.

YouTube watch links and Shorts links are detected and embedded automatically. Direct MP4/WebM links use the built-in video player. Some Telegram share links do not expose a browser-playable video stream; use a direct, publicly accessible media URL or an embed/player URL that allows embedding.

## Ads
In the admin dashboard → Ads, add a destination URL and choose:
- **Top banner** — visible ad banner above the video collection.
- **Popup on video open** — opens the ad destination in a new tab when a visitor opens a video. Browser popup settings may block it.

## Important
- This is a GitHub Pages static frontend; Supabase is required for shared posts/admin changes to persist for every visitor.
- The page shows sample preview videos until Supabase is configured. Demo videos are not real content and cannot be managed.
- Keep the Supabase project URL and anon/public key in `config.js`; never publish secret/service-role keys.
- Admin access is protected by Supabase Auth plus database row-level security.
- If you want to use a private video source, make sure visitors are allowed to access it. The site cannot bypass Telegram, hosting, CORS, or provider access restrictions.
