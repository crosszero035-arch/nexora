# Visual Editor
Start: run.bat (Windows) or bash run.sh. Sign in at /admin, then open /cms (or "Visual Editor" in the sidebar).
Click to edit; drafts autosave; Publish makes them live. "Duplicate" on a section makes a new one in the same design.
Back up: copy the instance folder and static/uploads. Hosting: on Vercel set DATABASE_URL (Postgres); image uploads need persistent disk, so commit images or use a host with one.
Limits: edits are keyed to element position, so after changing a template, check published edits. They apply in the browser.
