// «Сабақ сұрау»: a teacher asks for a lesson that is not on the site yet; the admin answers by WhatsApp when it is ready.
(() => {
  const SUBJ = { math: 'Математика', algebra: 'Алгебра', geometry: 'Геометрия', algebra_emn: 'Алгебра (ЖМБ)', geometry_emn: 'Геометрия (ЖМБ)' };
  const css = `.lr-modal{position:fixed;inset:0;z-index:10004;background:#0f172a8c;display:flex;align-items:center;justify-content:center;padding:18px}
.lr-box{background:#fff;border-radius:22px;max-width:460px;width:100%;padding:26px;font-family:Inter,sans-serif;box-shadow:0 24px 60px #0f172a4d}
.lr-box h3{font-size:20px;font-weight:900;color:#0f172a;margin:0}.lr-box p{font-size:14px;color:#475569;margin:6px 0 14px;line-height:1.5}
.lr-row{display:flex;gap:10px}.lr-box label{display:block;font-size:12.5px;font-weight:800;color:#334155;margin:10px 0 5px;flex:1}
.lr-box select,.lr-box input,.lr-box textarea{width:100%;border:1px solid #dbe3ef;border-radius:12px;padding:10px 12px;font:14px Inter,sans-serif;background:#fff}
.lr-box textarea{min-height:64px;resize:vertical}
.lr-act{display:flex;gap:10px;margin-top:16px}.lr-act button{flex:1;padding:12px;border-radius:12px;font:800 14px Inter,sans-serif;cursor:pointer;border:1px solid #e2e8f0;background:#f8fafc;color:#334155}
.lr-act .go{border:0;background:linear-gradient(135deg,#2563eb,#7c3aed);color:#fff}.lr-act .go:disabled{opacity:.55}
.lr-btn{display:inline-flex;align-items:center;gap:6px;border:1px dashed #93b4ee;background:#f5f9ff;color:#1d4ed8;border-radius:99px;padding:7px 14px;font:700 12.5px Inter,sans-serif;cursor:pointer}
.lr-btn:hover{background:#e8f0ff}`;
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function addCss() { if (!document.getElementById('lrCss')) document.head.insertAdjacentHTML('beforeend', `<style id="lrCss">${css}</style>`); }
  window.GoTABRequestLesson = function (pre = {}) {
    addCss();
    const m = document.createElement('div'); m.className = 'lr-modal';
    const grades = [5, 6, 7, 8, 9, 10, 11];
    m.innerHTML = `<form class="lr-box" role="dialog" aria-modal="true"><h3>📝 Сабақ сұрау</h3>
      <p>Керекті тақырыпты жазыңыз — сабақ дайын болғанда WhatsApp-қа хабарлаймыз.</p>
      <div class="lr-row"><label>Сынып<select name="grade">${grades.map(g => `<option value="${g}"${+pre.grade === g ? ' selected' : ''}>${g}-сынып</option>`).join('')}</select></label>
      <label>Пән<select name="subject">${Object.entries(SUBJ).map(([k, v]) => `<option value="${k}"${pre.subject === k ? ' selected' : ''}>${v}</option>`).join('')}</select></label></div>
      <label>Тақырып<input name="topic" required minlength="2" maxlength="300" placeholder="Мысалы: Квадрат теңсіздіктер, интервалдар әдісі"></label>
      <label>Қосымша тілек (міндетті емес)<textarea name="note" maxlength="1000" placeholder="Мысалы: ҚМЖ мен деңгейлік тапсырмалар керек, 12 желтоқсанға дейін"></textarea></label>
      <div class="lr-act"><button type="button" class="no">Жабу</button><button type="submit" class="go">Жіберу</button></div></form>`;
    const form = m.querySelector('form'), go = m.querySelector('.go');
    m.querySelector('.no').onclick = () => m.remove();
    m.onclick = e => { if (e.target === m) m.remove(); };
    form.onsubmit = async e => {
      e.preventDefault(); go.disabled = true; go.textContent = 'Жіберілуде…';
      const f = new FormData(form);
      const { error } = await sb.from('lesson_requests').insert({ grade: +f.get('grade'), subject: f.get('subject'), topic: String(f.get('topic')).trim(), note: String(f.get('note')).trim() });
      if (error) { go.disabled = false; go.textContent = 'Жіберу'; alert('Жіберілмеді. Қайта көріңіз.'); return; }
      form.innerHTML = `<h3>Рахмет! ✅</h3><p>Сұрауыңыз жетті: <b>${esc(f.get('grade'))}-сынып · ${esc(SUBJ[f.get('subject')])} · ${esc(f.get('topic'))}</b>. Сабақ дайын болғанда WhatsApp-қа хабарлаймыз.</p><div class="lr-act"><button type="button" class="go">Жабу</button></div>`;
      form.querySelector('.go').onclick = () => m.remove();
    };
    document.body.append(m);
    m.querySelector('input[name=topic]').focus();
  };
  // a small «Сабақ сұрау» button for a page: GoTABRequestButton(container, {grade, subject})
  window.GoTABRequestButton = function (container, pre) {
    if (!container) return; addCss();
    const b = document.createElement('button'); b.type = 'button'; b.className = 'lr-btn'; b.innerHTML = '📝 Керекті сабақ жоқ па? Сұраңыз';
    b.onclick = () => window.GoTABRequestLesson(pre || {}); container.append(b); return b;
  };
})();
