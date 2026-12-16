# Old site (snapshot from 2026-11-04)

The Maple Flips dashboard as it was before the redesign. Kept so it can be restored. Don't delete it.

Contains the code that ran https://maple-flips.vercel.app: `flipbot/` (incl. `static/index.html`), `api/`, `middleware.js`, `vercel.json`, `package.json`, `public/`, `tests/`.
Not copied: `data/` (cache, snapshots, icons) and `.env`. The redesign doesn't change these.

## Restore

From the project root:

    cp -R old-site/flipbot old-site/api old-site/public old-site/tests .
    cp old-site/middleware.js old-site/vercel.json old-site/package.json old-site/package-lock.json .

Then redeploy: `vercel deploy --prod --scope itairas-projects`.
Vercel also keeps the old production deployment, so `vercel rollback` restores the live site without a redeploy.
