// Admin: invite teachers without a subscription back through WhatsApp.
// Each teacher gets a ready message in a wa.me link; the admin presses send in WhatsApp; the send is logged so nobody is messaged twice by accident.
(() => {
  const SITE = 'https://gotabanim-kz.vercel.app';
  const SEGMENTS = [
    { id: 'new', label: 'Жаңа тіркелгендер', hint: 'соңғы 7 күнде тіркеліп, ештеңе сатып алмаған',
      text: `Сәлеметсіз бе, {аты}! GoTAB-қа тіркелгеніңізге рахмет 🙏\nСізге сыйлық бар: жаңа сабағымызды — презентация, ҚМЖ және анимациясымен — толық тегін жүктей аласыз. Ол басты бетте «🎁 Тегін сабақ» бөлімінде тұр.\nСондай-ақ 2-тоқсанға арналған тақырыптық плакаттар қосылды.\n${SITE}` },
    { id: 'inactive', label: 'Қайта кірмегендер', hint: 'бұрын тіркелген, сатып алмаған',
      text: `Сәлеметсіз бе, {аты}! GoTAB-та жаңалық көп: 2-тоқсанның сабақтары КТЖ бойынша дайын, 16 жаңа тақырыптық плакат, сабаққа арналған ойындар қосылды.\nСізге сыйлық 🎁 жаңа сабағымызды (презентация, ҚМЖ, анимация) толық тегін жүктей аласыз — басты беттегі «Тегін сабақ» бөлімінде.\n${SITE}` },
    { id: 'clicked_pay', label: 'Төлеуді бастап, тоқтағандар', hint: '«Төлем» батырмасын басқан, бірақ жазылмаған',
      text: `Сәлеметсіз бе, {аты}! GoTAB жазылымына қызығушылық танытқаныңызды көрдік 😊 Төлем бойынша сұрағыңыз болса, осында жазыңыз — көмектесемін.\nӘзірге тегін сабағымызды толық жүктеп, сынап көре аласыз: ${SITE}` },
    { id: 'expired', label: 'Мерзімі біткендер', hint: 'бұрын төлеген, жазылымы аяқталған',
      text: `Сәлеметсіз бе, {аты}! GoTAB жазылымыңыздың мерзімі аяқталды. Сіз жоқта 2-тоқсанның жаңа сабақтары мен 16 тақырыптық плакат қосылды.\nЖалғастырғыңыз келсе, осы жерге жазыңыз 🙏\n${SITE}` },
    { id: 'expiring', label: 'Мерзімі бітуге жақын', hint: '7 күн ішінде аяқталады',
      text: `Сәлеметсіз бе, {аты}! GoTAB жазылымыңыз {күні} аяқталады. Материалдарсыз қалмау үшін алдын ала ұзартып алыңыз. Сұрақ болса, осында жазыңыз 🙏\n${SITE}` },
  ];
  const tplKey = id => `gotab_outreach_tpl_${id}`;
  const getTpl = seg => { try { return localStorage.getItem(tplKey(seg.id)) || seg.text; } catch (_) { return seg.text; } };
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const MONTHS = ['қаңтар', 'ақпан', 'наурыз', 'сәуір', 'мамыр', 'маусым', 'шілде', 'тамыз', 'қыркүйек', 'қазан', 'қараша', 'желтоқсан'];
  const kkDate = d => { const x = new Date(d); return `${x.getDate()} ${MONTHS[x.getMonth()]}`; };
  const day = d => d ? kkDate(d) : '—';
  const ago = d => { if (!d) return 'кірмеген'; const n = Math.floor((Date.now() - new Date(d)) / 864e5); return n <= 0 ? 'бүгін' : `${n} күн бұрын`; };
  // Kazakhstan numbers come as 8707…, +7 707…, (707) …: wa.me needs 7XXXXXXXXXX
  function waPhone(raw) {
    let d = String(raw || '').replace(/\D/g, '');
    if (d.length === 11 && d[0] === '8') d = '7' + d.slice(1);
    if (d.length === 10) d = '7' + d;
    return /^7\d{10}$/.test(d) ? d : null;
  }
  let rows = [], churn = [], current = 'new', onlyFresh = true;

  const panel = document.createElement('section');
  panel.className = 'admin-section admin-list-card'; panel.id = 'outreachPanel'; panel.hidden = true;
  panel.innerHTML = `<style>
    #outreachPanel .or-tabs{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0 14px}
    #outreachPanel .or-tab{border:1px solid #dbe5f3;background:#fff;border-radius:99px;padding:8px 14px;font:700 13px Inter,sans-serif;cursor:pointer;color:#334155}
    #outreachPanel .or-tab.on{background:#16a34a;border-color:#16a34a;color:#fff}
    #outreachPanel .or-tab b{margin-left:6px;opacity:.75}
    #outreachPanel textarea{width:100%;min-height:118px;border:1px solid #dbe5f3;border-radius:12px;padding:12px;font:14px/1.5 Inter,sans-serif;resize:vertical}
    #outreachPanel .or-bar{display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin:8px 0 12px;font-size:13px;color:#475569}
    #outreachPanel .or-row{display:grid;grid-template-columns:1.6fr 1fr 1.3fr auto;gap:10px;align-items:center;padding:10px 12px;border:1px solid #e6edf6;border-radius:12px;margin-bottom:8px;background:#fff}
    #outreachPanel .or-row.sent{background:#f0fdf4;border-color:#bbf7d0}
    #outreachPanel .or-name{font-weight:800;color:#0f172a}#outreachPanel .or-sub{font-size:12px;color:#64748b;margin-top:2px}
    #outreachPanel .or-tags span{display:inline-block;font-size:11px;font-weight:800;border-radius:99px;padding:3px 8px;margin:2px 4px 2px 0;background:#eef2ff;color:#3730a3}
    #outreachPanel .or-wa{border:0;border-radius:10px;padding:10px 14px;background:#22c55e;color:#fff;font:800 13px Inter,sans-serif;cursor:pointer;white-space:nowrap}
    #outreachPanel .or-wa:disabled{background:#cbd5e1;cursor:not-allowed}
    @media(max-width:760px){#outreachPanel .or-row{grid-template-columns:1fr}}
  </style>
  <div class="section-top-row"><div class="admin-section-title">💬 Мұғалімдерді WhatsApp арқылы шақыру</div><button class="btn-logout" type="button" data-or-close>Жабу</button></div>
  <p class="payment-note">«WhatsApp» батырмасын бассаңыз, мұғаліммен чат дайын мәтінмен ашылады — тек «Жіберу» басасыз. Жіберілгендер белгіленеді. Нөмір бұғатталмауы үшін күніне 20–30 хабардан асырмаңыз.</p>
  <div class="or-tabs" data-or-tabs></div>
  <label style="font-weight:700;font-size:13px;color:#334155">Хабарлама мәтіні <span style="font-weight:500;color:#64748b">· {аты} — мұғалімнің аты, {күні} — жазылым бітетін күн</span></label>
  <textarea data-or-text></textarea>
  <div class="or-bar"><button type="button" class="btn-logout" data-or-reset>Бастапқы мәтін</button><label><input type="checkbox" data-or-fresh checked> Соңғы 14 күнде жазылмағандар ғана</label><span data-or-count></span></div>
  <div data-or-churn></div>
  <div data-or-list></div>`;
  const $ = sel => panel.querySelector(sel);

  function segRows(id) { return rows.filter(r => r.segment === id && (!onlyFresh || !r.last_contacted || Date.now() - new Date(r.last_contacted) > 14 * 864e5)); }
  function drawTabs() {
    $('[data-or-tabs]').innerHTML = SEGMENTS.map(s => `<button type="button" class="or-tab${s.id === current ? ' on' : ''}" data-seg="${s.id}" title="${esc(s.hint)}">${esc(s.label)}<b>${segRows(s.id).length}</b></button>`).join('');
    $('[data-or-tabs]').querySelectorAll('[data-seg]').forEach(b => b.onclick = () => { current = b.dataset.seg; draw(); });
  }
  function message(r) {
    const seg = SEGMENTS.find(s => s.id === r.segment);
    return getTpl(seg).replaceAll('{аты}', (r.name || '').trim() || 'әріптес').replaceAll('{күні}', r.paid_until ? kkDate(r.paid_until) : '');
  }
  // why teachers did not continue (one-question survey after the subscription ended)
  function drawChurn() {
    const box = $('[data-or-churn]');
    const kind = current === 'expired' ? 'expired' : ['new', 'inactive', 'clicked_pay'].includes(current) ? 'never' : '';
    const list = churn.filter(c => (c.kind || 'expired') === kind);
    if (!list.length) { box.innerHTML = ''; return; }
    const counts = {}; list.forEach(c => { counts[c.reason] = (counts[c.reason] || 0) + 1; });
    const who = id => { const r = rows.find(x => x.user_id === id); return r ? (r.name || r.email) : ''; };
    box.innerHTML = `<div style="border:1px solid #fde68a;background:#fffbeb;border-radius:14px;padding:14px 16px;margin-bottom:12px">
      <div style="font-weight:800;color:#92400e;margin-bottom:8px">${kind === 'never' ? 'Неге жазылмады?' : 'Неге жалғастырмады?'} · ${list.length} жауап</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px">${Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<span style="background:#fff;border:1px solid #fde68a;border-radius:99px;padding:4px 10px;font-size:12.5px;font-weight:700">${esc(k)} · ${v}</span>`).join('')}</div>
      ${list.filter(c => c.comment).slice(0, 8).map(c => `<div style="font-size:13px;color:#57534e;margin-top:4px">«${esc(c.comment)}» <span style="color:#a8a29e">— ${esc(who(c.user_id))}, ${day(c.created_at)}</span></div>`).join('')}</div>`;
  }
  function draw() {
    drawTabs(); drawChurn();
    const seg = SEGMENTS.find(s => s.id === current);
    $('[data-or-text]').value = getTpl(seg);
    const list = segRows(current);
    $('[data-or-count]').textContent = `${seg.hint} · ${list.length} мұғалім`;
    $('[data-or-list]').innerHTML = list.length ? list.map(r => {
      const ph = waPhone(r.phone);
      return `<div class="or-row${r.sentNow ? ' sent' : ''}" data-id="${r.user_id}">
        <div><div class="or-name">${esc(r.name || r.email)}</div><div class="or-sub">${esc(r.phone || '')} · ${esc(r.email || '')}</div></div>
        <div class="or-sub">Тіркелді: ${day(r.created_at)}<br>Соңғы кіруі: ${ago(r.last_sign_in_at)}</div>
        <div class="or-tags">${r.free_lesson ? '' : ''}${r.clicked_pay ? '<span>төлеуді бастаған</span>' : ''}${r.contacts ? `<span style="background:#dcfce7;color:#166534">жазылған ${r.contacts} рет · ${day(r.last_contacted)}</span>` : ''}</div>
        <button type="button" class="or-wa" ${ph ? '' : 'disabled title="Нөмір дұрыс емес"'}>${r.sentNow ? '✓ Жіберілді' : 'WhatsApp'}</button></div>`;
    }).join('') : '<p class="payment-note">Бұл топта қазір ешкім жоқ.</p>';
    $('[data-or-list]').querySelectorAll('.or-row').forEach(el => {
      const r = rows.find(x => x.user_id === el.dataset.id);
      el.querySelector('.or-wa').onclick = async () => {
        const ph = waPhone(r.phone); if (!ph) return;
        window.open(`https://wa.me/${ph}?text=${encodeURIComponent(message(r))}`, '_blank', 'noopener');
        const { error } = await sb.from('outreach_log').insert({ user_id: r.user_id, segment: r.segment });
        if (error) { alert('Белгілеу сақталмады: ' + error.message); return; }
        r.sentNow = true; r.contacts = (r.contacts || 0) + 1; r.last_contacted = new Date().toISOString();
        el.classList.add('sent'); el.querySelector('.or-wa').textContent = '✓ Жіберілді';
      };
    });
  }
  async function load() {
    $('[data-or-list]').innerHTML = '<p class="payment-note">Жүктелуде…</p>';
    const { data, error } = await sb.rpc('admin_outreach_list');
    if (error) { $('[data-or-list]').innerHTML = `<p class="payment-note">Қате: ${esc(error.message)}</p>`; return; }
    rows = data || [];
    const fb = await sb.from('churn_feedback').select('user_id,reason,comment,kind,created_at').order('created_at', { ascending: false }).limit(200);
    churn = fb.data || []; draw();
  }
  $('[data-or-close]').onclick = () => { panel.hidden = true; };
  $('[data-or-text]').oninput = e => { try { localStorage.setItem(tplKey(current), e.target.value); } catch (_) {} };
  $('[data-or-reset]').onclick = () => { try { localStorage.removeItem(tplKey(current)); } catch (_) {} draw(); };
  $('[data-or-fresh]').onchange = e => { onlyFresh = e.target.checked; draw(); };

  window.openOutreach = () => {
    if (!panel.isConnected) document.getElementById('paymentReport')?.before(panel);
    panel.hidden = false; panel.scrollIntoView({ block: 'start' }); load();
  };
})();
