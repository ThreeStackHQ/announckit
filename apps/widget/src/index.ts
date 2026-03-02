// AnnouncKit Widget — Vanilla JS, <5KB gzipped
// XSS-safe (textContent only), no external deps

interface AnnouncementData {
  id: string;
  title: string;
  body: string;
  ctaText?: string | null;
  ctaUrl?: string | null;
  type: 'top_bar' | 'bottom_bar' | 'toast' | 'modal';
  bgColor: string;
  textColor: string;
}

interface ApiResponse {
  announcements: AnnouncementData[];
  workspace?: { id: string; tier: string };
}

const DISMISSED_KEY = 'ak_dismissed';
const SESSION_KEY = 'ak_session';

function getSessionId(): string {
  let id = sessionStorage.getItem(SESSION_KEY);
  if (!id) {
    id = Math.random().toString(36).substr(2) + Math.random().toString(36).substr(2);
    sessionStorage.setItem(SESSION_KEY, id);
  }
  return id;
}

function getDismissed(): Set<string> {
  try {
    const raw = localStorage.getItem(DISMISSED_KEY);
    return raw ? new Set<string>(JSON.parse(raw) as string[]) : new Set<string>();
  } catch {
    return new Set<string>();
  }
}

function addDismissed(id: string): void {
  const dismissed = getDismissed();
  dismissed.add(id);
  try {
    localStorage.setItem(DISMISSED_KEY, JSON.stringify(Array.from(dismissed)));
  } catch {
    // ignore
  }
}

function injectStyles(): void {
  if (document.getElementById('ak-styles')) return;
  const style = document.createElement('style');
  style.id = 'ak-styles';
  style.textContent = `
.ak-bar{position:fixed;left:0;right:0;z-index:9999;display:flex;align-items:center;justify-content:center;padding:10px 16px;box-sizing:border-box;font-family:system-ui,sans-serif;font-size:14px;line-height:1.4}
.ak-bar.ak-top{top:0}
.ak-bar.ak-bottom{bottom:0}
.ak-content{display:flex;align-items:center;gap:12px;flex-wrap:wrap;justify-content:center;max-width:900px;width:100%}
.ak-title{font-weight:600}
.ak-body{opacity:.9}
.ak-cta{padding:5px 14px;border-radius:4px;font-size:13px;font-weight:600;cursor:pointer;border:2px solid currentColor;background:transparent;text-decoration:none;display:inline-block;white-space:nowrap}
.ak-close{margin-left:auto;background:none;border:none;cursor:pointer;opacity:.7;font-size:18px;line-height:1;padding:0 4px;flex-shrink:0}
.ak-close:hover{opacity:1}
.ak-toast{position:fixed;bottom:20px;right:20px;z-index:9999;width:320px;border-radius:8px;padding:14px 16px;box-shadow:0 4px 20px rgba(0,0,0,.25);box-sizing:border-box;font-family:system-ui,sans-serif;font-size:14px;line-height:1.4}
.ak-toast .ak-content{display:flex;flex-direction:column;gap:8px}
.ak-toast .ak-header{display:flex;justify-content:space-between;align-items:flex-start}
.ak-modal-backdrop{position:fixed;inset:0;z-index:9998;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box}
.ak-modal{border-radius:10px;padding:24px;max-width:480px;width:100%;box-shadow:0 8px 40px rgba(0,0,0,.3);font-family:system-ui,sans-serif;font-size:14px;line-height:1.5;position:relative}
.ak-modal .ak-title{font-size:18px;font-weight:700;margin-bottom:10px}
.ak-modal .ak-body{margin-bottom:16px;opacity:.85}
.ak-modal .ak-actions{display:flex;gap:10px;align-items:center}
.ak-modal .ak-close{position:absolute;top:12px;right:12px;background:none;border:none;cursor:pointer;opacity:.6;font-size:20px;line-height:1;padding:0}
.ak-modal .ak-close:hover{opacity:1}
`;
  document.head.appendChild(style);
}

function track(
  apiBase: string,
  announcementId: string,
  eventType: 'impression' | 'click' | 'dismiss',
  sessionId: string,
  pageUrl: string
): void {
  fetch(`${apiBase}/api/widget/track`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ announcementId, eventType, sessionId, pageUrl }),
    keepalive: true,
  }).catch(() => {
    // fire and forget
  });
}

function renderBar(
  a: AnnouncementData,
  position: 'top' | 'bottom',
  sessionId: string,
  pageUrl: string,
  apiBase: string
): void {
  const el = document.createElement('div');
  el.className = `ak-bar ak-${position}`;
  el.style.backgroundColor = a.bgColor;
  el.style.color = a.textColor;
  el.setAttribute('data-ak-id', a.id);

  const content = document.createElement('div');
  content.className = 'ak-content';

  const title = document.createElement('span');
  title.className = 'ak-title';
  title.textContent = a.title;
  content.appendChild(title);

  if (a.body) {
    const body = document.createElement('span');
    body.className = 'ak-body';
    body.textContent = a.body;
    content.appendChild(body);
  }

  if (a.ctaText && a.ctaUrl) {
    const cta = document.createElement('a');
    cta.className = 'ak-cta';
    cta.href = a.ctaUrl;
    cta.target = '_blank';
    cta.rel = 'noopener noreferrer';
    cta.textContent = a.ctaText;
    cta.style.color = a.textColor;
    cta.addEventListener('click', () => {
      track(apiBase, a.id, 'click', sessionId, pageUrl);
    });
    content.appendChild(cta);
  }

  const close = document.createElement('button');
  close.className = 'ak-close';
  close.textContent = '×';
  close.style.color = a.textColor;
  close.setAttribute('aria-label', 'Dismiss');
  close.addEventListener('click', () => {
    el.remove();
    addDismissed(a.id);
    track(apiBase, a.id, 'dismiss', sessionId, pageUrl);
  });
  content.appendChild(close);

  el.appendChild(content);
  document.body.appendChild(el);

  track(apiBase, a.id, 'impression', sessionId, pageUrl);
}

function renderToast(
  a: AnnouncementData,
  sessionId: string,
  pageUrl: string,
  apiBase: string
): void {
  const el = document.createElement('div');
  el.className = 'ak-toast';
  el.style.backgroundColor = a.bgColor;
  el.style.color = a.textColor;
  el.setAttribute('data-ak-id', a.id);

  const content = document.createElement('div');
  content.className = 'ak-content';

  const header = document.createElement('div');
  header.className = 'ak-header';

  const title = document.createElement('strong');
  title.className = 'ak-title';
  title.textContent = a.title;
  header.appendChild(title);

  const close = document.createElement('button');
  close.className = 'ak-close';
  close.textContent = '×';
  close.style.color = a.textColor;
  close.setAttribute('aria-label', 'Dismiss');
  close.addEventListener('click', () => {
    el.remove();
    addDismissed(a.id);
    track(apiBase, a.id, 'dismiss', sessionId, pageUrl);
  });
  header.appendChild(close);
  content.appendChild(header);

  if (a.body) {
    const body = document.createElement('p');
    body.className = 'ak-body';
    body.style.margin = '0';
    body.textContent = a.body;
    content.appendChild(body);
  }

  if (a.ctaText && a.ctaUrl) {
    const cta = document.createElement('a');
    cta.className = 'ak-cta';
    cta.href = a.ctaUrl;
    cta.target = '_blank';
    cta.rel = 'noopener noreferrer';
    cta.textContent = a.ctaText;
    cta.style.color = a.textColor;
    cta.addEventListener('click', () => {
      track(apiBase, a.id, 'click', sessionId, pageUrl);
    });
    content.appendChild(cta);
  }

  el.appendChild(content);
  document.body.appendChild(el);

  track(apiBase, a.id, 'impression', sessionId, pageUrl);
}

function renderModal(
  a: AnnouncementData,
  sessionId: string,
  pageUrl: string,
  apiBase: string
): void {
  const backdrop = document.createElement('div');
  backdrop.className = 'ak-modal-backdrop';
  backdrop.setAttribute('data-ak-id', a.id);

  const modal = document.createElement('div');
  modal.className = 'ak-modal';
  modal.style.backgroundColor = a.bgColor;
  modal.style.color = a.textColor;

  const close = document.createElement('button');
  close.className = 'ak-close';
  close.textContent = '×';
  close.style.color = a.textColor;
  close.setAttribute('aria-label', 'Dismiss');
  close.addEventListener('click', () => {
    backdrop.remove();
    addDismissed(a.id);
    track(apiBase, a.id, 'dismiss', sessionId, pageUrl);
  });
  modal.appendChild(close);

  const title = document.createElement('div');
  title.className = 'ak-title';
  title.textContent = a.title;
  modal.appendChild(title);

  if (a.body) {
    const body = document.createElement('div');
    body.className = 'ak-body';
    body.textContent = a.body;
    modal.appendChild(body);
  }

  if (a.ctaText && a.ctaUrl) {
    const actions = document.createElement('div');
    actions.className = 'ak-actions';
    const cta = document.createElement('a');
    cta.className = 'ak-cta';
    cta.href = a.ctaUrl;
    cta.target = '_blank';
    cta.rel = 'noopener noreferrer';
    cta.textContent = a.ctaText;
    cta.style.color = a.textColor;
    cta.addEventListener('click', () => {
      track(apiBase, a.id, 'click', sessionId, pageUrl);
    });
    actions.appendChild(cta);
    modal.appendChild(actions);
  }

  // Click backdrop to dismiss
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) {
      backdrop.remove();
      addDismissed(a.id);
      track(apiBase, a.id, 'dismiss', sessionId, pageUrl);
    }
  });

  backdrop.appendChild(modal);
  document.body.appendChild(backdrop);

  track(apiBase, a.id, 'impression', sessionId, pageUrl);
}

function init(): void {
  const scripts = document.querySelectorAll<HTMLScriptElement>('script[data-workspace-key]');
  const script = scripts[scripts.length - 1] ?? document.currentScript as HTMLScriptElement | null;

  const workspaceKey = script?.getAttribute('data-workspace-key');
  if (!workspaceKey) {
    console.warn('[AnnouncKit] Missing data-workspace-key attribute');
    return;
  }

  // Derive API base from script src or use default
  let apiBase = '';
  const src = script?.getAttribute('src') ?? '';
  if (src) {
    try {
      const url = new URL(src, window.location.href);
      apiBase = url.origin;
    } catch {
      apiBase = '';
    }
  }

  const sessionId = getSessionId();
  const pageUrl = window.location.href;
  const dismissed = getDismissed();

  injectStyles();

  fetch(`${apiBase}/api/widget/announcements?key=${encodeURIComponent(workspaceKey)}`)
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json() as Promise<ApiResponse>;
    })
    .then(({ announcements: items }) => {
      for (const a of items) {
        if (dismissed.has(a.id)) continue;

        if (a.type === 'top_bar') {
          renderBar(a, 'top', sessionId, pageUrl, apiBase);
        } else if (a.type === 'bottom_bar') {
          renderBar(a, 'bottom', sessionId, pageUrl, apiBase);
        } else if (a.type === 'toast') {
          renderToast(a, sessionId, pageUrl, apiBase);
        } else if (a.type === 'modal') {
          renderModal(a, sessionId, pageUrl, apiBase);
        }
      }
    })
    .catch((err) => {
      console.warn('[AnnouncKit] Failed to load announcements:', err);
    });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
