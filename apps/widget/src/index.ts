/**
 * AnnouncKit Widget — v1.0
 * <3KB gzipped goal.
 * XSS-safe: all user content rendered via textContent or escapeHtml (never innerHTML directly).
 *
 * Usage:
 *   <script src="https://cdn.announckit.threestack.io/widget.js"
 *     data-workspace-key="ak_live_YOUR_KEY"></script>
 */

(function () {
  "use strict";

  // ─── XSS Prevention ────────────────────────────────────────────────────────
  function escapeHtml(str: string): string {
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#x27;")
      .replace(/\//g, "&#x2F;");
  }

  /** Only allow http/https URLs for CTA links */
  function sanitizeUrl(url: string | null | undefined): string {
    if (!url) return "#";
    const t = url.trim();
    return /^https?:\/\//i.test(t) ? t : "#";
  }

  // ─── Types ─────────────────────────────────────────────────────────────────
  interface Announcement {
    id: string;
    title: string;
    message: string;
    ctaLabel?: string | null;
    ctaUrl?: string | null;
    type: "bar_top" | "bar_bottom" | "toast" | "modal";
    backgroundColor: string;
    textColor: string;
    dismissible: boolean;
    targetUrlPattern?: string | null;
  }

  // ─── Config ────────────────────────────────────────────────────────────────
  const script = document.currentScript as HTMLScriptElement | null;
  const workspaceKey = script?.getAttribute("data-workspace-key") ?? "";
  const apiBase =
    script?.getAttribute("data-api-url") ??
    "https://announckit.threestack.io";

  if (!workspaceKey || !/^ak_live_[a-z0-9]{24}$/.test(workspaceKey)) {
    console.warn("[AnnouncKit] Invalid or missing data-workspace-key");
    return;
  }

  // ─── localStorage helpers ──────────────────────────────────────────────────
  const STORAGE_PREFIX = "ak_dismissed_";

  function isDismissed(id: string): boolean {
    try {
      return !!localStorage.getItem(STORAGE_PREFIX + id);
    } catch {
      return false;
    }
  }

  function markDismissed(id: string): void {
    try {
      localStorage.setItem(STORAGE_PREFIX + id, "1");
    } catch {
      // localStorage unavailable (private browsing, etc.) — fail silently
    }
  }

  // ─── URL pattern matching ──────────────────────────────────────────────────
  function matchesCurrentUrl(pattern: string | null | undefined): boolean {
    if (!pattern) return true; // No pattern = show everywhere
    try {
      // Simple glob: * matches anything
      const regex = new RegExp(
        "^" + pattern.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*") + "$"
      );
      return regex.test(window.location.pathname);
    } catch {
      return true;
    }
  }

  // ─── Tracking ─────────────────────────────────────────────────────────────
  function trackImpression(ann: Announcement): void {
    // Fire-and-forget; errors are silently ignored to not break page
    // workspaceId is resolved server-side — never sent from client
    fetch(`${apiBase}/api/track/impression`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ announcementId: ann.id }),
      keepalive: true,
    }).catch(() => {});
  }

  function trackClick(ann: Announcement): void {
    fetch(`${apiBase}/api/track/click`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ announcementId: ann.id }),
      keepalive: true,
    }).catch(() => {});
  }

  // ─── Bar renderer ─────────────────────────────────────────────────────────
  function renderBar(ann: Announcement): void {
    const el = document.createElement("div");
    el.id = `ak-bar-${ann.id}`;
    el.setAttribute("role", "banner");
    el.setAttribute("aria-live", "polite");
    el.style.cssText = `
      position: fixed;
      ${ann.type === "bar_bottom" ? "bottom: 0" : "top: 0"};
      left: 0; right: 0;
      background: ${escapeHtml(ann.backgroundColor)};
      color: ${escapeHtml(ann.textColor)};
      padding: 12px 48px 12px 16px;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      font-size: 14px;
      line-height: 1.5;
      z-index: 999999;
      display: flex;
      align-items: center;
      gap: 12px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.15);
    `;

    // Message text — use textContent for XSS safety
    const msgSpan = document.createElement("span");
    msgSpan.style.flex = "1";
    msgSpan.textContent = ann.message; // ✅ XSS-safe: textContent

    el.appendChild(msgSpan);

    // CTA button
    if (ann.ctaLabel && ann.ctaUrl) {
      const btn = document.createElement("a");
      btn.textContent = ann.ctaLabel; // ✅ XSS-safe: textContent
      btn.href = sanitizeUrl(ann.ctaUrl); // ✅ URL sanitized
      btn.target = "_blank";
      btn.rel = "noopener noreferrer";
      btn.style.cssText = `
        background: rgba(0,0,0,0.15);
        color: inherit;
        border: 1px solid currentColor;
        border-radius: 4px;
        padding: 4px 12px;
        text-decoration: none;
        font-size: 13px;
        white-space: nowrap;
        cursor: pointer;
      `;
      btn.addEventListener("click", () => trackClick(ann));
      el.appendChild(btn);
    }

    // Dismiss button
    if (ann.dismissible) {
      const close = document.createElement("button");
      close.setAttribute("aria-label", "Dismiss announcement");
      close.textContent = "×";
      close.style.cssText = `
        position: absolute;
        ${ann.type === "bar_bottom" ? "bottom" : "top"}: 50%;
        transform: translateY(-50%);
        right: 12px;
        background: none;
        border: none;
        color: inherit;
        font-size: 20px;
        cursor: pointer;
        line-height: 1;
        padding: 0 4px;
        opacity: 0.7;
      `;
      close.addEventListener("click", () => {
        el.remove();
        markDismissed(ann.id);
      });
      el.appendChild(close);
    }

    document.body.appendChild(el);
    trackImpression(ann);
  }

  // ─── Toast renderer ────────────────────────────────────────────────────────
  function renderToast(ann: Announcement): void {
    const el = document.createElement("div");
    el.id = `ak-toast-${ann.id}`;
    el.setAttribute("role", "status");
    el.style.cssText = `
      position: fixed;
      bottom: 24px;
      right: 24px;
      max-width: 360px;
      background: ${escapeHtml(ann.backgroundColor)};
      color: ${escapeHtml(ann.textColor)};
      padding: 16px;
      border-radius: 8px;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      font-size: 14px;
      line-height: 1.5;
      z-index: 999999;
      box-shadow: 0 4px 16px rgba(0,0,0,0.2);
    `;

    const title = document.createElement("div");
    title.style.fontWeight = "600";
    title.textContent = ann.title; // ✅ XSS-safe

    const msg = document.createElement("div");
    msg.style.marginTop = "4px";
    msg.textContent = ann.message; // ✅ XSS-safe

    el.appendChild(title);
    el.appendChild(msg);

    if (ann.ctaLabel && ann.ctaUrl) {
      const btn = document.createElement("a");
      btn.textContent = ann.ctaLabel; // ✅ XSS-safe
      btn.href = sanitizeUrl(ann.ctaUrl);
      btn.target = "_blank";
      btn.rel = "noopener noreferrer";
      btn.style.cssText = `
        display: inline-block;
        margin-top: 8px;
        background: rgba(0,0,0,0.15);
        color: inherit;
        border: 1px solid currentColor;
        border-radius: 4px;
        padding: 4px 12px;
        text-decoration: none;
        font-size: 13px;
      `;
      btn.addEventListener("click", () => trackClick(ann));
      el.appendChild(btn);
    }

    if (ann.dismissible) {
      const close = document.createElement("button");
      close.setAttribute("aria-label", "Dismiss");
      close.textContent = "×";
      close.style.cssText = `
        position: absolute;
        top: 8px;
        right: 8px;
        background: none;
        border: none;
        color: inherit;
        font-size: 18px;
        cursor: pointer;
        opacity: 0.7;
      `;
      close.addEventListener("click", () => {
        el.remove();
        markDismissed(ann.id);
      });
      el.appendChild(close);
    }

    document.body.appendChild(el);
    trackImpression(ann);
  }

  // ─── Main ─────────────────────────────────────────────────────────────────
  function init(): void {
    fetch(`${apiBase}/api/widget/${encodeURIComponent(workspaceKey)}`)
      .then((res) => res.json() as Promise<{ announcements: Announcement[] }>)
      .then(({ announcements }) => {
        if (!Array.isArray(announcements)) return;

        for (const ann of announcements) {
          // Skip dismissed
          if (isDismissed(ann.id)) continue;

          // Skip if URL pattern doesn't match
          if (!matchesCurrentUrl(ann.targetUrlPattern)) continue;

          if (ann.type === "bar_top" || ann.type === "bar_bottom") {
            renderBar(ann);
          } else if (ann.type === "toast") {
            renderToast(ann);
          }
          // modal type: not yet implemented
        }
      })
      .catch(() => {
        // Fail silently — never break the host page
      });
  }

  // Wait for DOM to be ready
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
