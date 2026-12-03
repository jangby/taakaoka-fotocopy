# Takaoka Fotocopy

A responsive Indonesian print-shop portal and staff workspace built with React, Vite, Supabase, and Google Drive. Includes online print orders, live queue UI, cashier checkout, inventory/analytics views, and admin/operator sign-in.

## Run locally

```bash
npm install
cp .env.example .env
npm run dev
```

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env` to enable persistence and authentication. The UI can be previewed without Supabase; the order list then lives in browser memory only.

## Supabase setup

1. Create a Supabase project and run `supabase/schema.sql` in its SQL Editor.
2. Add the project URL and anon key to `.env` (never put a service-role key in the browser).
3. Create staff accounts using Supabase Auth. Promote the owner account by running the commented `UPDATE` at the bottom of the schema. New accounts default to the `operator` role; the owner/admin can update `profiles.role` to `admin`.
4. Deploy the Drive function: `supabase functions deploy upload-to-drive`.
5. Set function secrets (never commit these):

```sh
supabase secrets set GOOGLE_SERVICE_ACCOUNT_EMAIL="..." \
  GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY="..." \
  GOOGLE_DRIVE_FOLDER_ID="..."
```

The Edge Function also receives `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` from the Supabase project. Share the destination Drive folder with the service-account email as an editor. The function limits uploads to 25 MB and PDF, DOC/DOCX, JPG, or PNG. Public self-order uploads are permitted, while authenticated staff sessions are validated; Drive credentials remain server-side.

## Roles and access

- **Admin**: POS, online orders, analytics, inventory, and user/profile administration through Supabase RLS.
- **Operator**: POS and queue operations; owner analytics is restricted.
- **Customer**: submits an order and receives a queue token; customer-facing order lookup UI uses the live queue feed when available.

For production, configure Supabase Auth email confirmation and rate limits, use a restricted Drive folder, and review public order-submission abuse controls and pricing rules. The browser's price estimate is for customer convenience; production payments and final price validation should be performed by a trusted server-side function.
