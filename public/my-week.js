// «Менің аптам»: the teacher picks the classes they teach once; every week the main page shows
// the current lesson of each of those classes (the latest one added by the КТЖ), ready to open.
(() => {
  const SUBJ = { math: 'Математика', algebra: 'Алгебра', geometry: 'Геометрия', algebra_emn: 'Алгебра (ЖМБ)', geometry_emn: 'Геометрия (ЖМБ)' };
  const GRADES = { math: [5, 6], algebra: [7, 8, 9, 10, 11], geometry: [7, 8, 9, 10, 11], algebra_emn: [10, 11], geometry_emn: [10, 11] };
  const MONTHS = ['қаңтар', 'ақпан', 'наурыз', 'сәуір', 'мамыр', 'маусым', 'шілде', 'тамыз', 'қыркүйек', 'қазан', 'қараша', 'желтоқсан'];
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const key = (g, s) => `${g}:${s}`;
  const css = `.wk{position:relative;overflow:hidden;border-radius:22px;padding:22px 24px;margin-top:22px;background:linear-gradient(135deg,#eef4ff,#f5f3ff);border:1px solid #dbe5f6}
.wk-top{display:flex;align-items:center;gap:12px;flex-wrap:wrap}.wk-top i{width:42px;height:42px;border-radius:13px;display:grid;place-items:center;background:linear-gradient(135deg,#2563eb,#7c3aed);color:#fff;flex:none}
.wk-top i svg{width:22px;height:22px}.wk-top h2{font-size:19px;font-weight:900;color:#0f2547;margin:0}.wk-top p{margin:2px 0 0;font-size:13px;color:#55708f}
.wk-edit{margin-left:auto;border:1px solid #c7d6ef;background:#fff;border-radius:99px;padding:7px 14px;font:700 12.5px Inter,sans-serif;color:#1d4ed8;cursor:pointer}
.wk-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:14px;margin-top:16px}
.wk-card{display:flex;flex-direction:column;background:#fff;border-radius:18px;overflow:hidden;text-decoration:none;color:#0f172a;box-shadow:0 6px 20px #17365d12;transition:transform .2s,box-shadow .2s}
.wk-card:hover{transform:translateY(-3px);box-shadow:0 14px 30px #17365d22}
.wk-thumb{position:relative;aspect-ratio:16/9;background:linear-gradient(135deg,#1e3a8a,#2563eb);display:grid;place-items:center;color:#fff;font-weight:900;font-size:34px}
.wk-thumb img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.wk-cls{position:absolute;left:10px;top:10px;z-index:1;background:#ffffffeb;color:#1e3a8a;border-radius:99px;padding:4px 10px;font-size:11.5px;font-weight:800}
.wk-new{position:absolute;right:10px;top:10px;z-index:1;background:linear-gradient(135deg,#f43f5e,#f59e0b);color:#fff;border-radius:99px;padding:4px 10px;font-size:10.5px;font-weight:900;letter-spacing:.5px}
.wk-body{padding:12px 14px 14px;display:flex;flex-direction:column;gap:4px;flex:1}.wk-body b{font-size:14.5px;line-height:1.35;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.wk-body span{font-size:12px;color:#64748b}.wk-go{margin-top:auto;padding-top:8px;font-size:13px;font-weight:800;color:#1d4ed8}
.wk-prev{display:block;padding:8px 14px;border-top:1px solid #eef2f7;font-size:12px;color:#55708f;text-decoration:none}.wk-prev:hover{color:#1d4ed8}
.wk-pick{margin-top:14px;display:flex;flex-direction:column;gap:10px}.wk-row{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.wk-row b{width:150px;font-size:13.5px;color:#1e293b}
.wk-chip{border:1.5px solid #cbd8ec;background:#fff;border-radius:99px;padding:6px 13px;font:700 13px Inter,sans-serif;color:#334155;cursor:pointer}
.wk-chip.on{border-color:#2563eb;background:#2563eb;color:#fff}
.wk-save{align-self:flex-start;margin-top:6px;border:0;border-radius:12px;padding:11px 20px;background:linear-gradient(135deg,#2563eb,#7c3aed);color:#fff;font:800 14px Inter,sans-serif;cursor:pointer}.wk-save:disabled{opacity:.5}
@media(max-width:600px){.wk{padding:18px 16px}.wk-row b{width:100%}.wk-edit{margin-left:0}}`;
  const ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/><path d="m9 16 2 2 4-4"/></svg>';
  function weekRange() {
    const d = new Date(), monday = new Date(d); monday.setDate(d.getDate() - ((d.getDay() + 6) % 7)); monday.setHours(0, 0, 0, 0);
    const sunday = new Date(monday); sunday.setDate(monday.getDate() + 6);
    const f = x => `${x.getDate()} ${MONTHS[x.getMonth()]}`;
    return { monday, text: monday.getMonth() === sunday.getMonth() ? `${monday.getDate()}–${f(sunday)}` : `${f(monday)} – ${f(sunday)}` };
  }
  let box, user, mine = [];
  const table = () => sb.from('teacher_cabinet');

  function head(sub, edit) {
    return `<div class="wk-top"><i>${ICON}</i><div><h2>Менің аптам · ${weekRange().text}</h2><p>${sub}</p></div>${edit ? '<button type="button" class="wk-edit">Сыныптарымды өзгерту</button>' : ''}</div>`;
  }
  async function picker(preset) {
    const chosen = new Set(preset.map(r => key(r.grade, r.subject)));
    box.innerHTML = head('Қай сыныптарда сабақ бересіз? Бір рет таңдаңыз — әр апта сол сыныптардың сабағы осында дайын тұрады.', false)
      + `<div class="wk-pick">${Object.entries(GRADES).map(([s, gs]) => `<div class="wk-row"><b>${SUBJ[s]}</b>${gs.map(g => `<button type="button" class="wk-chip${chosen.has(key(g, s)) ? ' on' : ''}" data-k="${key(g, s)}">${g}-сынып</button>`).join('')}</div>`).join('')}
      <button type="button" class="wk-save"${chosen.size ? '' : ' disabled'}>Сақтау</button></div>`;
    const save = box.querySelector('.wk-save');
    box.querySelectorAll('.wk-chip').forEach(c => c.onclick = () => { c.classList.toggle('on'); chosen.has(c.dataset.k) ? chosen.delete(c.dataset.k) : chosen.add(c.dataset.k); save.disabled = !chosen.size; });
    save.onclick = async () => {
      save.disabled = true; save.textContent = 'Сақталуда…';
      const rows = [...chosen].map(k => { const [g, s] = k.split(':'); return { user_id: user.id, kind: 'week', grade: +g, subject: s, lesson_num: 0, title: '', folder: '', updated_at: new Date().toISOString() }; });
      const del = await table().delete().match({ user_id: user.id, kind: 'week' });
      const ins = del.error ? del : await table().insert(rows);
      if (ins.error) { save.disabled = false; save.textContent = 'Сақтау'; alert('Сақталмады. Қайта көріңіз.'); return; }
      mine = rows; show();
    };
  }
  async function show() {
    if (!mine.length) return;
    box.innerHTML = head('Сабақтарыңыз жүктелуде…', true);
    box.querySelector('.wk-edit').onclick = () => picker(mine);
    const grades = [...new Set(mine.map(r => r.grade))], subjects = [...new Set(mine.map(r => r.subject))];
    const { data, error } = await sb.from('materials').select('grade,subject,lesson_num,title,ppt_thumb_url,created_at').in('grade', grades).in('subject', subjects).order('lesson_num', { ascending: false });
    if (error) { box.querySelector('.wk-top p').textContent = 'Сабақтар жүктелмеді. Бетті жаңартып көріңіз.'; return; }
    const weekAgo = new Date(Date.now() - 7 * 864e5);
    let fresh = 0;
    const cards = mine.map(c => {
      const list = (data || []).filter(r => r.grade === c.grade && r.subject === c.subject);
      const cur = list[0], prev = list[1];
      const href = r => `content.html?grade=${r.grade}&subject=${encodeURIComponent(r.subject)}#sabak-${r.lesson_num}`;
      if (!cur) return `<div class="wk-card"><div class="wk-thumb"><span class="wk-cls">${c.grade}-сынып · ${SUBJ[c.subject] || ''}</span>…</div><div class="wk-body"><b>Сабақтар жақын арада қосылады</b></div></div>`;
      const isNew = new Date(cur.created_at) >= weekAgo; if (isNew) fresh++;
      return `<div class="wk-card"><a href="${href(cur)}" style="text-decoration:none;color:inherit;display:flex;flex-direction:column;flex:1">
        <div class="wk-thumb">${cur.ppt_thumb_url ? `<img src="${esc(cur.ppt_thumb_url)}" alt="" loading="lazy">` : cur.lesson_num}<span class="wk-cls">${c.grade}-сынып · ${SUBJ[c.subject] || ''}</span>${isNew ? '<span class="wk-new">ЖАҢА</span>' : ''}</div>
        <div class="wk-body"><span>${cur.lesson_num}-сабақ</span><b>${esc(cur.title)}</b><span class="wk-go">Сабақты ашу →</span></div></a>
        ${prev ? `<a class="wk-prev" href="${href(prev)}">Алдыңғы: ${prev.lesson_num}-сабақ · ${esc(prev.title)}</a>` : ''}</div>`;
    });
    box.querySelector('.wk-top p').textContent = fresh ? `Осы аптадағы сабақтарыңыз дайын ✓ · ${fresh} жаңа сабақ` : 'Сыныптарыңыздың соңғы сабақтары — КТЖ бойынша';
    box.insertAdjacentHTML('beforeend', `<div class="wk-grid">${cards.join('')}</div><div class="wk-req" style="margin-top:14px"></div>`);
    window.GoTABRequestButton?.(box.querySelector('.wk-req'), mine[0] ? { grade: mine[0].grade, subject: mine[0].subject } : {});
    document.getElementById('cabNew')?.setAttribute('hidden', '');
  }
  window.GoTABMyWeek = async function (u) {
    user = u;
    if (!document.getElementById('wkCss')) document.head.insertAdjacentHTML('beforeend', `<style id="wkCss">${css}</style>`);
    box = document.createElement('section'); box.className = 'wk'; box.id = 'myWeek';
    const anchor = document.getElementById('cabNew') || document.getElementById('cabinet');
    anchor?.before(box);
    const { data } = await table().select('grade,subject,kind').eq('user_id', u.id).in('kind', ['week', 'class']);
    mine = (data || []).filter(r => r.kind === 'week' && r.subject !== 'informatics');
    if (mine.length) show(); else picker((data || []).filter(r => r.kind === 'class' && r.subject !== 'informatics'));
  };
})();
