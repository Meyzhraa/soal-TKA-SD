/* TKA Paket 1 results: "raise your score" card (2026-11-08).
   Loaded by the FREE Paket 1 pages only (inserted by tools/tka-cta.py — re-run
   it after regenerating a paket). When the page's check() fills #hasil and
   adds .on, this appends one card right under the per-element breakdown,
   above the leaderboard:
     - primary: membership (/account?next=<Paket 2>) for anyone without the
       ame_paid hint; a paid member gets a straight link to Paket 2 instead;
     - secondary: WhatsApp with the subject and score pre-filled (tutoring).
   The script tag carries data-subject (shown in the WhatsApp text) and
   data-more ("2,3", "2" or "" = which further paket exist), so the card never
   names a paket the subject does not have. No prices (CLAUDE.md). Text is set
   with textContent only. */
(function () {
  var me = document.currentScript;
  if (!me) return;
  var subject = me.getAttribute('data-subject') || 'TKA';
  var more = (me.getAttribute('data-more') || '').split(',').filter(Boolean);
  var WA = '6287881235915';
  var en = document.documentElement.lang === 'en';
  var paid = /(?:^|;\s*)ame_paid=1(?:;|$)/.test(document.cookie);
  var hasAccount = /(?:^|;\s*)ame_member=1(?:;|$)/.test(document.cookie);
  var dir = location.pathname.replace(/\/[^\/]*$/, '/');      // /resources/tka/<subject>/
  var nextPaket = more.length ? dir + 'paket-' + more[0] : null;

  var pakets = more.map(function (n) { return (en ? 'Set ' : 'Paket ') + n; })
    .join(en ? ' and ' : ' dan ');
  var T = en ? {
    title: 'Want a higher TKA score?',
    body: paid
      ? (nextPaket ? 'Carry on with ' + pakets + ', or book a private 1-on-1 session with one of our tutors.'
                   : 'Book a private 1-on-1 session with one of our tutors to work on the questions you missed.')
      : (nextPaket ? 'Members unlock ' + pakets + ' and the full step-by-step explanation of every question. Or book a private 1-on-1 session with one of our tutors.'
                   : 'Members unlock the full step-by-step explanation of every question. Or book a private 1-on-1 session with one of our tutors.'),
    primary: paid ? 'Start ' + (more.length ? 'Set ' + more[0] : '') + ' →'
                  : (hasAccount ? 'Activate your membership →' : 'Become a member →'),
    wa: 'Ask about private lessons on WhatsApp',
    msg: function (s) {
      return 'Hello AccelerateMyEdu, I have just finished the TKA ' + subject + ' practice test (Set 1)' +
        (s ? ' with a score of ' + s : '') + ' and would like to ask about private lessons.';
    }
  } : {
    title: 'Ingin naikkan skor TKA kamu?',
    body: paid
      ? (nextPaket ? 'Lanjutkan ke ' + pakets + ', atau jadwalkan les privat 1-on-1 bersama tutor kami.'
                   : 'Jadwalkan les privat 1-on-1 bersama tutor kami untuk membahas soal yang masih salah.')
      : (nextPaket ? 'Anggota bisa membuka ' + pakets + ' serta pembahasan lengkap langkah demi langkah untuk setiap soal. Atau jadwalkan les privat 1-on-1 bersama tutor kami.'
                   : 'Anggota bisa membuka pembahasan lengkap langkah demi langkah untuk setiap soal. Atau jadwalkan les privat 1-on-1 bersama tutor kami.'),
    primary: paid ? 'Kerjakan ' + (more.length ? 'Paket ' + more[0] : '') + ' →'
                  : (hasAccount ? 'Aktifkan keanggotaan →' : 'Jadi anggota →'),
    wa: 'Tanya les privat via WhatsApp',
    msg: function (s) {
      return 'Halo AccelerateMyEdu, saya baru selesai Tryout TKA ' + subject + ' Paket 1' +
        (s ? ' dengan skor ' + s : '') + ' dan ingin tanya les privat / paket pembahasan.';
    }
  };

  var css = document.createElement('style');
  css.textContent =
    '.tka-cta{background:var(--gold-soft,#FFF3DC);border:var(--bw,2.5px) solid var(--ink,#131C31);' +
    'border-radius:var(--radius,10px);box-shadow:var(--shadow-sm,4px 4px 0 #131C31);padding:18px 20px;margin:18px 0}' +
    '.tka-cta h3{margin:0 0 6px;font-size:1.15rem}' +
    '.tka-cta p{margin:0 0 14px;line-height:1.55}' +
    '.tka-cta-btns{display:flex;flex-wrap:wrap;gap:10px}' +
    '.tka-cta-btns a{display:inline-block;font-weight:700;text-decoration:none;color:var(--ink,#131C31);' +
    'border:2px solid var(--ink,#131C31);border-radius:999px;padding:8px 16px;box-shadow:3px 3px 0 var(--ink,#131C31)}' +
    '.tka-cta-btns a:hover{transform:translate(-2px,-2px);box-shadow:5px 5px 0 var(--ink,#131C31)}' +
    '.tka-cta-btns .p{background:var(--gold,#F5A623)}.tka-cta-btns .s{background:var(--surface,#fff)}' +
    '@media print{.tka-cta{display:none}}';
  document.head.appendChild(css);

  function track(kind) {
    try { gtag('event', 'tka_cta_click', { cta: kind, page: location.pathname }); } catch (e) {}
  }

  function card() {
    var big = document.querySelector('#hasil .score .big');
    var score = big ? big.textContent.replace(/\s+/g, '') : '';
    var d = document.createElement('div');
    d.className = 'tka-cta';
    var h = document.createElement('h3'); h.textContent = '🚀 ' + T.title;
    var p = document.createElement('p'); p.textContent = T.body;
    var btns = document.createElement('div'); btns.className = 'tka-cta-btns';
    if (!paid || nextPaket) {
      var a = document.createElement('a');
      a.className = 'p';
      a.href = paid ? nextPaket
        : (/(?:^|;\s*)ame_member=1(?:;|$)/.test(document.cookie) ? '/account' : '/membership') + '?next=' + encodeURIComponent(nextPaket || location.pathname.replace(/\.html$/, ''));
      a.textContent = T.primary;
      a.addEventListener('click', function () { track(paid ? 'next_paket' : 'membership'); });
      btns.appendChild(a);
    }
    var w = document.createElement('a');
    w.className = 's';
    w.href = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(T.msg(score));
    w.target = '_blank'; w.rel = 'noopener';
    w.textContent = '💬 ' + T.wa;
    w.addEventListener('click', function () { track('whatsapp'); });
    btns.appendChild(w);
    d.appendChild(h); d.appendChild(p); d.appendChild(btns);
    return d;
  }

  function place() {
    var h = document.getElementById('hasil');
    if (!h || !h.classList.contains('on') || h.querySelector('.tka-cta')) return;
    var lb = h.querySelector('.lb');
    if (lb && lb.parentNode === h) h.insertBefore(card(), lb);
    else h.appendChild(card());
  }

  function init() {
    var h = document.getElementById('hasil');
    if (!h) return;
    new MutationObserver(place).observe(h, { attributes: true, attributeFilter: ['class'], childList: true });
    place();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
