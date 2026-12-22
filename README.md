# AR Edutech Claim System — repaired PWA package

## Included files
- `index.html` — repaired claim app (iPhone Safari input reflow fix)
- `manifest.webmanifest` — PWA manifest
- `service-worker.js` — offline app-shell caching
- `icons/` — PWA and iPhone Home Screen icons
- `cloud-config.js` — Supabase Project URL + public anon-key placeholders
- `cloud-sync.js` — email magic-link sign-in and two-way expense sync
- `supabase-schema.sql` — private table and Row Level Security policies

## Why cloud was not connecting before
The app referenced `cloud-config.js` and `cloud-sync.js`, but those files were not in the GitHub repository. This package supplies them. Cloud sync still requires your own Supabase project configuration; it is not possible to connect without the project URL, public anon key, and database table.

## Publish to GitHub Pages
Upload the contents of this folder to the ROOT of the same GitHub Pages repository, keeping the `icons` folder structure. The main file must be named `index.html`.

## Configure Supabase
1. Create/open a Supabase project.
2. In Supabase > SQL Editor, run the complete `supabase-schema.sql` file.
3. In Project Settings > API, copy the Project URL and the **public anon/publishable key** (not the service_role/secret key).
4. Edit `cloud-config.js` and replace the two placeholder strings:
   - `PASTE_YOUR_SUPABASE_PROJECT_URL_HERE`
   - `PASTE_YOUR_SUPABASE_PUBLIC_ANON_KEY_HERE`
5. In Supabase > Authentication > URL Configuration, set the Site URL to your GitHub Pages URL and add that same URL to the Redirect URLs allowlist.
6. Commit the files to GitHub Pages. Wait for deployment, reload the app, enter your email in Cloud synchronisation and press Connect cloud account. Open the emailed sign-in link on the same device.
7. Sign in with the same email on the iPhone and Surface. The app then pulls and pushes expense records automatically; use Sync now to force a sync.

## Important data notes
- Local expenses remain in the browser's IndexedDB first. Cloud sign-in does not erase local records; first sync merges by record ID and last-updated time.
- Image receipts are synchronised as data URLs in the table. Large images can increase database/network usage; a dedicated private Storage bucket is a good later improvement if receipt volume becomes large.
- Never publish a Supabase `service_role` or secret key in `cloud-config.js`.
- This is a PWA, not an App Store IPA. For iPhone install: open the live HTTPS GitHub Pages URL in Safari > Share > Add to Home Screen.

## iPhone layout fix
Mobile form controls now use at least 16px text and flexible height. This avoids Safari's automatic input zoom and fixed-height field reflow that can make the page jump or appear to overlap when a field is focused.
