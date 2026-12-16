# RWV WorkHub
## What we're building
A role-based Indonesian workspace for RWV teams to manage archives, uploads, monitoring links, tasks and approvals.
## Who reads this
RWV team members, users and administrators.
## Pages
- Login and registration — create and enter demo admin or user accounts.
- Dashboard — operational overview and deadlines.
- Library and document views — upload, search, download and manage files.
- Tasks and review — create, submit, comment, request revision and approve work.
- Admin and profile — manage demo users, categories and personal details.
## Look & feel
BNI-inspired corporate navy, white and neutral gray with restrained orange accents; clear, compact operations layout.
## Login & data
Demo accounts and workspace records persist in this browser using local storage and IndexedDB for uploaded files; this is not a production backend and can later be replaced with Supabase.
## Assumptions
- Registration lets a demo user choose Admin or User; roles are not secure without a server.
- Initial content is clearly illustrative; no fabricated documents are presented as real company records.
- UI and workflows are built first, with local browser persistence as the temporary data layer.
