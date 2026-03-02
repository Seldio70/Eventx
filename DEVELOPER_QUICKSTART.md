# Developer Quickstart

Fast guide for working on this project day to day.

## 1. One-Time Setup

### Requirements

- Node.js 18+
- Supabase CLI installed
- Access to Supabase project: `tthgmrycsvgiqsbdjkfh`

### Install

```bash
npm install
```

### Frontend env (`.env.local`)

```env
VITE_SUPABASE_URL=https://tthgmrycsvgiqsbdjkfh.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_ANON_KEY
VITE_POKPAY_CURRENCY_CODE=EUR
```

### Apply DB migrations

```bash
supabase db push
```

### Deploy Edge Functions

```bash
supabase functions deploy create-checkout --project-ref tthgmrycsvgiqsbdjkfh --no-verify-jwt
supabase functions deploy confirm-order --project-ref tthgmrycsvgiqsbdjkfh --no-verify-jwt
supabase functions deploy pokpay-webhook --project-ref tthgmrycsvgiqsbdjkfh --no-verify-jwt
supabase functions deploy scan-ticket --project-ref tthgmrycsvgiqsbdjkfh --no-verify-jwt
```

### Set required function secret for ticket QR signing

```bash
supabase secrets set TICKET_QR_SECRET="REPLACE_WITH_LONG_RANDOM_VALUE" --project-ref tthgmrycsvgiqsbdjkfh
```

### Grant admin role (SQL Editor)

```sql
insert into public.admin_users (user_id, role)
values ('YOUR_AUTH_USER_UUID', 'admin')
on conflict (user_id) do update set role = excluded.role;
```

## 2. Run Locally

```bash
npm run dev
```

Open:

- `http://localhost:5173`

## 3. Daily Commands

### Validate code

```bash
npm run lint
npm run build
```

### Check git status

```bash
git status --short
```

## 4. Where To Edit What

### App shell and wiring

- `src/App.jsx`

### Authentication and role checks

- `src/hooks/useAuth.js`
- Admin role source: table `public.admin_users`

### Public events loading

- `src/hooks/useEvents.js`
- `src/lib/events.js` (`fetchPublicEvents`)

### Admin event CRUD

- `src/components/AdminPanel.jsx`
- `src/hooks/useAdminEvents.js`
- `src/lib/events.js` (`createEvent`, `updateEvent`, `archiveEvent`, `restoreEvent`)

### Hero section event rendering

- `src/components/Hero.jsx`

### Product cards and checkout modal

- `src/components/ProductViewer.jsx`

### Checkout API client

- `src/lib/checkout.js`

### Payment return and auto-download

- `src/hooks/usePaymentReturn.js`
- `src/lib/tickets.js`

### Tickets modal

- `src/components/TicketsModal.jsx`
- `src/hooks/useTickets.js`

### Edge Functions (server side)

- `supabase/functions/create-checkout/index.ts`
- `supabase/functions/confirm-order/index.ts`
- `supabase/functions/pokpay-webhook/index.ts`

### DB schema and policies

- `supabase/migrations/20260214150000_init_payments_schema.sql`
- `supabase/migrations/20260214170000_admin_event_management.sql`

## 5. Common Tasks Cheat Sheet

### Add a new form field to admin events

1. Add column in new migration.
2. Update `sanitizeEventPayload` in `src/lib/events.js`.
3. Update form state in `src/components/AdminPanel.jsx`.
4. Update UI display in `Hero`/`ProductViewer` if needed.

### Change event ordering behavior

- Hero order: `carousel_order` in `src/components/Hero.jsx`
- Product list order: `listing_order` in `src/components/ProductViewer.jsx`

### Change payment success/failure message

- `src/hooks/usePaymentReturn.js`
- Toast UI in `src/components/PaymentNoticeToast.jsx`

### Change ticket file format/content

- `src/lib/tickets.js`

## 6. Quick Troubleshooting

### CORS / preflight errors to functions

- Confirm function deployed to correct project ref.
- Ensure frontend `VITE_SUPABASE_URL` is exactly same project.
- Redeploy with `--no-verify-jwt` for current setup.

### Admin button not showing

- User is not in `public.admin_users`.
- Insert row with `auth.users.id` in SQL Editor.

### Payment returns but no ticket

- Check network call to `/functions/v1/confirm-order`.
- Check `orders` row has `pokpay_sdk_order_id`.
- Check webhook URL configured in PokPay and function deployed.

## 7. Suggested Workflow For Changes

1. Edit feature files.
2. Run `npm run lint`.
3. Run `npm run build`.
4. Test happy path + one failure path locally.
5. If server logic changed, deploy relevant Supabase function.

## 8. Longer Documentation

For full deep-dive architecture and flows:

- `ARCHITECTURE.md`

