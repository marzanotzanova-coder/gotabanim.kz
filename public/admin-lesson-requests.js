// Admin: lessons teachers asked for. «Дайын» opens WhatsApp with a ready message and marks the request done.
(() => {
  const SUBJ = { math: 'Математика', algebra: 'Алгебра', geometry: 'Геометрия', algebra_emn: 'Алгебра (ЖМБ)', geometry_emn: 'Геометрия (ЖМБ)', informatics: 'Информатика' };
  const MONTHS = ['қаң', 'ақп', 'нау', 'сәу', 'мам', 'мау', 'шіл', 'там', 'қыр', 'қаз', 'қар', 'жел'];
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const day = d => { const x = new Date(d); return `${x.getDate()} ${MONTHS[x.getMonth()]}`; };
  function waPhone(raw) { let d = String(raw || '').replace(/\D/g, ''); if (d.length === 11 && d[0] === '8') d = '7' + d.slice(1); if (d.length === 10) d = '7' + d; return /^7\d{10}$/.test(d) ? d : null; }
  const sec = document.createElement('div');
  sec.className = 'admin-section admin-list-card'; sec.id = 'lessonRequests';
  sec.innerHTML = `<div class="admin-section-title">📝 Сабақ сұраулары <span class="req-count-badge" id="lrCount" style="display:none">0</span></div>
    <div id="lrList" class="admin-list-scroll"><div style="color:var(--muted);font-size:14px">Жүктелуде…</div></div>`;
  async function load() {
    const list = sec.querySelector('#lrList');
    const { data, error } = await sb.rpc('admin_lesson_requests');
    if (error) { list.innerHTML = `<div style="color:var(--danger);font-size:13px">Қате: ${esc(error.message)}</div>`; return; }
    const rows = data || [], open = rows.filter(r => r.status === 'new').length, badge = sec.querySelector('#lrCount');
    badge.textContent = open; badge.style.display = open ? 'inline-flex' : 'none';
    if (!rows.length) { list.innerHTML = '<div style="color:var(--muted);font-size:14px;padding:6px 0">Әзірге сұрау жоқ. Мұғалімдер басты беттен және сабақтар бетінен «Сабақ сұрау» батырмасымен жаза алады.</div>'; return; }
    list.innerHTML = rows.map(r => `<div class="pay-req-card ${r.status === 'done' ? 'approved' : 'pending'}" data-id="${r.id}">
      <div class="pay-req-info"><div class="pay-req-name">${esc(r.grade)}-сынып · ${esc(SUBJ[r.subject] || r.subject)} · ${esc(r.topic)}</div>
        ${r.note ? `<div class="pay-req-email">${esc(r.note)}</div>` : ''}
        <div class="pay-req-date">${esc(r.name || r.email || '—')} · ${esc(r.phone || '')} · ${day(r.created_at)} · ${r.status === 'done' ? `<span class="badge-approved">✓ Хабарланды ${day(r.done_at)}</span>` : '<span class="badge-pending">⏳ Күтуде</span>'}</div></div>
      ${r.status === 'new' ? `<button class="btn-approve" type="button">✓ Дайын — WhatsApp</button>` : ''}</div>`).join('');
    list.querySelectorAll('.btn-approve').forEach(btn => btn.onclick = async () => {
      const r = rows.find(x => String(x.id) === btn.closest('[data-id]').dataset.id);
      const ph = waPhone(r.phone);
      const text = `Сәлеметсіз бе, ${(r.name || '').trim() || 'әріптес'}! Сіз сұраған сабақ дайын 🎉\n${r.grade}-сынып · ${SUBJ[r.subject] || ''} · «${r.topic}»\nGoTAB-та ашып көріңіз: https://gotabanim-kz.vercel.app/content.html?grade=${r.grade}&subject=${r.subject}`;
      if (ph) window.open(`https://wa.me/${ph}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
      else if (!confirm('Мұғалімнің нөмірі дұрыс емес. WhatsApp-сыз «дайын» деп белгілей берейін бе?')) return;
      btn.disabled = true;
      const { error } = await sb.from('lesson_requests').update({ status: 'done', done_at: new Date().toISOString() }).eq('id', r.id);
      if (error) { btn.disabled = false; alert('Белгіленбеді: ' + error.message); return; }
      load();
    });
  }
  function mount() {
    const fb = [...document.querySelectorAll('.admin-section-title')].find(t => t.textContent.includes('Мұғалімдер пікірі'))?.closest('.admin-section');
    if (!fb) return setTimeout(mount, 300);
    fb.before(sec); load();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})();
