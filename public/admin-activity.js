// Admin: subscribed teachers — which days they come, what they do, their avatar and cabinet (read-only).
(() => {
  const SUBJ = { math: 'Математика', algebra: 'Алгебра', geometry: 'Геометрия', algebra_emn: 'Алгебра (ЖМБ)', geometry_emn: 'Геометрия (ЖМБ)', math_emn: 'Математика (ЖМБ)', informatics: 'Информатика' };
  const MONTHS = ['қаң', 'ақп', 'нау', 'сәу', 'мам', 'мау', 'шіл', 'там', 'қыр', 'қаз', 'қар', 'жел'];
  const EVENTS = { visit: '👀 Бет ашты', lesson: '📖 Сабақ ашты', preview: '🖼 Слайдтарды қарады', preview_qmj: '📄 ҚМЖ қарады', watch: '▶ Анимация көрді',
    download_ppt: '⬇ PPT жүктеді', download_qmj: '⬇ ҚМЖ жүктеді', download_video: '⬇ Видео жүктеді', download_all: '⬇ Сабақты түгел жүктеді',
    download_visual: '🖼 Көрнекілік жүктеді', download_visual_set: '🖼 Көрнекілік жиынтығын жүктеді', lab: '🧪 Зертхана ашты', game: '🎮 Ойын ашты', request_form: '📝 Сабақ сұрау терезесін ашты' };
  const PAGES = { dashboard: 'Басты бет', content: 'Сабақтар', visuals: 'Көрнекіліктер', games: 'Ойындар', labs: 'Зертхана', animations: 'Анимациялар', 'quiz-maker': 'Викторина жасау', 'quiz-play': 'Викторина' };
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const d = v => { if (!v) return '—'; const x = new Date(v); return `${x.getDate()} ${MONTHS[x.getMonth()]}`; };
  const dt = v => { const x = new Date(v); return `${d(v)}, ${String(x.getHours()).padStart(2, '0')}:${String(x.getMinutes()).padStart(2, '0')}`; };
  const ago = v => { if (!v) return 'кірмеген'; const n = Math.floor((Date.now() - new Date(v)) / 864e5); return n <= 0 ? 'бүгін' : n === 1 ? 'кеше' : `${n} күн бұрын`; };
  const almatyDay = v => new Date(new Date(v).getTime() + 5 * 36e5).toISOString().slice(0, 10);
  const initials = n => String(n || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]?.toUpperCase() || '').join('') || '?';
  const ava = (url, name, size = 42) => url ? `<img src="${esc(url)}" alt="" style="width:${size}px;height:${size}px;border-radius:50%;object-fit:cover;flex:none">`
    : `<span style="width:${size}px;height:${size}px;border-radius:50%;flex:none;display:grid;place-items:center;background:#e2e8f0;color:#475569;font-weight:800;font-size:${size / 2.8}px">${esc(initials(name))}</span>`;

  const panel = document.createElement('section');
  panel.className = 'admin-section admin-list-card'; panel.id = 'activityPanel'; panel.hidden = true;
  panel.innerHTML = `<style>
    #activityPanel .ac-stats{display:flex;gap:10px;flex-wrap:wrap;margin:10px 0 14px}
    #activityPanel .ac-stat{background:#f1f5fb;border-radius:12px;padding:8px 14px;font-size:13px;color:#334155}#activityPanel .ac-stat b{font-size:18px;color:#0f172a;margin-right:4px}
    #activityPanel .ac-row{display:grid;grid-template-columns:2fr 1.1fr 2.4fr auto;gap:12px;align-items:center;padding:10px 12px;border:1px solid #e6edf6;border-radius:14px;margin-bottom:8px;background:#fff;cursor:pointer}
    #activityPanel .ac-row:hover{border-color:#93b4ee;background:#f8fbff}
    #activityPanel .ac-who{display:flex;gap:10px;align-items:center;min-width:0}#activityPanel .ac-who b{display:block;color:#0f172a}
    #activityPanel .ac-sub{font-size:12px;color:#64748b}
    #activityPanel .ac-cal{display:grid;grid-template-columns:repeat(30,1fr);gap:2px}
    #activityPanel .ac-cal i{height:14px;border-radius:3px;background:#eef2f7}#activityPanel .ac-cal i.on{background:#22c55e}
    #activityPanel .ac-nums{font-size:12px;color:#334155;white-space:nowrap;text-align:right}
    #activityPanel .ac-tag{display:inline-block;font-size:10.5px;font-weight:800;border-radius:99px;padding:2px 8px;margin-left:6px}
    .ac-modal{position:fixed;inset:0;z-index:10005;background:#0f172a8c;display:flex;justify-content:center;align-items:flex-start;padding:30px 16px;overflow:auto}
    .ac-box{background:#f6f9fd;border-radius:22px;max-width:900px;width:100%;padding:24px;font-family:Inter,sans-serif;box-shadow:0 24px 60px #0f172a4d}
    .ac-box h3{margin:0;font-size:22px;color:#0f172a}.ac-card{background:#fff;border:1px solid #e3eaf4;border-radius:16px;padding:14px 16px;margin-top:12px}
    .ac-card h4{margin:0 0 8px;font-size:14px;color:#1e3a8a}.ac-li{font-size:13px;color:#334155;padding:4px 0;border-bottom:1px dashed #eef2f7}
    .ac-day{font-weight:800;color:#0f172a;margin:10px 0 4px;font-size:13px}
    @media(max-width:760px){#activityPanel .ac-row{grid-template-columns:1fr}}
  </style>
  <div class="section-top-row"><div class="admin-section-title">📊 Жазылған мұғалімдер: кім, қашан, не істеді</div><button class="btn-logout" type="button" data-ac-close>Жабу</button></div>
  <p class="payment-note">Мұғалімнің әрекеттері 30 қарашадан бастап жазылады. Жасыл шаршылар — соңғы 30 күнде сайтқа кірген күндері. Толық көру үшін мұғалімді басыңыз.</p>
  <div class="ac-stats" data-ac-stats></div><div data-ac-list><p class="payment-note">Жүктелуде…</p></div>`;
  const $ = s => panel.querySelector(s);

  function cal(days) {
    const set = new Set((days || []).map(x => String(x).slice(0, 10))); let s = '';
    for (let i = 29; i >= 0; i--) { const k = almatyDay(Date.now() - i * 864e5); s += `<i class="${set.has(k) ? 'on' : ''}" title="${k}"></i>`; }
    return `<div class="ac-cal">${s}</div>`;
  }
  async function load() {
    const { data, error } = await sb.rpc('admin_activity_summary', { days: 30 });
    if (error) { $('[data-ac-list]').innerHTML = `<p class="payment-note">Қате: ${esc(error.message)}</p>`; return; }
    const rows = data || [], active = rows.filter(r => new Date(r.paid_until) > new Date());
    const seen7 = active.filter(r => r.last_seen && Date.now() - new Date(r.last_seen) < 7 * 864e5).length;
    $('[data-ac-stats]').innerHTML = `<span class="ac-stat"><b>${active.length}</b>белсенді жазылым</span><span class="ac-stat"><b>${seen7}</b>соңғы 7 күнде кірген</span>`
      + `<span class="ac-stat"><b>${active.filter(r => r.avatar_url).length}</b>аватарға сурет қойған</span><span class="ac-stat"><b>${rows.length - active.length}</b>мерзімі біткен</span>`;
    $('[data-ac-list]').innerHTML = rows.map(r => {
      const on = new Date(r.paid_until) > new Date();
      return `<div class="ac-row" data-uid="${r.user_id}">
        <div class="ac-who">${ava(r.avatar_url, r.name)}<div style="min-width:0"><b>${esc(r.name || r.email)}${on ? '' : '<span class="ac-tag" style="background:#fee2e2;color:#b91c1c">мерзімі біткен</span>'}</b><div class="ac-sub">${esc(r.phone || '')} · жазылым ${d(r.paid_until)} дейін</div></div></div>
        <div class="ac-sub">Соңғы кіруі: <b style="color:#0f172a">${ago(r.last_seen || r.last_sign_in_at)}</b><br>30 күнде ${r.active_days || 0} күн</div>
        ${cal(r.day_list)}
        <div class="ac-nums">📖 ${r.lessons || 0} · ⬇ ${r.downloads || 0}</div></div>`;
    }).join('') || '<p class="payment-note">Жазылған мұғалім жоқ.</p>';
    $('[data-ac-list]').querySelectorAll('.ac-row').forEach(el => el.onclick = () => openTeacher(el.dataset.uid));
  }
  async function openTeacher(uid) {
    const m = document.createElement('div'); m.className = 'ac-modal';
    m.innerHTML = '<div class="ac-box"><p>Жүктелуде…</p></div>';
    m.onclick = e => { if (e.target === m) m.remove(); };
    document.body.append(m);
    const { data, error } = await sb.rpc('admin_teacher_detail', { uid });
    const box = m.querySelector('.ac-box');
    if (error || !data?.profile) { box.innerHTML = `<p>Қате: ${esc(error?.message || 'табылмады')}</p>`; return; }
    const p = data.profile, cab = data.cabinet || [], act = data.activity || [];
    const lesson = r => `${r.grade}-сынып · ${SUBJ[r.subject] || r.subject}${r.lesson_num ? ` · ${r.lesson_num}-сабақ${r.title ? ': ' + esc(r.title) : ''}` : ''}`;
    const byDay = {}; act.forEach(a => { const k = almatyDay(a.created_at); (byDay[k] = byDay[k] || []).push(a); });
    const saved = cab.filter(c => c.kind === 'saved');
    box.innerHTML = `<div style="display:flex;gap:16px;align-items:center;flex-wrap:wrap">${ava(p.avatar_url, p.name, 84)}
        <div style="flex:1;min-width:200px"><h3>${esc(p.name || p.email)}</h3><div class="ac-sub" style="font-size:13px;margin-top:4px">${esc(p.email || '')} · ${esc(p.phone || '')}<br>
        Тіркелген: ${d(p.created_at)} · Жазылым: ${p.is_paid ? (new Date(p.paid_until) > new Date() ? `${d(p.paid_until)} дейін ✅` : `${d(p.paid_until)} аяқталған`) : 'жоқ'} · Соңғы кіруі: ${ago(p.last_sign_in_at)}<br>
        Аватар: ${p.avatar_url ? '<b style="color:#047857">сурет қойған ✓</b>' : '<b style="color:#b45309">сурет қоймаған</b>'}</div></div>
        <button type="button" class="btn-logout" data-x>Жабу</button></div>
      <div class="ac-card"><h4>📅 Күн бойынша не істеді (${Object.keys(byDay).length} күн)</h4>${Object.keys(byDay).length ? Object.entries(byDay).map(([k, list]) => `<div class="ac-day">${d(k)} · ${list.length} әрекет</div>`
        + list.map(a => `<div class="ac-li">${dt(a.created_at).split(', ')[1]} — ${EVENTS[a.event] || esc(a.event)}${a.event === 'visit' ? ': ' + esc(PAGES[a.page] || a.page) : ''}${a.detail ? ` <span style="color:#64748b">· ${esc(a.detail)}</span>` : ''}</div>`).join('')).join('')
        : '<div class="ac-li">Әзірге жазба жоқ (жазу 30 қарашадан басталды).</div>'}</div>
      <div class="ac-card"><h4>🕘 Соңғы ашқан сабақтары</h4>${cab.filter(c => c.kind === 'recent').slice(0, 10).map(c => `<div class="ac-li">${lesson(c)} <span style="color:#94a3b8">· ${d(c.updated_at)}</span></div>`).join('') || '<div class="ac-li">Жоқ</div>'}</div>
      <div class="ac-card"><h4>⭐ Сақтаған сабақтары (${saved.length})</h4>${saved.map(c => `<div class="ac-li">${c.folder ? `<b>📁 ${esc(c.folder)}</b> · ` : ''}${lesson(c)}</div>`).join('') || '<div class="ac-li">Жоқ</div>'}</div>
      <div class="ac-card"><h4>🏫 Ашқан сыныптары</h4>${cab.filter(c => c.kind === 'class').map(c => `<span class="ac-tag" style="background:#e0ecff;color:#1e3a8a;margin:2px 4px 2px 0">${lesson(c)}</span>`).join('') || '<div class="ac-li">Жоқ</div>'}</div>
      <div class="ac-card"><h4>💬 Сұраулары мен пікірлері</h4>
        ${(data.requests || []).map(r => `<div class="ac-li">📝 Сабақ сұрады: ${r.grade}-сынып · ${esc(SUBJ[r.subject] || '')} · «${esc(r.topic)}» (${r.status === 'done' ? 'дайын' : 'күтуде'}, ${d(r.created_at)})</div>`).join('')}
        ${(data.answers || []).map(r => `<div class="ac-li">❓ ${r.kind === 'never' ? 'Неге жазылмады' : 'Неге жалғастырмады'}: <b>${esc(r.reason)}</b>${r.comment ? ' — «' + esc(r.comment) + '»' : ''} (${d(r.created_at)})</div>`).join('')}
        ${(data.feedback || []).map(r => `<div class="ac-li">💬 Пікір (${d(r.created_at)}): ${[r.likes && '👍 ' + esc(r.likes), r.dislikes && '👎 ' + esc(r.dislikes), r.ideas && '💡 ' + esc(r.ideas)].filter(Boolean).join(' · ')}</div>`).join('')}
        ${(data.payments || []).map(r => `<div class="ac-li">💳 Төлем сұранысы: ${r.plan_months || 1} ай${r.renewal ? ' (ұзарту)' : ''} · ${r.status === 'approved' ? 'белсендірілген' : 'күтуде'} · ${d(r.created_at)}</div>`).join('')}
        ${!(data.requests || []).length && !(data.answers || []).length && !(data.feedback || []).length && !(data.payments || []).length ? '<div class="ac-li">Жоқ</div>' : ''}</div>`;
    box.querySelector('[data-x]').onclick = () => m.remove();
  }
  $('[data-ac-close]').onclick = () => { panel.hidden = true; };
  window.openActivity = () => {
    if (!panel.isConnected) document.getElementById('paymentReport')?.before(panel);
    panel.hidden = false; panel.scrollIntoView({ block: 'start' }); load();
  };
})();
