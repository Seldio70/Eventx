# Fungate Architecture Guide

This document explains how the current project works end-to-end so you can continue development confidently.

## 1. System Overview

The app is a React + Vite frontend connected to Supabase for:

- Authentication
- Postgres database
- Storage
- Edge Functions

PokPay payment is handled through Supabase Edge Functions, not directly from browser secrets.

Main runtime entry:

- `src/main.jsx`
- `src/App.jsx`

Core areas:

- Public event browsing and purchase
- User authentication and ticket retrieval
- Admin-only event management
- Payment confirmation and ticket generation

## 2. Frontend Structure

Main orchestrator:

- `src/App.jsx`

App-level hooks:

- `src/hooks/useAuth.js`: session + role detection + login/logout
- `src/hooks/useEvents.js`: public events loading
- `src/hooks/useTickets.js`: paid orders and ticket list
- `src/hooks/usePaymentReturn.js`: payment redirect reconciliation

UI components:

- `src/components/Navbar.jsx`
- `src/components/Hero.jsx`
- `src/components/ProductViewer.jsx`
- `src/components/AuthModal.jsx`
- `src/components/TicketsModal.jsx`
- `src/components/AdminPanel.jsx`
- `src/components/PaymentNoticeToast.jsx`

Shared libs:

- `src/lib/supabase.js`: Supabase client
- `src/lib/events.js`: events CRUD + upload API
- `src/lib/checkout.js`: calls `create-checkout` + `confirm-order`
- `src/lib/tickets.js`: HTML ticket download utility

## 3. Data Model

Primary tables:

- `public.events`
- `public.orders`
- `public.tickets`
- `public.admin_users`

Defined in migrations:

- `supabase/migrations/20260214150000_init_payments_schema.sql`
- `supabase/migrations/20260214170000_admin_event_management.sql`

### 3.1 `events`

Holds the catalog for both:

- Hero carousel
- Product listing and checkout modal

Important columns:

- `id`
- `title`
- `location`
- `event_date_text`
- `image_url`
- `price`
- `currency_code`
- `is_active`
- `carousel_order`
- `listing_order`

### 3.2 `orders`

Created before redirecting to PokPay.

Important columns:

- `user_id`
- `event_id`
- `quantity`
- `unit_price`
- `total_amount`
- `status`
- `merchant_reference`
- `pokpay_sdk_order_id`
- `pokpay_transaction_id`
- `last_webhook_payload`

### 3.3 `tickets`

Generated once an order is confirmed paid.

Important columns:

- `order_id`
- `event_id`
- `ticket_code`

### 3.4 `admin_users`

Role-gating table for admin access.

Columns:

- `user_id` (references `auth.users`)
- `role` (currently only `admin`)
- `created_at`

## 4. Security and RLS

RLS is enabled on `events`, `orders`, `tickets`, and `admin_users`.

Key behavior:

- Public users can read only active events.
- Authenticated users can only read their own orders/tickets.
- Only users in `admin_users` can insert/update events.
- No delete policy for events. Admin flow is archive/restore.

Storage bucket:

- Bucket: `event-images`
- Public read
- Admin-only write/update/delete via `storage.objects` policies checked against `admin_users`

## 5. Authentication Flow

Implemented in `src/hooks/useAuth.js`.

User flow:

- Sign in via Google OAuth (`supabase.auth.signInWithOAuth`).

Admin flow:

- Sign in with email/password.
- Immediately check `admin_users` by current `auth.uid()`.
- If not present, user is signed out and shown unauthorized message.

Role source of truth:

- Database row in `public.admin_users`
- No localStorage-based admin role trust

## 6. Events Flow

### 6.1 Public Events

`useEvents` calls `fetchPublicEvents` from `src/lib/events.js`.

Filters and ordering:

- `is_active = true`
- ordered by `carousel_order`, then `listing_order`, then `created_at`

Used in:

- `Hero` (carousel display)
- `ProductViewer` (purchase cards + modal)

### 6.2 Admin Events

`useAdminEvents` drives admin panel operations:

- load events (active + archived)
- create
- update
- archive
- restore
- image upload

On success, it can call `onEventsChanged` so public event list refreshes.

## 7. Checkout and Payment Flow

### 7.1 Purchase Start

In `ProductViewer`:

1. User selects event and quantity.
2. Calls `createCheckoutSession({ eventId, quantity, accessToken })`.
3. Browser receives `confirmUrl` and redirects to PokPay.

### 7.2 `create-checkout` Edge Function

File:

- `supabase/functions/create-checkout/index.ts`

Server steps:

1. Validate JWT from browser.
2. Load event from DB and validate active status.
3. Create local `orders` row with `user_id`.
4. Login to PokPay using server secrets.
5. Create PokPay SDK order with webhook and redirect URLs.
6. Save `pokpay_sdk_order_id` mapping to order.
7. Return `confirmUrl` to frontend.

## 8. Payment Confirmation Flow

There are two confirmation paths to improve reliability.

### 8.1 Active Reconciliation on Return

Hook:

- `src/hooks/usePaymentReturn.js`

When URL contains `?payment=success&order_id=...`:

1. Calls `confirm-order` repeatedly.
2. If order is paid and tickets exist, downloads ticket HTML automatically.
3. Shows closeable toast notice.
4. Removes query params from URL.

### 8.2 Webhook Confirmation

Function:

- `supabase/functions/pokpay-webhook/index.ts`

Webhook updates order status and generates tickets when paid.
Optional webhook token can be validated via `POKPAY_WEBHOOK_TOKEN`.

### 8.3 `confirm-order` Edge Function

File:

- `supabase/functions/confirm-order/index.ts`

Does on-demand verification:

1. Verifies user JWT.
2. Ensures order belongs to user.
3. Fetches sdk order status from PokPay.
4. Updates order status.
5. Ensures tickets exist when paid.
6. Returns hydrated order + event + tickets.

## 9. Ticket Access and Download

Ticket listing:

- `useTickets` queries paid orders for current user.
- `TicketsModal` renders results.

Ticket download:

- `src/lib/tickets.js` creates HTML file and triggers browser download.

Auto-download trigger:

- `usePaymentReturn` once paid order with tickets is confirmed.

Manual download trigger:

- `TicketsModal` "Download Tickets" button.

## 10. Admin Panel UX Flow

`src/components/AdminPanel.jsx` has:

- Event list with active/archived status
- Create/Edit form
- Archive/Restore actions
- Image URL input
- Image upload input

Editable fields:

- title
- location
- event_date_text
- image_url
- price
- currency_code
- carousel_order
- listing_order
- is_active

Validation and sanitization happen in `src/lib/events.js`.

## 11. Supabase Setup Required

Frontend env vars:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

Functions secrets (server-only):

- `POKPAY_KEY_ID`
- `POKPAY_KEY_SECRET`
- `POKPAY_MERCHANT_ID`
- optional `POKPAY_WEBHOOK_TOKEN`
- optional redirect and base URL overrides

Deploy functions:

- `create-checkout`
- `confirm-order`
- `pokpay-webhook`

Apply DB migrations:

- `supabase db push`

Grant admin access:

```sql
insert into public.admin_users (user_id, role)
values ('YOUR_AUTH_USER_UUID', 'admin')
on conflict (user_id) do update set role = excluded.role;
```

## 12. Error Handling Patterns

Frontend:

- Hooks keep `isLoading` + `errorMessage`.
- Components render loading, error, and empty states.
- Admin panel surfaces mutation success/error feedback.

Backend:

- Edge functions return JSON messages and status codes.
- Failures in external provider calls are mapped to safe messages.
- Local order state is preserved for reconciliation attempts.

## 13. What Is Active vs Legacy

Active flows:

- `App` + hooks architecture
- Edge-function based checkout
- Admin CRUD via Supabase

Legacy/not currently wired by router:

- `src/pages/PaymentSuccess.jsx`
- `src/pages/PaymentFailed.jsx`

Older store not used by ticketing flow:

- `src/store/index.js`

## 14. Recommended Next Improvements

Short-term:

- Add QR code generation into `src/lib/tickets.js` output.
- Add pagination/search in AdminPanel event list.
- Add small audit metadata on events (created_by, updated_by).

Production hardening:

- Add centralized server logging/monitoring for Edge Functions.
- Add idempotency checks around ticket generation.
- Add integration tests for full payment lifecycle.

