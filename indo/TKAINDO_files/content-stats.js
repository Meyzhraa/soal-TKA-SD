/* Anonymous content statistics (2026-11-08; docs/claude/content-insights.md).
   Loaded on every /resources/ page by resources/notes.js and js/session-check.js
   (between them they cover notes, TKA, UTBK, OSN, SAT, IELTS and members pages).
   Sends to POST /api/stats, which writes them to Workers Analytics Engine; a
   weekly Worker cron sums them into insights/{week} for the content-improvement
   loop. Each event carries ONLY: the page path, an event type, a short detail
   (question id / CTA kind), a number, and the kind of referrer. No user id, no
   cookie value, no device code; the Worker adds the country Cloudflare already
   knows. Do Not Track / Global Privacy Control / automated browsers: nothing sent.

   Events:  view  — page opened (detail = referrer kind, also sent as r)
            time  — active reading seconds since the last report (v)
            end   — reader reached 90% of the page (once per load)
            open  — a practice question (.pw-q / .ws-ms) clicked; d = its number
            lock  — that question was locked (a non-member hit the answer
                    gate, 2026-11-10); d = its number
            cta   — a membership / tutoring / contact link clicked; d = kind
                    (membership, tutoring, schedule, whatsapp, telegram, next)
            q     — a test question's result after the FIRST check of this page
                    in this browser; d = question id, v = 1 right, 0 wrong (0.5 IELTS half)
            done  — that same first check, once: v = score 0–1 (the Worker
                    files it as under50 / 50to74 / 75plus)
   Gate hits (a members-only page refusing a visitor) are counted by the
   Worker itself, not here.
   Privacy text: privacy.html section 7. */
(function () {
  'use strict';
  if (window.__ameStats) return;
  window.__ameStats = true;
  var path = location.pathname;
  if (!/^\/resources\//.test(path)) return;
  if (navigator.webdriver) return;
  if (navigator.globalPrivacyControl || navigator.doNotTrack === '1' || window.doNotTrack === '1') return;

  var ENDPOINT = '/api/stats';
  var IDLE_MS = 180000, TICK_MS = 5000, CHUNK = 100;

  function refKind() {
    var r = document.referrer;
    if (!r) return 'direct';
    var h;
    try { h = new URL(r).hostname; } catch (e) { return 'other'; }
    if (h === location.hostname || h.replace(/^www\./, '') === location.hostname.replace(/^www\./, '')) return 'internal';
    if (/(^|\.)(google|bing|yahoo|duckduckgo|yandex|baidu|ecosia|naver|search\.brave)\./.test(h)) return 'search';
    if (/(^|\.)(facebook|instagram|t|twitter|x|linkedin|tiktok|whatsapp|telegram|youtube|reddit|pinterest|line)\./.test(h) || /^(t\.co|lnkd\.in|wa\.me)$/.test(h)) return 'social';
    if (/chatgpt|openai|perplexity|claude|gemini|copilot/.test(h)) return 'ai';
    return 'other';
  }
  var REF = refKind();

  function send(events) {
    for (var i = 0; i < events.length; i += CHUNK) {
      var data = JSON.stringify({ p: path, r: REF, e: events.slice(i, i + CHUNK) });
      var sent = false;
      try { sent = navigator.sendBeacon && navigator.sendBeacon(ENDPOINT, new Blob([data], { type: 'text/plain' })); } catch (e) { sent = false; }
      if (!sent) {
        try {
          fetch(ENDPOINT, { method: 'POST', keepalive: true, credentials: 'omit', headers: { 'Content-Type': 'text/plain' }, body: data })
            .catch(function () { /* offline or local preview: drop it */ });
        } catch (e) { /* ignore */ }
      }
    }
  }

  send([{ t: 'view' }]);

  /* Active reading time: tab visible and some input in the last 3 minutes. */
  var secs = 0, end = false, endSent = false, lastInput = Date.now(), pending = [];
  function input() { lastInput = Date.now(); }
  ['scroll', 'keydown', 'pointerdown', 'touchstart', 'wheel', 'change'].forEach(function (t) {
    window.addEventListener(t, input, { passive: true, capture: true });
  });
  window.addEventListener('scroll', function () {
    var doc = document.documentElement;
    if (window.scrollY + window.innerHeight >= doc.scrollHeight * 0.9) end = true;
  }, { passive: true });
  setInterval(function () {
    if (document.visibilityState === 'visible' && Date.now() - lastInput <= IDLE_MS) secs += TICK_MS / 1000;
  }, TICK_MS);

  function flush() {
    var ev = pending;
    pending = [];
    var n = Math.min(3600, Math.round(secs));
    if (n >= 5) { ev.push({ t: 'time', v: n }); secs -= n; }
    if (end && !endSent) { ev.push({ t: 'end' }); endSent = true; }
    if (ev.length) send(ev);
  }
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') flush();
  });
  window.addEventListener('pagehide', flush);

  /* Clicks: practice-question opens and membership / tutoring buttons. */
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var s = t.closest('details.pw-q > summary, details.ws-ms > summary');
    if (s) {
      var all = document.querySelectorAll('details.pw-q, details.ws-ms');
      var n = Array.prototype.indexOf.call(all, s.parentNode) + 1;
      if (n > 0) pending.push({ t: 'open', d: String(n) });
      if (n > 0 && s.parentNode.classList.contains('pw-locked')) pending.push({ t: 'lock', d: String(n) });
    }
    var a = t.closest('a[href]');
    var kind = a && ctaKind(a);
    if (kind) {
      pending.push({ t: 'cta', d: kind });
      flush();
    }
    // A test may have just been checked (TKA/UTBK/OSN mark .q-ok/.q-bad,
    // IELTS marks [data-n].it-ok/.it-half/.it-no). Look once it has rendered.
    setTimeout(scanResults, 800);
  }, true);

  /* Which links count as a CTA: the callouts and lock notes (any link in
     them), and anywhere on the page (top bar and topic rail excepted) a link
     to membership, tutoring, the schedule, WhatsApp or Telegram. */
  var BOXES = '.pw-cta, .tka-cta, .pw-lock-cta, .pw-lock-note, .pw-lock-banner, .tka-ans-gate, .tka-print-gate';
  function ctaKind(a) {
    if (a.closest('.navbar, .pw-head, .pw-rail, .nav-user, .nav-user-strip')) return '';
    var h = a.href || '';
    var u;
    try { u = new URL(h, location.href); } catch (e) { return ''; }
    var own = u.hostname === location.hostname;
    var k = a.getAttribute('data-cta') ||
      (/(^|\.)wa\.me$|whatsapp\.com$/.test(u.hostname) ? 'whatsapp' :
       /^t\.me$|telegram\.(me|org)$/.test(u.hostname) ? 'telegram' :
       own && /^\/tutors(\.html)?$/.test(u.pathname) ? 'tutoring' :
       own && /^\/schedule(\.html)?$/.test(u.pathname) ? 'schedule' :
       own && /^\/membership(\.html)?$/.test(u.pathname) ? 'membership' :
       own && /^\/account(\.html)?$/.test(u.pathname) && !/signout|logout/.test(u.search) ? 'membership' : '');
    if (!k && a.closest(BOXES)) k = 'next';
    return /^[A-Za-z0-9_-]{1,40}$/.test(k) ? k : '';
  }

  var KEY = 'ame_qstat:' + path;
  function already() { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return true; } }
  function scanResults() {
    if (already()) return;
    var ev = [];
    var qs = document.querySelectorAll('.q-ok[id], .q-bad[id]');
    for (var i = 0; i < qs.length; i++) {
      ev.push({ t: 'q', d: qs[i].id.slice(0, 40), v: qs[i].classList.contains('q-ok') ? 1 : 0 });
    }
    var its = document.querySelectorAll('[data-n].it-ok, [data-n].it-half, [data-n].it-no');
    for (var j = 0; j < its.length; j++) {
      var c = its[j].classList;
      ev.push({ t: 'q', d: ('n' + its[j].getAttribute('data-n')).slice(0, 40), v: c.contains('it-ok') ? 1 : (c.contains('it-half') ? 0.5 : 0) });
    }
    if (!ev.length) return;
    try { localStorage.setItem(KEY, '1'); } catch (e) { return; }
    var got = 0;
    for (var k = 0; k < ev.length; k++) got += ev[k].v;
    ev.push({ t: 'done', v: Math.round(got / ev.length * 1000) / 1000 });
    send(ev);
  }
  // A timed test that runs out checks itself without a click.
  var hasil = document.getElementById('hasil');
  if (hasil) {
    new MutationObserver(function () { if (hasil.classList.contains('on')) setTimeout(scanResults, 300); })
      .observe(hasil, { attributes: true, attributeFilter: ['class'] });
  }
})();
