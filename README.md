# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) (or [oxc](https://oxc.rs) when used in [rolldown-vite](https://vite.dev/guide/rolldown)) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.

## PokPay + Supabase secure checkout

This app uses Supabase Edge Functions for checkout creation and webhook handling.
PokPay secrets are server-side only.

### 1) Frontend env

Copy `.env.example` to `.env.local` and fill:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

### 2) Database schema

Run:

```bash
supabase db push
```

This applies the migration that creates:

- `events`
- `orders`
- `tickets`
- `admin_users`
- RLS policies
- Storage bucket + storage policies for `event-images`

### 3) Edge function secrets

Create `supabase/.env.local` from `supabase/.env.example`, fill it, then set secrets:

```bash
supabase secrets set --env-file supabase/.env.local
```

Required server secrets include:

- `POKPAY_KEY_ID`
- `POKPAY_KEY_SECRET`
- `POKPAY_MERCHANT_ID`
- `TICKET_QR_SECRET`

Notes:

- Do not set `SUPABASE_*` using `supabase secrets set`; those are reserved.
- Supabase provides `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` automatically in functions runtime.

### 4) Deploy functions

```bash
supabase functions deploy create-checkout --no-verify-jwt
supabase functions deploy pokpay-webhook --no-verify-jwt
supabase functions deploy confirm-order --no-verify-jwt
supabase functions deploy scan-ticket --no-verify-jwt
```

### 5) Run app

```bash
npm run dev
```

Then choose ticket quantity and click `Pay on PokPay`.

## Auth setup

### Google sign-in (customer)

Enable Google provider in Supabase:

- Authentication -> Providers -> Google
- Add your Google OAuth credentials
- Set redirect URL to your app origin (for local: `http://localhost:5173`)

### Admin sign-in (email/password)

Create an admin user in Supabase:

- Authentication -> Users -> Add user
- Use email + password

The app provides an Admin login mode in the Sign In modal.

Grant admin access to that user (SQL Editor):

```sql
insert into public.admin_users (user_id, role)
values ('YOUR_AUTH_USER_UUID', 'admin')
on conflict (user_id) do update set role = excluded.role;
```
