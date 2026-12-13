# James Ellio Portfolio

The portfolio is served by Node.js and Express. MySQL stores the projects and contact messages; the XAMPP MySQL service can be used as the database.

## Setup

1. Start **MySQL** in the XAMPP Control Panel.
2. In phpMyAdmin, import `database/schema.sql`, then import `database/seed-projects.sql`. The seed script can be run again without duplicating the starter projects.
3. Copy `.env.example` to `.env`. Set a private administrator email and a password of at least 12 characters. Replace `SESSION_SECRET` with a random value of at least 32 characters. For example, generate one with:

   ```powershell
   node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
   ```

4. Install packages and start the website from this folder:

   ```powershell
   npm.cmd install
   npm.cmd start
   ```

5. Open `http://localhost:3000`. Sign in to `http://localhost:3000/admin` with the administrator credentials in `.env`.

The first server start creates the administrator account if the `admins` table is empty. Later changes to `ADMIN_EMAIL` or `ADMIN_PASSWORD` do not overwrite an existing account.

For an existing database created before contact subjects and retry-safe submissions were added, back up the database and run `database/migration-contact-subject-idempotency.sql` once. Existing contact messages retain their content and receive the subject `General inquiry`; no message rows are deleted.

## Contact email

The contact form validates and stores the subject with each message in MySQL. It uses a unique submission ID to prevent accidental duplicate storage and delivery when a visitor retries after a network interruption. To also email each message, configure all five SMTP values in `.env`: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, and `CONTACT_TO`. Use `SMTP_SECURE=true` for SMTP providers that require implicit TLS (commonly port 465); use `false` for STARTTLS providers (commonly port 587). If SMTP is not configured or delivery fails, the form reports that clearly and the message remains available in the admin inbox.

## Admin

The admin page supports adding, editing, and deleting projects, managing project links and technologies, reviewing saved contact messages, and deleting messages. Project URLs must use `https://` or `http://`. Sessions are stored in MySQL; login and contact submissions are rate limited.

Run the focused validation tests with:

```powershell
npm.cmd test
```

## Deploying to Vercel

This is an Express application with static files in `public/`; it has no frontend bundler or separate build step. Vercel detects the Express entry point in `index.js`, serves the public HTML and assets through its CDN, and routes API requests to Express. Use the **Express** framework preset. Leave the Build Command and Output Directory unset; use the default install command based on `package-lock.json`.

The portfolio gallery and capstone photos live in `public/images/journey/`. They are served as static first-party assets and are included in a Vercel deployment without an external image host or build step.

Vercel Functions cannot connect to a MySQL server running only on your computer. Before deploying:

1. Provision a managed MySQL database reachable from Vercel. Enable TLS when the provider supports it.
2. Run `database/schema.sql` and `database/seed-projects.sql` against that hosted database. For an existing portfolio database, run `database/migration-contact-subject-idempotency.sql` once instead of re-importing the schema.
3. Run `database/demo-crud.sql` against the same database to enable the public CRUD sandbox. Its records are isolated to the visitor's session and expire after 24 hours. Do not migrate local student records.
4. Add these environment variables in the Vercel project settings for each deployment environment:
   - `SESSION_SECRET`: a private random value of at least 32 characters. Generate one locally with `node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"` and enter it directly in Vercel; do not commit it.
   - `ADMIN_EMAIL` and `ADMIN_PASSWORD`: the private admin login. The password must be at least 12 characters.
   - `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, and `DB_PASSWORD`: credentials for the hosted database.
   - `DB_SSL=true` when the database requires TLS; otherwise use `false`.
   - `NODE_ENV=production`.
5. Optionally configure all of `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, and `CONTACT_TO` for email delivery. Without SMTP, contact messages are still saved in MySQL, but the form reports that email delivery is unavailable.
6. Connect the GitHub repository to Vercel or deploy with the Vercel CLI. Run `npm.cmd test` before deployment.

The application creates its first administrator if the hosted `admins` table is empty. The session table is managed by the MySQL session store. Serverless deployments do not run the local periodic session-cleanup timer.

### Project demos

- `/apps/crud-demo/` is a real MySQL CRUD sandbox. It accepts only fictional test data, keeps each browser session's records private from other sessions, and expires records after 24 hours.
- `/apps/student-profile/` validates a sample form on the server and returns a preview; it does not save submissions.
- `/apps/student-management/` is a read-only preview with fictional sample records. Login and changes are intentionally disabled for the public portfolio demo.
- `/` and these app pages can be deployed without exposing local PHP files. Vercel runs the Node.js APIs; the original XAMPP-only PHP endpoints are not uploaded or executed.

### GitHub setup

Install Git for Windows if `git` is not available, create an empty GitHub repository, then run these commands from the project directory (replace the URL with your repository):

```powershell
git init
git add .
git commit -m "Prepare portfolio for deployment"
git branch -M main
git remote add origin https://github.com/<YOUR-USERNAME>/<REPOSITORY>.git
git push -u origin main
```

### Vercel CLI

Install and authenticate the CLI only after configuring the hosted database and environment variables:

```powershell
npm.cmd install --global vercel
vercel login
vercel
vercel --prod
```

Alternatively, import the GitHub repository in the Vercel dashboard and deploy from there. Never upload `.env`; deployment secrets belong in Vercel's Environment Variables settings.
