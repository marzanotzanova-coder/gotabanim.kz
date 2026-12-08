// Keeping subscribers: a banner 5 days before the subscription ends (with the renewal prices),
// and one question after it ended: why the teacher did not continue.
(() => {
  const DAY = 864e5;
  const page = location.pathname.split('/').pop() || 'index.html';
  const css = `.rt-bar{position:relative;z-index:60;display:flex;align-items:center;justify-content:center;gap:14px;flex-wrap:wrap;padding:10px 16px;background:linear-gradient(90deg,#fff7ed,#fef3c7);border-bottom:1px solid #fde68a;font:600 14px Inter,sans-serif;color:#7c2d12;text-align:center}
.rt-bar b{color:#9a3412}.rt-bar button{border:0;border-radius:99px;padding:8px 16px;background:linear-gradient(135deg,#f97316,#ef4444);color:#fff;font:800 13px Inter,sans-serif;cursor:pointer;box-shadow:0 6px 14px #f9731640}
.rt-bar .rt-x{background:none;box-shadow:none;color:#9a3412;padding:4px 8px;font-size:18px}
.rt-modal{position:fixed;inset:0;z-index:10003;background:#0f172a8c;display:flex;align-items:center;justify-content:center;padding:18px}
.rt-box{background:#fff;border-radius:22px;max-width:440px;width:100%;padding:26px;font-family:Inter,sans-serif;box-shadow:0 24px 60px #0f172a4d}
.rt-box h3{font-size:19px;font-weight:900;color:#0f172a}.rt-box p{font-size:14px;color:#475569;margin:6px 0 14px;line-height:1.5}
.rt-opts{display:flex;flex-direction:column;gap:8px}.rt-opts label{display:flex;gap:10px;align-items:center;padding:10px 12px;border:1px solid #e2e8f0;border-radius:12px;cursor:pointer;font-size:14px;color:#1e293b}
.rt-opts label:has(input:checked){border-color:#2563eb;background:#eff6ff}.rt-box textarea{width:100%;margin-top:10px;min-height:64px;border:1px solid #e2e8f0;border-radius:12px;padding:10px;font:14px Inter,sans-serif;resize:vertical}
.rt-act{display:flex;gap:10px;margin-top:14px}.rt-act button{flex:1;padding:11px;border-radius:12px;font:800 14px Inter,sans-serif;cursor:pointer;border:1px solid #e2e8f0;background:#f8fafc;color:#334155}.rt-act .go{border:0;background:linear-gradient(135deg,#2563eb,#0ea5e9);color:#fff}.rt-act .go:disabled{opacity:.5}`;
  const store = { get: k => { try { return localStorage.getItem(k); } catch (_) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (_) {} } };
  const MONTHS = ['қаңтар', 'ақпан', 'наурыз', 'сәуір', 'мамыр', 'маусым', 'шілде', 'тамыз', 'қыркүйек', 'қазан', 'қараша', 'желтоқсан'];
  const kkDate = d => `${d.getDate()} ${MONTHS[d.getMonth()]}`;
  function addCss() { if (!document.getElementById('rtCss')) document.head.insertAdjacentHTML('beforeend', `<style id="rtCss">${css}</style>`); }

  function renew() {
    if (typeof window.openModal === 'function') { window.GoTABSetRenewal?.(true); window.openModal(); }
    else location.href = 'visuals.html?renew=1';
  }
  function banner(until) {
    const left = Math.max(0, Math.ceil((until - Date.now()) / DAY));
    const key = `gotab_renew_bar_${until.toISOString().slice(0, 10)}_${new Date().toISOString().slice(0, 10)}`;
    if (store.get(key)) return;
    addCss();
    const bar = document.createElement('div'); bar.className = 'rt-bar'; bar.setAttribute('role', 'status');
    bar.innerHTML = `<span>⏳ Жазылымыңыз <b>${left === 0 ? 'бүгін' : left + ' күннен кейін'}</b> (${kkDate(until)}) аяқталады. Ұзартушыларға: <b>6 ай — 22 000 ₸</b> (25 000 орнына) немесе <b>1 ай + 3 күн сыйлық</b>.</span><button type="button" class="rt-go">Ұзарту</button><button type="button" class="rt-x" aria-label="Жабу">×</button>`;
    bar.querySelector('.rt-go').onclick = renew;
    bar.querySelector('.rt-x').onclick = () => { store.set(key, '1'); bar.remove(); };
    const nav = document.querySelector('nav, header, .navbar, .top-nav');
    nav ? nav.after(bar) : document.body.prepend(bar);
  }
  const REASONS = ['Бағасы қымбат', 'Керекті сабақ/сынып жоқ', 'Материал сапасы ұнамады', 'Уақытым болмады, кейін жалғастырамын', 'Басқа сайт/материал қолданамын', 'Басқа себеп'];
  // for a teacher who signed up and never subscribed
  const NEVER = ['Бағасы қымбат', 'Керекті сабақ/сынып жоқ', 'Тегін материал жеткілікті', 'Төлеу ыңғайсыз (Kaspi аударым)', 'Әлі қарап жүрмін, кейін жазыламын', 'Материал сапасы ұнамады', 'Басқа себеп'];
  async function survey(user, until, kind = 'expired') {
    const never = kind === 'never', list = never ? NEVER : REASONS;
    const key = never ? `gotab_churn_never_${user.id}` : `gotab_churn_${user.id}_${until.toISOString().slice(0, 10)}`;
    const asked = store.get(key);
    if (asked === '1' || (asked && Date.now() - +asked < 14 * DAY)) return;
    const { data } = never ? await sb.from('churn_feedback').select('id').eq('kind', 'never').limit(1) : await sb.from('churn_feedback').select('id').eq('paid_until', until.toISOString()).limit(1);
    if (data?.length) { store.set(key, '1'); return; }
    addCss();
    const m = document.createElement('div'); m.className = 'rt-modal';
    m.innerHTML = `<div class="rt-box" role="dialog" aria-modal="true"><h3>Бір сұрақ 🙏</h3><p>${never ? 'GoTAB-қа тіркелгеніңізге рахмет! Неге әлі жазылмадыңыз? Шын жауабыңыз сайтты сізге ыңғайлы етуге көмектеседі.' : `Жазылымыңыз ${kkDate(until)} аяқталды. Неге жалғастырмадыңыз? Жауабыңыз сайтты жақсартуға көмектеседі.`}</p>
      <div class="rt-opts">${list.map((r, i) => `<label><input type="radio" name="rt" value="${i}"> ${r}</label>`).join('')}</div>
      <textarea maxlength="1000" placeholder="Қаласаңыз, толығырақ жазыңыз (міндетті емес)"></textarea>
      <div class="rt-act"><button type="button" class="no">Кейін</button><button type="button" class="go" disabled>Жіберу</button></div></div>`;
    const go = m.querySelector('.go');
    m.querySelectorAll('input').forEach(i => i.onchange = () => { go.disabled = false; });
    m.querySelector('.no').onclick = () => { store.set(key, String(Date.now())); m.remove(); };
    go.onclick = async () => {
      go.disabled = true;
      const reason = list[+m.querySelector('input:checked').value];
      const { error } = await sb.from('churn_feedback').insert({ reason, kind, comment: m.querySelector('textarea').value.trim(), paid_until: never ? null : until.toISOString() });
      if (error) { go.disabled = false; alert('Жіберілмеді. Қайта көріңіз.'); return; }
      store.set(key, '1');
      m.querySelector('.rt-box').innerHTML = `<h3>Рахмет! 💙</h3><p>${never ? 'Жауабыңыз жетті. Басты беттегі «🎁 Тегін сабақты» толық жүктеп, сынап көріңіз. Сұрағыңыз болса, WhatsApp-қа жазыңыз.' : 'Жауабыңыз жетті. Қайта жалғастырғыңыз келсе — ұзартушыларға арнайы баға: <b>6 ай 22 000 ₸</b> немесе <b>1 ай + 3 күн сыйлық</b>.'}</p><div class="rt-act"><button type="button" class="no">Жабу</button>${never ? '' : '<button type="button" class="go">Жазылымды жаңарту</button>'}</div>`;
      m.querySelector('.no').onclick = () => m.remove();
      const again = m.querySelector('.go'); if (again) again.onclick = () => { m.remove(); renew(); };
    };
    document.body.append(m);
  }

  async function start() {
    for (let i = 0; i < 40 && !(typeof sb !== 'undefined' ? sb : window.sb)?.rpc; i++) await new Promise(r => setTimeout(r, 150));
    if (!(typeof sb !== 'undefined' ? sb : window.sb)?.auth) return;
    const { data: { session } = {} } = await sb.auth.getSession();
    const user = session?.user;
    if (!user || user.email === (typeof ADMIN_EMAIL !== 'undefined' ? ADMIN_EMAIL : window.ADMIN_EMAIL)) return;
    const { data, error } = await sb.rpc('check_my_subscription');
    const row = Array.isArray(data) ? data[0] : data;
    if (error) return;
    // signed up and never subscribed: ask why while they are looking around, after about a minute on the site
    // (the time adds up across pages; asked once, again after 14 days if put off)
    if (!row?.is_paid) {
      const tkey = `gotab_browse_${user.id}`, NEED = 60;
      const tick = setInterval(() => {
        if (document.hidden || document.querySelector('.rt-modal, .modal.open, .gift-modal, .lr-modal')) return;
        const t = (+store.get(tkey) || 0) + 5; store.set(tkey, String(t));
        if (t >= NEED) { clearInterval(tick); survey(user, new Date(), 'never'); }
      }, 5000);
      return;
    }
    if (!row.paid_until) return;
    const until = new Date(row.paid_until), left = until - Date.now();
    if (left > 0 && left <= 5 * DAY) banner(until);
    // the question is asked once, on the main page, within 60 days after the end
    if (left <= 0 && -left < 60 * DAY && page === 'dashboard.html') survey(user, until);
    if (new URLSearchParams(location.search).get('renew') === '1' && typeof window.openModal === 'function') renew();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
