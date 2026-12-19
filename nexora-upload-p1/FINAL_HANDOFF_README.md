# NEXORA Agency Website — Final Handoff

This package is based on the supplied NEXORA website project. Existing pages, campaign/festival systems, admin panel, and bundled demo showcase have been retained.

## Corrections included
- The homepage “Pick your vibe” (Bold / Calm / Luxury) controls now appear only in Normal Website Mode. They are hidden whenever a regular sale campaign is active; festival landing pages already use their dedicated festival layout.
- The campaign-mode “Start a Project” secondary button now keeps a dark, readable hover background with white text instead of filling with the campaign's red accent color.
- Updated the campaign stylesheet cache version so browsers fetch the corrected CSS.

- Homepage and related-work showcase cards now use a consistent two-column, landscape layout across Normal, Festival, and Sale Campaign modes.
- Wide showcase thumbnails now use `object-fit: contain` so the full preview image remains visible instead of being cropped; the image area keeps a dark neutral background where aspect ratios differ.
- Updated the main stylesheet cache version so browsers load the revised showcase styling.

## Vercel deployment requirements
This project includes `vercel.json` and `api/index.py` for the Flask serverless entry point. It supports PostgreSQL through `DATABASE_URL` (or `POSTGRES_URL`); use a hosted PostgreSQL database such as Neon for production. Do not rely on the local SQLite database for production persistence on Vercel because serverless local files are not durable across deployments/instances.

Configure these environment variables in Vercel Project Settings → Environment Variables:
- `DATABASE_URL`: PostgreSQL connection string from your hosted database.
- `SECRET_KEY`: a long, random secret used to sign session cookies.
- `ADMIN_PASSWORD`: a strong initial admin password for the first database initialization.

Set them for Production (and Preview/Development if needed), then redeploy. Keep these values private; do not commit them into the ZIP or Git repository.

## Before going live
1. Add the three environment variables above and confirm the database is reachable.
2. Visit `/admin` and complete the forced initial password change.
3. Replace placeholder business contact/social details in `config.py` or through Admin → Settings.
4. Test the homepage in Normal mode, each active campaign, a festival landing page, contact form, admin login, and uploaded media.
5. Remember that user-uploaded media stored on a serverless local filesystem may not be durable; use persistent object storage if you need uploads to survive serverless instance changes.

## Validation performed for this handoff
- Python source files passed Python syntax compilation.
- All 53 Jinja HTML templates parsed successfully.
- ZIP archive integrity check passed.
- A live Flask/browser test was not run in this environment because Flask and psycopg2 are not installed here. Install dependencies from `requirements.txt` and test against a configured PostgreSQL database before production launch.
