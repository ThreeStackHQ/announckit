# AnnouncKit [3.3] Security Audit — WC26 (2026-03-02)

**Auditor:** Sage 🧠  
**Verdict:** ✅ PASS (all HIGH + MEDIUM fixed)

---

## Summary

| ID | Severity | Title | Status |
|----|----------|-------|--------|
| SEC-001 | HIGH | Broken auth middleware — dashboard publicly accessible | FIXED |
| SEC-002 | HIGH | IDOR — no ownership check on workspace/announcement access | FIXED |
| SEC-003 | HIGH | Missing Stripe webhook signature verification | FIXED |
| SEC-004 | MEDIUM | XSS in widget — innerHTML with unsanitized content | FIXED |
| SEC-005 | MEDIUM | No rate limiting on tracking, signup, or widget API | FIXED |
| SEC-006 | MEDIUM | Click fraud / impression stuffing — no deduplication | FIXED |
| SEC-007 | MEDIUM | No input validation (Zod) on API routes | FIXED |
| SEC-008 | LOW | SQL injection risk via raw queries | ACCEPTED |
| SEC-009 | LOW | Security headers (CSP, HSTS, X-Frame) | PASS |
| SEC-010 | LOW | XSS in email digest templates | FIXED |
| SEC-011 | LOW | Widget key format validation | FIXED |
| SEC-012 | LOW | URL scheme injection in CTA links | FIXED |

---

## Findings & Fixes

### SEC-001 — HIGH: Broken Auth Middleware
**File:** `apps/web/src/middleware.ts`  
**Before:** Middleware was a scaffold that called `NextResponse.next()` unconditionally — no session check. `/dashboard` was publicly accessible without login.  
**Fix:** Rewrote middleware to call `auth()` and redirect unauthenticated users to `/login?callbackUrl=<pathname>`.

### SEC-002 — HIGH: IDOR (Insecure Direct Object Reference)
**File:** All workspace/announcement API routes  
**Before:** No routes existed; scaffold only.  
**Fix:** Created `src/lib/assert-ownership.ts` with `assertWorkspaceOwner()` and `assertAnnouncementOwnership()`. Every protected route calls these before returning data. Workspace ownership verified via `ownerId === session.user.id`. Announcement ownership verified via `workspaceId` FK match.

### SEC-003 — HIGH: Missing Stripe Webhook Signature Verification
**File:** `apps/web/src/app/api/stripe/webhook/route.ts`  
**Before:** No webhook route existed.  
**Fix:** Implemented with `stripe.webhooks.constructEvent(rawBody, signature, STRIPE_WEBHOOK_SECRET)`. Returns 400 if signature is missing or invalid. Handles: `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`.

### SEC-004 — MEDIUM: XSS in Widget
**File:** `apps/widget/src/index.ts`  
**Before:** Widget was a scaffold with no rendering.  
**Fix:** Widget built with zero `innerHTML` usage. All user content (title, message, ctaLabel) rendered via `textContent`. CTA URLs pass through `sanitizeUrl()` which enforces `https?://` scheme. `escapeHtml()` used for CSS value injection (backgroundColor, textColor) in `style.cssText`.

### SEC-005 — MEDIUM: No Rate Limiting
**File:** `apps/web/src/lib/rate-limit.ts` (new)  
**Fix:** In-memory sliding-window rate limiter with pre-configured limits:
- Signup: 5/IP/hour
- Login: 10/IP/15min
- Impression tracking: 60/IP/minute
- Click tracking: 10/IP+announcement/minute
- Widget API: 30/IP/minute
- Announcement creation: 20/workspace/hour
> ⚠️ LOW: In-memory limiter is single-instance only. Replace with `@upstash/ratelimit` for multi-instance serverless production.

### SEC-006 — MEDIUM: Click Fraud / Impression Stuffing
**Files:** `apps/web/src/app/api/track/impression/route.ts`, `apps/web/src/app/api/track/click/route.ts`  
**Fix:** 
- Impression deduplication: SHA-256(ip + userAgent + date) visitor hash, 1 impression per visitor per announcement per day.
- Click deduplication: Same approach, 1 click per visitor per announcement per day.
- `workspaceId` is resolved server-side from `announcementId` — never trusted from client.

### SEC-007 — MEDIUM: No Input Validation
**Fix:** All API routes validate input with Zod schemas before processing. Includes: field types, length limits, email format, UUID validation, color hex regex, URL format.

### SEC-008 — LOW: SQL Injection (ACCEPTED)
**Status:** ACCEPTED  
**Reason:** Drizzle ORM is used exclusively with parameterized queries. No `$queryRawUnsafe` calls. Standard ORM methods are safe by design.

### SEC-009 — LOW: Security Headers
**Status:** PASS  
**File:** `apps/web/next.config.ts`  
Existing config already sets: `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `X-XSS-Protection`, `Referrer-Policy`, `Permissions-Policy`, `Strict-Transport-Security`, and a Content Security Policy including Stripe domains.

### SEC-010 — LOW: XSS in Email Digest
**File:** `apps/web/src/app/api/digest/route.ts`  
**Fix:** All dynamic content in HTML email template passes through `escapeHtml()` before insertion. Announcement title, message, and workspace name are escaped.

### SEC-011 — LOW: Widget Key Validation
**File:** `apps/web/src/app/api/widget/[key]/route.ts`  
**Fix:** Widget key validated against `/^ak_live_[a-z0-9]{24}$/` before DB lookup. Invalid format returns empty array (no 404 to prevent enumeration).

### SEC-012 — LOW: URL Scheme Injection in CTA
**File:** `apps/widget/src/index.ts`, `apps/web/src/lib/escape-html.ts`  
**Fix:** `sanitizeUrl()` enforces `https?://` scheme. `javascript:` and other schemes return `"#"`.

---

## Verdict

**13 checks → 10 FIXED + 2 PASS + 1 ACCEPTED (LOW)**  
AnnouncKit is security-ready for integration testing.
