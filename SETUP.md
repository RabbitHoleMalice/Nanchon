# Voodoo Business Ledger

A dark green, mint and cyan business ledger with a shared PostgreSQL database. The frontend is a static GitHub Pages site; Supabase supplies the central database and login service. There is no browser-local payment storage, and no secret key is included.

## Set up the shared database

1. Create a new project at https://supabase.com/dashboard.
2. Open its SQL Editor and run the complete `schema.sql` file once. It creates the central payment table, automatically calculated balance, editable due date with a seven-day default, and notes, affiliation constraints, and row-level security policies.
3. Under Authentication, turn off public user signups. In Authentication > Users, create an email/password user for each authorized staff member (confirm the email if the dashboard offers that option).
4. Copy each user's UUID from Authentication > Users. Grant each user ledger access by running this statement in the SQL Editor (replace the example UUID):

   ```sql
   insert into public.ledger_members (user_id)
   values ('00000000-0000-0000-0000-000000000000');
   ```

   All authorized users share the same records and can add, edit, delete, and export them. A signed-in user without a membership cannot access records. To remove access, delete the matching membership from `ledger_members` using the SQL Editor.
5. Copy the project URL and **publishable** key (`sb_publishable_...`) from the project's Connect dialog or API keys settings. Replace the two placeholders in `config.js` with those values. Do not use a service-role key, secret key, database password or user credentials in this file or repository. The publishable key is deliberately public; the database policies protect the records.

## Publish through GitHub Pages

1. Use the existing public repository **RabbitHoleMalice/Nanchon**.
2. Confirm that `index.html`, `config.js`, `schema.sql`, `SETUP.md`, and `.nojekyll` are in the root of the main branch.
3. In the repository's Settings > Pages, choose **Deploy from a branch**, then `main` and `/ (root)`. Save. GitHub will display the live site URL after deployment.
4. Open that URL, sign in with a Supabase user authorized in step 4 above, and submit a test payment record. Open the same URL in another browser and sign in as another authorized user. Both should see the same row. Delete the test row when done.

GitHub Pages provides static hosting, not a database server. Supabase handles all database and authentication calls over HTTPS. If you prefer a different backend or host, the app can be adapted.

## Use the ledger

- Data entry: Incoming or Outgoing, Date, Account, Property (defaults to n/a), Cost, Amount Paid, Affiliation (24 groups plus No Affiliation), Payment Terms, Date Due, and optional Notes.
- Amount owed = Cost − Amount Paid, calculated as integer currency cents. Incoming means we charge and receive payment; Outgoing means we agree to pay and make payment.
- Payment due by defaults to Date + 7 calendar days; choose 14 days, 1 calendar month, 3 calendar months, or a custom date on or after the entry date. Month presets clamp to the last valid day of the target month.
- Amount owed is a generated column in PostgreSQL; due dates and notes can be edited with the record.
- Business Records: newest first; search including direction, property and notes; refresh, edit, delete, and CSV export including direction, property, due date, signed cash impact and notes. The organization ledger balance is actual incoming payments received minus actual outgoing payments made, with outstanding incoming and outgoing obligations shown separately.
- The refresh button fetches current shared records. Sign-in sessions are kept in memory and require sign-in again when the page is reopened.
- Export a CSV regularly as an independent backup. Existing records in the earlier standalone HTML file are not migrated automatically; export them first if they are needed.

## Security and deployment notes

The Pages URL may be accessible to anyone, but the database requires an authenticated user and membership in `ledger_members`. Keep all secret keys and database credentials outside the repository. Use unique passwords, and only authorize trusted members because every member has full ledger access.

The source is ready to configure and publish; it does not contain an active project URL, account, or credentials. The live database must be provisioned by the Supabase project owner before the application can connect.

References:
- https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site
- https://supabase.com/docs/guides/database/postgres/row-level-security
- https://supabase.com/docs/guides/getting-started/api-keys
