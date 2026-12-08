// Records what a teacher does on the site (page visits, opened lessons, previews, downloads) so the admin
// can see which days subscribers come and what they use. Only the admin can read these records.
(() => {
  const page = (location.pathname.split('/').pop() || 'index.html').replace('.html', '');
  const q = new URLSearchParams(location.search);
  const SUBJ = { math: 'математика', algebra: 'алгебра', geometry: 'геометрия', algebra_emn: 'алгебра ЖМБ', geometry_emn: 'геометрия ЖМБ', informatics: 'информатика' };
  const cls = q.get('grade') ? `${q.get('grade')}-сынып ${SUBJ[q.get('subject')] || q.get('subject') || ''}`.trim() : '';
  let user = null; const queue = []; const recent = new Map();
  const clean = s => String(s || '').replace(/\s+/g, ' ').trim().slice(0, 290);
  function log(event, detail = '') {
    const k = event + '|' + detail, now = Date.now();
    if (now - (recent.get(k) || 0) < 15000) return; // the same click twice in a row counts once
    recent.set(k, now);
    const row = { event, page, detail: clean(detail) };
    if (!user) { queue.push(row); return; }
    sb.from('activity_log').insert(row).then(() => {}, () => {});
  }
  window.GoTABLog = log;
  function lessonOf(el) {
    const unit = el.closest('[data-lesson-num]');
    if (!unit) return cls;
    const title = unit.querySelector('.ppt-title')?.textContent || '';
    return `${cls} · ${unit.dataset.lessonNum}-сабақ${title ? ': ' + title : ''}`;
  }
  const RULES = [
    ['[data-dl-all]', 'download_all', lessonOf], ['[data-dl-ppt]', 'download_ppt', lessonOf], ['[data-dl-qmj]', 'download_qmj', lessonOf], ['[data-dl-vid]', 'download_video', lessonOf],
    ['[data-qmj-preview]', 'preview_qmj', lessonOf], ['[data-watch]', 'watch', lessonOf], ['[data-preview]', 'preview', lessonOf],
    ['.topic-card', 'lesson', el => `${cls} · ${el.dataset.open || ''}-сабақ: ${el.querySelector('h3, .topic-title, b')?.textContent || el.textContent.slice(0, 80)}`],
    ['.btn-dl-set', 'download_visual_set', el => el.closest('.sticker-card')?.querySelector('h2')?.textContent],
    ['.sticker-item', 'download_visual', el => el.querySelector('img')?.alt],
    ['a[href^="lab-"]', 'lab', el => el.closest('div')?.querySelector('h3')?.textContent || el.getAttribute('href')],
    ['.game-card, [data-game], a[href*="game-"]', 'game', el => el.querySelector('h3, h2, b')?.textContent || el.getAttribute('href')],
    ['.lr-btn', 'request_form', () => cls],
  ];
  document.addEventListener('click', e => {
    for (const [sel, event, detail] of RULES) {
      const el = e.target.closest(sel);
      if (el) { log(event, detail(el) || ''); return; }
    }
  }, true);
  (async () => {
    for (let i = 0; i < 60 && !(typeof sb !== 'undefined' ? sb : window.sb)?.auth; i++) await new Promise(r => setTimeout(r, 150));
    if (!(typeof sb !== 'undefined' ? sb : window.sb)?.auth) return;
    const { data: { session } = {} } = await sb.auth.getSession();
    if (!session?.user || session.user.email === (typeof ADMIN_EMAIL !== 'undefined' ? ADMIN_EMAIL : window.ADMIN_EMAIL)) { queue.length = 0; return; }
    user = session.user;
    queue.unshift({ event: 'visit', page, detail: clean(cls) });
    const rows = queue.splice(0);
    if (rows.length) sb.from('activity_log').insert(rows).then(() => {}, () => {});
  })();
})();
