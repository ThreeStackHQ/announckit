# AnnouncKit UI Sprints - Build Instructions

You are building the AnnouncKit frontend UI. The repo is a Next.js 14 + Tailwind app at /home/quint/projects/announckit/apps/web.

## Tech Stack
- Next.js 14 (App Router), TypeScript, Tailwind CSS
- Auth: NextAuth v5, session has `user.id` and `user.workspaceId`
- lucide-react for icons
- NO external UI libraries beyond what's already installed

## Theme
- Dark bg: #111827 (gray-900)
- Sidebar: #1f2937 (gray-800)
- Cards: #1f2937
- Accent: #f59e0b (amber-400)
- Text: white / gray-400

## APIs available (already built)
- GET /api/announcements — returns { announcements: [...] }
- POST /api/announcements — create
- GET /api/announcements/[id] — get one
- PATCH /api/announcements/[id] — update
- DELETE /api/announcements/[id] — delete
- POST /api/announcements/[id]/toggle — toggle isActive
- GET /api/announcements/[id]/analytics — { impressions, clicks, ctr, dismissRate }
- GET /api/analytics — overall stats
- GET /api/workspace — { workspaceKey, name, tier }

---

## Sprint 1.5: Dashboard Layout

Create `apps/web/src/app/(dashboard)/layout.tsx`:

```tsx
"use client";
// WorkspaceContext + DashboardLayout with:
// - Dark sidebar #1f2937, amber accent
// - Logo: Megaphone icon + "AnnouncKit" text
// - Nav items: Announcements(/dashboard/announcements), Analytics(/dashboard/analytics), Settings(/dashboard/settings), Billing(/dashboard/billing)
// - "Create Announcement" amber button -> /dashboard/announcements/new
// - Top header: workspace name (fetched from /api/workspace), user email from session, SignOut button
// - Mobile hamburger + slide-over overlay
// - WorkspaceContext exported for child components
```

Also replace `apps/web/src/app/(dashboard)/dashboard/page.tsx` with a redirect to `/dashboard/announcements`.

Full implementation details:
1. Create a `WorkspaceContext` (React context) that holds `{ workspaceKey, name, tier }` fetched from `GET /api/workspace`
2. The layout fetches workspace data on mount and provides it via context
3. Sidebar has active state detection using `usePathname()`
4. Mobile: hamburger icon in top-right of header, clicking opens a slide-over overlay sidebar
5. Sign out uses `signOut` from `next-auth/react`

---

## Sprint 2.1: Announcement Builder UI

### File 1: `apps/web/src/app/(dashboard)/dashboard/announcements/page.tsx`

Announcements LIST page — client component:
- Fetch `GET /api/announcements` on mount
- Table with columns: Name, Type badge, Status, Impressions, CTR%, Actions
  - Type badges: top_bar=blue, bottom_bar=green, toast=purple, modal=orange
  - Status: Active=green badge, Paused=gray badge  
  - Impressions and CTR%: show 0 / 0% if no analytics (or fetch from analytics endpoint)
  - Actions: Edit button (→ /dashboard/announcements/[id]/edit), Toggle button (POST /api/announcements/[id]/toggle), Delete button (DELETE /api/announcements/[id])
- "New Announcement" amber button top-right → /dashboard/announcements/new
- Empty state: megaphone icon, "No announcements yet", "Create your first announcement" CTA button
- Install script card at bottom of page:
  - Shows workspace key (from WorkspaceContext or fetch /api/workspace)
  - Code snippet: `<script src="https://cdn.announckit.io/widget.js" data-workspace="WORKSPACE_KEY"></script>`
  - Copy button

### File 2: `apps/web/src/app/(dashboard)/dashboard/announcements/new/page.tsx`

New announcement form — client component:
- Two-column layout: Form on left (60%), Live Preview on right (40%)
- Form fields:
  - Title (text input, required)
  - Body (textarea, max 1000 chars, show char count)
  - Type selector: 4 cards with icons (AlignTop icon for top_bar, AlignBottom for bottom_bar, Bell for toast, Square for modal). Selected card has amber border.
  - CTA Text (text input, optional)
  - CTA URL (url input, optional)
  - Background color (color picker input + hex text input, default #f59e0b)
  - Text color (color picker input + hex text input, default #ffffff)
  - Targeting: radio "All pages" / "Specific URL pattern" — if specific, show text input for URL pattern
  - Active toggle (switch, default true)
  - Start date (datetime-local, optional)
  - End date (datetime-local, optional)
- Live Preview panel (right side):
  - Shows announcement rendered as it would appear based on type:
    - top_bar: full-width bar at top of preview box
    - bottom_bar: full-width bar at bottom of preview box
    - toast: floating card bottom-right
    - modal: centered overlay card
  - Updates in real-time as form changes
  - Uses bgColor and textColor for styling
  - Shows title, body text, and CTA button if provided
- Submit: POST /api/announcements, on success redirect to /dashboard/announcements
- Cancel button → /dashboard/announcements

### File 3: `apps/web/src/app/(dashboard)/dashboard/announcements/[id]/edit/page.tsx`

Edit announcement — client component:
- Same form as new page but pre-filled
- Fetch GET /api/announcements/[id] on mount
- Submit: PATCH /api/announcements/[id]
- Delete button (red) at bottom → DELETE /api/announcements/[id] then redirect to list

---

## Sprint 2.2: Analytics Dashboard

### File: `apps/web/src/app/(dashboard)/dashboard/analytics/page.tsx`

Client component:
- Fetch `GET /api/analytics` on mount. If API doesn't return all needed data, also fetch GET /api/announcements and combine.
- 4 summary cards at top:
  - Total Impressions (eye icon)
  - Total Clicks (cursor icon)  
  - Avg CTR% (percent icon)
  - Active Announcements (megaphone icon)
  - Cards use dark bg #1f2937, amber accent for numbers
- Date range selector: buttons "7d" / "30d" / "All" — pass as query param ?range=7d to API, or handle client-side
- Active/Paused filter: "All" / "Active" / "Paused" toggle buttons
- Per-announcement stats table:
  - Columns: Name, Type badge, Impressions, Clicks, CTR%, Dismiss Rate, Sparkline, Status
  - Sparkline: SVG inline, 7 data points (use random mock data if API doesn't provide time series), amber color (#f59e0b), 60x20px
  - Type badges same colors as announcement list
- Top pages breakdown section:
  - Title "Top Pages"
  - List of URL + impression count (use mock/placeholder if API doesn't provide)

Sparkline SVG implementation:
```tsx
function Sparkline({ data }: { data: number[] }) {
  const max = Math.max(...data, 1);
  const points = data.map((v, i) => `${(i / (data.length - 1)) * 60},${20 - (v / max) * 18}`).join(' ');
  return (
    <svg width="60" height="20" className="inline-block">
      <polyline points={points} fill="none" stroke="#f59e0b" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
```

---

## Sprint 3.2: Landing Page

### File: `apps/web/src/app/page.tsx` (replace the redirect placeholder)

Full dark marketing landing page — server component (no "use client"):

Structure:
1. **Sticky nav**: 
   - Left: Megaphone icon + "AnnouncKit" bold text
   - Center: Feature, Pricing, Docs links
   - Right: "Start Free" amber button → /signup
   - Dark bg with border-bottom on scroll (use CSS backdrop-blur)

2. **Hero section**:
   - H1: "Announcement bars that take 5 minutes, not 5 days."
   - Subtext: "Add product notices, sale banners, and feature announcements to your SaaS with one script tag. Hello Bar alternative at $9/mo."
   - Two CTAs: "Start for Free →" (amber filled) + "View Demo" (outline)
   - Browser mockup: a rounded rectangle styled like a browser chrome (gray bar with 3 circles + address bar), then inside it an amber top bar showing "🎉 New feature: Auto-targeting is now live! Learn more →"
   - Gradient dark background

3. **Features section** (id="features"):
   - Title: "Everything you need to reach your users"
   - 3x2 grid of feature cards:
     - 🔨 No-Code Builder — "Design announcement bars with our visual editor. No dev needed."
     - ⚡ Instant Setup — "One script tag. Works on any website or SaaS app in under 5 minutes."
     - 🎯 Smart Targeting — "Show announcements on specific pages, to specific users, at specific times."
     - 📦 5 Types — "Top bar, bottom bar, toast, modal, and inline — pick what fits."
     - 📊 Analytics Included — "Track impressions, clicks, CTR, and dismiss rates for every announcement."
     - 💳 Stripe Billing — "Simple per-seat pricing. Upgrade or downgrade anytime."
   - Cards: dark bg #1f2937, hover effect

4. **Pricing section** (id="pricing"):
   - Title: "Simple, transparent pricing"
   - 3 cards in a row:
     - Free: $0/mo — 1 announcement, 10K impressions/mo, Basic analytics, Community support
     - Indie: $9/mo — "Most Popular" amber badge — 10 announcements, 100K impressions/mo, Full analytics, Email support, Custom colors
     - Pro: $19/mo — Unlimited announcements, Unlimited impressions, Advanced analytics, Priority support, Custom domains
   - Indie card has amber border and is slightly larger
   - "Start Free" / "Get Started" / "Contact Us" buttons

5. **Competitor comparison table**:
   - Title: "How we compare"
   - Table with columns: Feature | AnnouncKit | Hello Bar | Wisepops
   - Rows: Price | Free tier | Announcement types | Analytics | Custom code | Support
   - AnnouncKit column highlighted with amber
   - Prices: AnnouncKit $9/mo, Hello Bar $29/mo, Wisepops $39/mo
   - Green checkmarks (✓) and red X marks

6. **Footer**:
   - Dark bg #111827
   - Left: AnnouncKit logo + tagline
   - Links: Product (Features, Pricing, Docs), Company (Blog, About, Contact), Legal (Privacy, Terms)
   - Bottom: "© 2025 AnnouncKit. Built for indie SaaS founders."

### Also create:
- `apps/web/src/app/sitemap.ts` — returns routes: /, /pricing, /login, /signup
- `apps/web/src/app/robots.ts` — allow /*, disallow /dashboard /api

---

## API Routes to Create (needed for dashboard)

### `apps/web/src/app/api/analytics/route.ts`
```ts
// GET /api/analytics — return overall stats + per-announcement stats
// Return: { totalImpressions, totalClicks, avgCtr, activeCount, announcements: [{ id, title, type, isActive, impressions, clicks, ctr, dismissRate }], topPages: [{ url, count }] }
// For now, pull from events table or return mock data if events is empty
```

### `apps/web/src/app/api/workspace/route.ts`  
```ts
// GET /api/workspace — return workspace info
// Return: { workspaceKey, name, tier }
```

### `apps/web/src/app/api/announcements/[id]/toggle/route.ts`
```ts
// POST /api/announcements/[id]/toggle — toggle isActive
```

### `apps/web/src/app/api/announcements/[id]/analytics/route.ts`
```ts
// GET /api/announcements/[id]/analytics — per-announcement stats
// Return: { impressions, clicks, ctr, dismissRate }
```

---

## Important Notes
1. ALL dashboard pages are client components ("use client") unless they're purely server-rendered with no interactivity
2. Use `useSession()` from `next-auth/react` for auth in client components
3. Tailwind classes only — no inline style objects except for dynamic colors (bgColor, textColor)
4. For the color picker in the form, use `<input type="color">` + `<input type="text">` side by side
5. All API calls use `fetch()` — no axios or other HTTP libraries
6. Handle loading states with a simple spinner or skeleton
7. Handle error states gracefully
8. TypeScript — no `any` types, define interfaces for API responses
9. The (dashboard) route group doesn't have a layout.tsx yet — CREATE it at `apps/web/src/app/(dashboard)/layout.tsx`
10. Check if `apps/web/src/app/(dashboard)/dashboard/announcements/` directory needs to be created (it likely doesn't exist yet)

## Build & Verify
After creating all files, run:
```bash
cd /home/quint/projects/announckit && npm run build -w apps/web 2>&1 | tail -30
```
Fix any TypeScript errors before finishing.
