# AR Edutech Claims — Latest Cloud + PWA bundle

This bundle uses the latest AR Edutech Claims layout from the Cloud-Ready HTML, including the centered AR Edutech logo, the supplied Settings gear image, the premium navy header, the right-side days-left counter, horizontal Dashboard / Add Expense pages, and the Option 2 premium cash chime.

## Files included

- `index.html` — latest app with standardized category labels, category dropdown, Expense Summary category chips, and Supabase cloud-sync setup.
- `manifest.webmanifest` — installable PWA metadata.
- `service-worker.js` — app-shell caching and update handling for offline launch.
- `icons/` — 192 px, 512 px, and Apple touch icons derived from the AR mark.
- `supabase/setup.sql` — database table, row-level security policies, and private receipt bucket setup.
- `AR-Edutech-Claims-Supabase-Setup.sql` — same SQL at the bundle root for easy access.

## Deploy to GitHub Pages

1. Download and extract the ZIP.
2. Upload the **contents** of this folder to the root of your second GitHub repository (not the containing folder itself).
3. Replace the old `index.html`, `manifest.webmanifest`, and `service-worker.js`; upload the `icons` folder and `supabase` folder.
4. In GitHub, open **Settings → Pages** and confirm branch `main`, folder `/(root)`.
5. Wait for the Pages deployment to complete, then open the HTTPS GitHub Pages URL.

## Supabase one-time setup

1. In Supabase, open **SQL Editor → New Query**.
2. Paste the contents of `supabase/setup.sql` and click **Run**. The script is safe to run again: it creates the table if missing, refreshes the named policies, and keeps the receipt bucket private.
3. In **Project Settings → API Keys**, copy the Project URL and **Publishable key**. Never put a Secret key, `service_role` key, account password, or database password in the HTML or GitHub repository.
4. In **Authentication → URL Configuration**, set the Site URL to your GitHub Pages app URL and add the same URL (including the repository path) to the Redirect URLs allow list. Example pattern: `https://YOUR-USERNAME.github.io/YOUR-REPOSITORY/`.
5. Open the app, go to the Cloud synchronization panel, expand **Set up cloud connection**, enter the Project URL and Publishable key, and save.
6. Enter your email and choose **Send sign-in link**. Open the email link on that device. Repeat on your other device with the same project, same email, and same GitHub Pages URL.

## How data is stored

The app keeps an IndexedDB local copy on each device. After Supabase is configured and the user signs in, it synchronizes expense records to `public.claim_expenses` and receipt images to the private `claim-receipts` Storage bucket. The cloud sync is not active until the project settings, SQL, Auth redirect URL, and email sign-in are complete.

Before the first cross-device sync, export a JSON backup from the current app on each device. Keep the original app and backups until you verify records and receipts on both devices. Do not share database passwords or Supabase Secret keys.

## Category formatting

Category names are normalized to the standard labels (including `Office Equipment`) when shown in the dashboard, chart, and Expense Summary. The entry form labels and dropdown use one consistent font, size, spacing, and control height.
