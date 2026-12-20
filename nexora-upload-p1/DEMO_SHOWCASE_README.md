# NEXORA Demo Showcase

## Public page
- `/demo` — separate showcase page, independent from `/work`.

## Admin
- Open Admin Panel → Content → Demo Showcase (`/admin/demos`).
- Create main categories with no parent.
- Create subcategories by selecting a main category as parent.
- Add demos with a title, main category, optional subcategory, live URL, thumbnail, description, tags, featured status and publish status.
- Edit and delete categories and demos from this screen.

## Existing demo projects
The first database initialization seeds the existing bundled demo sites into the showcase only when the new demo category table is empty. The entries use their local `/static/demos/...` paths and can be edited or unpublished from Admin.

## Database
The `demo_categories` and `demo_websites` tables are added to the existing SQLite / Neon PostgreSQL schema. Existing tables and Work projects are not replaced. The existing loader and page-transition code has not been modified.
