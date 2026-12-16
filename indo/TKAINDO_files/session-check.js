/* One device at a time (2026-10-21; docs/claude/members.md).
   The answers and printing on the public notes / TKA pages are unlocked by
   the readable ame_paid hint, which the Worker cannot take back from a
   device whose session was replaced by a sign-in elsewhere. So while the
   hints say "signed in", ask GET /api/session (at most every 2 minutes per
   tab): if this browser's session is over, the Worker clears the cookies and
   the page reloads locked. Loaded by js/main.js, resources/notes.js, the
   TKA and SAT pages; it grants nothing. It also loads the members'
   progress tracker on /resources/ pages (every signed-in member since
   2026-11-01; only paid members see it back on /my-progress). */
(function () {
  'use strict';
  // Anonymous content statistics (js/content-stats.js, 2026-11-08) for every
  // visitor of a /resources/ page, signed in or not. It loads itself once.
  if (/^\/resources\//.test(location.pathname) && !window.__ameStats) {
    var cs = document.createElement('script');
    cs.src = '/js/content-stats.js';
    document.head.appendChild(cs);
  }
  if (!/(?:^|;\s*)ame_member=1(?:;|$)/.test(document.cookie)) return;
  // "<name> · Sign out" in the header of pages without main.js (notes,
  // members papers, TKA, SAT): js/nav-user.js draws it from the cookies.
  if (!window.ameNavUser) {
    var nu = document.createElement('script');
    nu.src = '/js/nav-user.js';
    document.head.appendChild(nu);
  }
  // Members' learning progress (js/progress-track.js) on resource pages.
  if (/^\/resources\//.test(location.pathname)) {
    var pt = document.createElement('script');
    pt.src = '/js/progress-track.js';
    document.head.appendChild(pt);
  }
  var KEY = 'ame_session_checked', now = Date.now();
  try {
    if (now - (Number(sessionStorage.getItem(KEY)) || 0) < 120000) return;
    sessionStorage.setItem(KEY, String(now));
  } catch (e) { /* storage blocked: check every page view */ }
  fetch('/api/session', { credentials: 'same-origin', cache: 'no-store' })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (d) {
      if (d && d.ended && !/(?:^|;\s*)ame_member=1(?:;|$)/.test(document.cookie)) location.reload();
    })
    .catch(function () { /* offline or no Worker (local preview): keep the page as it is */ });
})();
