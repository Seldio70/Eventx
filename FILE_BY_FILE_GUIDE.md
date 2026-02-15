# File-by-File Guide

This is a practical map of the codebase.  
Each row explains what the file does and when you should edit it.

## Root Files

| File | Purpose | What it contains | Edit this when... |
|---|---|---|---|
| `package.json` | Project manifest | npm scripts (`dev`, `build`, `lint`, `preview`), dependencies (React, Supabase, GSAP, Tailwind, etc.) | You add/remove packages or scripts |
| `package-lock.json` | Exact dependency lock | Full resolved dependency tree for reproducible installs | You install/update dependencies |
| `vite.config.js` | Vite build config | React plugin and Tailwind Vite plugin setup | You change bundler/plugin behavior |
| `eslint.config.js` | Lint rules config | ESLint setup for JS/JSX + react hooks + react refresh | You change lint rules or ignored paths |
| `index.html` | App HTML shell | Root `<div id="root">` and module entry to `src/main.jsx` | You change meta tags, title, base shell |
| `.env.local` | Local runtime secrets | `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, currency var | You point to a different project/env |
| `.gitignore` | Git ignore rules | Ignored files/folders for repo hygiene | You add new generated artifacts |
| `README.md` | Setup and deployment guide | Project setup steps, function deploy commands, admin bootstrap SQL | You update setup/process documentation |
| `ARCHITECTURE.md` | Deep technical overview | End-to-end flows, RLS/security, backend and frontend architecture | You change architecture or major flows |
| `DEVELOPER_QUICKSTART.md` | Daily workflow cheat sheet | Fast setup, common commands, edit map, troubleshooting | You change dev workflow commands |
| `FILE_BY_FILE_GUIDE.md` | File reference index | File-level explanation of the codebase | You add/remove important files |

## Frontend Entry and App Shell

| File | Purpose | What it contains | Edit this when... |
|---|---|---|---|
| `src/main.jsx` | React app bootstrap | Imports CSS and renders `<App />` into `#root` | You add global providers or app-level wrappers |
| `src/App.jsx` | Main composition layer | Connects auth, events, tickets, payment-return hooks and renders main UI blocks | You change top-level page flow or feature wiring |
| `src/index.css` | Global styles and utilities | Tailwind import, font faces, custom utilities/components, global styling | You change global look and shared utility classes |

## Frontend Components

| File | Purpose | What it contains | Edit this when... |
|---|---|---|---|
| `src/components/Navbar.jsx` | Top navigation | Home/events links, search UI, auth button, tickets/admin actions | You change nav behavior or auth/ticket/admin button UX |
| `src/components/Hero.jsx` | Hero carousel | Renders DB events in carousel order with loading/error/empty states | You change hero layout or carousel behavior |
| `src/components/ProductViewer.jsx` | Event grid + buy modal | Renders DB events for purchase and calls checkout flow | You change event card/modal purchase experience |
| `src/components/AuthModal.jsx` | Sign-in modal | User mode (Google) and admin mode (email/password) forms | You change login UX or auth entry points |
| `src/components/TicketsModal.jsx` | User tickets UI | Lists paid orders and downloads ticket files | You change how tickets are shown/downloaded |
| `src/components/PaymentNoticeToast.jsx` | Floating payment status | Dismissible toast for payment success/warning/error notices | You change post-payment status messaging UI |
| `src/components/AdminPanel.jsx` | Admin event manager | Event list + create/edit form + archive/restore + image upload | You add admin features or event management fields |
| `src/components/TermsAndFooter.jsx` | Terms and footer section | Expandable terms blocks and footer links/social placeholders | You change legal/footer content and design |

## Frontend Hooks

| File | Purpose | What it contains | Edit this when... |
|---|---|---|---|
| `src/hooks/useAuth.js` | Auth + role state | Session loading, auth change subscription, Google sign-in, admin credential login, admin role check in `admin_users`, logout | You change auth providers or admin role logic |
| `src/hooks/useEvents.js` | Public events state | Fetch/reload active events and expose loading/error states | You change public event loading behavior |
| `src/hooks/useAdminEvents.js` | Admin CRUD state | Load all events and perform create/update/archive/restore/upload actions with success/error states | You change admin CRUD workflows |
| `src/hooks/useTickets.js` | Tickets list state | Fetch paid orders, reconcile pending orders, open/close tickets modal | You change ticket list loading or reconciliation rules |
| `src/hooks/usePaymentReturn.js` | Return-from-payment handler | Reads `payment` and `order_id` query params, confirms order, auto-downloads tickets, sets toast notice | You change payment return behavior or auto-download timing |

## Frontend Libraries

| File | Purpose | What it contains | Edit this when... |
|---|---|---|---|
| `src/lib/supabase.js` | Supabase client init | Browser client creation with session persistence and URL detection | You change Supabase client options |
| `src/lib/events.js` | Events API layer | Input sanitization, public/admin event queries, create/update/archive/restore, storage upload (type/size checks) | You add event fields or adjust validation/data access |
| `src/lib/checkout.js` | Checkout API layer | Calls Edge Functions `create-checkout` and `confirm-order`, enforces required env vars | You change checkout function endpoints/payloads |
| `src/lib/tickets.js` | Ticket file generation | Builds ticket HTML and triggers file download in browser | You change ticket format/content (eg QR code) |

## Frontend Legacy or Not Active in Main Flow

| File | Purpose | What it contains | Edit this when... |
|---|---|---|---|
| `src/pages/PaymentSuccess.jsx` | Legacy page | Simple redirect to `/` on success | You add router-based success page flow |
| `src/pages/PaymentFailed.jsx` | Legacy page | Countdown and redirect on failure | You add router-based failure page flow |
| `src/store/index.js` | Legacy Zustand store | Old color/scale store for previous UI | You revive old 3D/store-driven features |
| `src/constants/index.js` | Legacy constants | Older arrays/config not used by current main flow | You reintroduce or clean old static constants |

## Supabase Config and SQL

| File | Purpose | What it contains | Edit this when... |
|---|---|---|---|
| `supabase/config.toml` | Supabase local CLI config | Local ports/services/runtime config for Supabase tooling | You change local Supabase CLI behavior |
| `supabase/migrations/20260214150000_init_payments_schema.sql` | Base schema migration | Creates `events`, `orders`, `tickets`, indexes, triggers, base RLS policies, seed events | You evolve core payment/event/ticket schema |
| `supabase/migrations/20260214170000_admin_event_management.sql` | Admin/storage migration | Creates `admin_users`, admin event policies, storage bucket `event-images`, storage policies | You change admin authorization or image storage policy |

## Supabase Edge Functions

| File | Purpose | What it contains | Edit this when... |
|---|---|---|---|
| `supabase/functions/create-checkout/index.ts` | Start checkout | Authenticates user JWT, creates local order, logs into PokPay, creates sdk order, saves sdk mapping, returns `confirmUrl` | You change checkout payload, redirects, webhook URL logic |
| `supabase/functions/confirm-order/index.ts` | On-demand order confirmation | Verifies ownership, queries PokPay order status, updates local order status, ensures tickets for paid orders, returns hydrated order | You change reconciliation logic or status mapping |
| `supabase/functions/pokpay-webhook/index.ts` | Webhook receiver | Validates optional webhook token, resolves order via sdk order id, updates status, creates tickets when paid | You change webhook payload handling/security |

## How to Read the Code in Order

1. `src/main.jsx`
2. `src/App.jsx`
3. `src/hooks/useAuth.js`
4. `src/hooks/useEvents.js` and `src/lib/events.js`
5. `src/components/Hero.jsx` and `src/components/ProductViewer.jsx`
6. `src/lib/checkout.js`
7. `supabase/functions/create-checkout/index.ts`
8. `src/hooks/usePaymentReturn.js`
9. `supabase/functions/confirm-order/index.ts`
10. `supabase/functions/pokpay-webhook/index.ts`
11. `src/hooks/useTickets.js`, `src/components/TicketsModal.jsx`, `src/lib/tickets.js`
12. `src/components/AdminPanel.jsx` and `src/hooks/useAdminEvents.js`

