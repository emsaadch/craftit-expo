# CraftIt Mobile

CraftIt is a React Native mobile app built with [Expo](https://expo.dev/) and [Expo Router](https://docs.expo.dev/router/introduction/). It connects to a **Next.js backend** that exposes REST APIs under `/api` (for example `/api/auth/login`, `/api/orders`, and mobile-specific auth routes such as `/api/mobile/auth/...`).

**Package name:** `craftit-mobile`  
**Display name:** CraftIt  
**Deep link scheme:** `craftit://`

---

## Features

- **Authentication** — Login, forgot password; session handling with secure token storage and silent refresh on `401`.
- **Home & discovery** — Product browsing, search, manufacturer profiles, 3D product previews (Three.js / React Three Fiber).
- **Orders** — Order list, order detail, milestone timeline, tracking, post-delivery review, order chat.
- **Group buys** — Group buy listing and detail (some actions may deep-link to the website).
- **RFQs** — Request-for-quote flows including bid screens.
- **Messages** — Conversations and chat backed by your API.
- **Notifications** — In-app notification list; push via `expo-notifications`.
- **Wishlist** — Saved products.
- **Profile** — User profile, theme preferences (light/dark with configurable switch strategy).
- **Support** — Support tickets list, new ticket, ticket detail.
- **Real-time** — Server-Sent Events (SSE) for auth/session events when signed in.

---

## Tech stack

| Area | Libraries |
|------|-----------|
| Framework | Expo ~54, React 19, React Native 0.81 |
| Navigation | Expo Router ~6 |
| Data fetching | TanStack React Query v5 |
| HTTP | Axios (interceptors, token refresh queue) |
| State | Zustand; MMKV where applicable |
| Forms | React Hook Form + Zod |
| UI | Custom components, Gorhom Bottom Sheet, FlashList, Reanimated |
| 3D | `@react-three/fiber`, `@react-three/drei`, Three.js |
| Auth storage | Expo Secure Store |

---

## Prerequisites

- **Node.js** (LTS recommended; align with Expo 54 docs).
- **npm** (project uses `package-lock.json`).
- **Expo CLI / EAS CLI** as needed for local runs and cloud builds ([Expo documentation](https://docs.expo.dev/)).
- A running **CraftIt (or compatible) Next.js API** reachable from the device or emulator (see environment variables below).

For **physical devices**, `localhost` on your PC is not the phone’s localhost. Use your machine’s LAN IP (for example `http://192.168.1.10:3000/api`) and ensure the backend accepts connections from that host.

---

## Environment variables

Create a **`.env`** file in the project root (same folder as `package.json`). Expo loads variables prefixed with `EXPO_PUBLIC_` into the client bundle.

> **Note:** This repository’s `.gitignore` ignores `.env` and `.env.*` patterns. Do not commit real secrets. The template below matches **`.env.example`** in this repo (copy-paste friendly).

```env
# ── API URL ───────────────────────────────────────────────────────────────────
# The full base URL of your Next.js backend, including /api.
# The mobile app appends paths like /api/auth/login, /api/orders, etc.
# Development (same machine):  http://localhost:3000/api
# Development (physical device / LAN): http://192.168.x.x:3000/api
# Production:  https://yourdomain.com/api
EXPO_PUBLIC_API_URL=http://localhost:3000/api

# ── Website URL ───────────────────────────────────────────────────────────────
# The public-facing web app URL shown to users when they need to perform an
# action only available on the website (e.g. joining a group buy, accepting a bid).
# If this is not set, the "Visit website" bars will show as plain text (non-tappable).
# Should be just the base URL — no trailing slash, no path.
# Example: https://craftit.com
EXPO_PUBLIC_WEB_URL=https://yourdomain.com

# ── Theme ─────────────────────────────────────────────────────────────────────
# Controls how the app handles an in-app theme toggle (light ↔ dark).
# Options:
#   instant — switch theme without reloading the app; requires ALL screens and
#             components to use reactive themed styles (useTheme() hook).
#             Use this once the migration to reactive styles is complete.
#   reload  — fully reload the app on theme toggle (safe default while any
#             screen still uses static/hardcoded styles).
# Default (if unset): reload
EXPO_PUBLIC_THEME_SWITCH_STRATEGY=instant
```

### Variable summary

| Variable | Purpose |
|----------|---------|
| `EXPO_PUBLIC_API_URL` | Base URL for the backend API (must include `/api` if your server mounts routes there). |
| `EXPO_PUBLIC_WEB_URL` | Base URL of the marketing/web app for flows that open in the browser. |
| `EXPO_PUBLIC_THEME_SWITCH_STRATEGY` | `instant` or `reload` for theme changes (see comments above). |

**EAS builds:** Production and preview URLs can also be set per profile in `eas.json` under `build.<profile>.env`. Adjust those values for your deployment targets.

---

## Getting started

```bash
# Install dependencies
npm install

# Start the Metro bundler (uses extra Node heap via package script)
npm start
```

From the Expo dev tools you can open **Android**, **iOS**, or **web**.

In case you are running this app and your Next.js backend on your local machine for development, use these commands-->

Run this on your Next.js backend:
```bash
npm run dev -- -H 0.0.0.0
```
Then, run this on your Expo app:
```bash
npm start
```

Other scripts:

| Script | Command |
|--------|---------|
| Android (dev client) | `npm run android` |
| iOS (dev client) | `npm run ios` |
| Web | `npm run web` |
| Lint | `npm run lint` |

---

## Native builds & EAS

- **`app.json`** — App name, slug, bundle IDs (`com.craftit.mobile`), plugins (router, fonts, secure store, notifications, image picker, web browser), and EAS project reference.
- **`eas.json`** — Profiles for `development`, `preview`, and `production` builds; set `EXPO_PUBLIC_API_URL` (and other env) per profile for real devices and stores.

Install and log in to EAS as described in [Expo Application Services](https://docs.expo.dev/build/introduction/), then run builds with `eas build --profile <profile>`.

This project uses **`expo-dev-client`** for custom native capabilities; use a development build when testing native modules beyond Expo Go.

---

## Project structure (high level)

```
app/                 # Expo Router screens (file-based routing)
  (auth)/            # Login, forgot password
  (tabs)/            # Main tab shell: home, orders, messages, notifications, profile
  product/[id]       # Product detail
  order/[id]         # Order detail, chat, review
  group-buy/         # Group buy list & detail
  rfq/               # RFQ detail & bid
  manufacturer/[id]  # Manufacturer profile
  support/           # Support tickets
  search.js, wishlist.js
components/          # Reusable UI (chat, order, product, model viewer, etc.)
hooks/               # React hooks (auth, orders, chat, SSE, theme, …)
services/            # API modules (axios wrappers per domain)
store/               # Zustand stores
constants/           # Theme, query keys, order status, carriers
utils/               # Formatting, notifications helpers, theme storage
assets/              # Images, fonts (see app.json)
```

---

## API contract (brief)

The Axios instance in `services/api.js` uses `EXPO_PUBLIC_API_URL` as `baseURL` and attaches a **Bearer** access token from Secure Store for non-auth requests. Token refresh is queued on `401` responses. Auth-related paths are matched against `/api/mobile/auth/(login|refresh|logout)`.

Ensure your backend CORS, HTTPS (production), and mobile auth endpoints match this client behavior.

---

## Troubleshooting

- **Cannot reach API from a phone** — Use the computer’s LAN IP in `EXPO_PUBLIC_API_URL`, not `localhost`, and check firewall rules.
- **Theme flicker or wrong colors** — Try `EXPO_PUBLIC_THEME_SWITCH_STRATEGY=reload` until all screens use `useTheme()` consistently.
- **Metro / memory** — The `start` script increases Node’s old space size; if builds still fail, close other heavy apps or raise the limit further.
