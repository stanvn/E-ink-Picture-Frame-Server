# Frontend Foundation

This Vite + React application powers the administrative console for the e-ink picture frame project. The goal of the Step 4 work was to establish shared systems that future feature pages can build on.

## Architecture Overview

- **Routing** – React Router v6 powers top-level navigation with an authenticated admin layout and dedicated routes for the overview, frames, and photos sections.
- **State & Data Fetching** – [`@tanstack/react-query`](https://tanstack.com/query/latest) centralises API calls, caching, and loading/error states for frame and photo resources.
- **HTTP Client** – `src/api/client.js` wraps the Fetch API, applies the configured base URL (`VITE_API_BASE_URL`), and normalises error responses.
- **Providers** – `src/providers/AppProviders.jsx` wires up the React Query client, MUI theme, global notifications, and exposes a single wrapper that can be reused in tests.
- **Notifications** – `NotificationProvider` exposes a simple `notify({ message, severity })` helper that renders MUI snackbars.
- **Design System** – `src/theme/` defines the primary palette, typography, and component overrides. Shared UI primitives such as `PageHeader`, `StatCard`, `LoadingState`, `ErrorState`, and `EmptyState` live in `src/components/`.

## Coding Standards

- Prefer colocated feature hooks in `src/hooks/` for data access (e.g., `useFrames`, `usePhotos`), leaving the API layer focused on HTTP details.
- Keep layout components (`src/layouts/`) focused on structure and navigation. Page-level components (`src/pages/`) compose layouts, shared components, and hooks.
- Use default function parameters instead of `defaultProps` for functional components to avoid React 18 warnings.
- Wrap all network-facing features with the shared loading/error/empty state components to ensure consistent UX.

## Testing Strategy

- **Unit & Integration** – Vitest + React Testing Library (`npm run test --workspace frontend`) provide fast feedback for routing and UI behaviour. Mock `fetch` in tests to avoid cross-workspace coupling.
- **Coverage** – Vitest is configured to produce textual and HTML coverage reports (`npm run test --workspace frontend -- --coverage`).
- **Future Work** – As Step 5 introduces interactive workflows (create, edit, upload), add page-specific tests under `src/pages/__tests__/` that assert on the notification system, table rendering, and form validation.

## Local Development

- Start the frontend with `npm run dev:frontend`. The dev server proxies `/api` requests to `http://localhost:4000` so API calls continue to function without additional configuration.
- Override the backend URL by creating `frontend/.env` and setting `VITE_API_BASE_URL`.
- Run `npm run lint --workspace frontend` to ensure new code aligns with the existing ESLint rules.
