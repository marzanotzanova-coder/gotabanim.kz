// Subscription plans on every payment card: 1 month / 6 months / 1 year, plus a no-refund warning
(function () {
  const gradeCheckout = true;
  const GRADE = { id: 'grade', months: 1, price: 2990, label: '1 сынып · 1 ай', subjects: 'Алгебра+геометрия немесе математика' };
  const planId = p => String(p.id || p.months);
  const isMath = new URLSearchParams(location.search).get('subject') !== 'informatics';
  const choices = plans => gradeCheckout && isMath ? [plans[0], GRADE, ...plans.slice(1)] : plans;
  let selectedGrade = 0, gradeSending = false;
  const BASE = [
    { months: 1, price: 4990, label: '1 ай' },
    { months: 6, price: 25000, label: '6 ай' },
    { months: 12, price: 45000, label: '1 жыл', best: true }];
  // a teacher who has (or had) a subscription renews: 6 months for 22 000 ₸, 1 month with 3 bonus days (the server marks the request and grants the bonus)
  const RENEW = [
    { months: 1, price: 4990, label: '1 ай', bonus: '+3 күн сыйлық' },
    { months: 6, price: 22000, label: '6 ай', old: 25000 },
    { months: 12, price: 45000, label: '1 жыл', best: true }];
  let PLANS = choices(BASE), renewal = false;
  const money = n => n.toLocaleString('ru-RU').replace(/ |,/g, ' ') + ' ₸';
  let chosen = PLANS[0];
  window.PAY_PLANS = PLANS;
  window.payPlan = () => chosen;
  window.GoTABSendGradeReceipt = async function () {
    if (chosen !== GRADE) return false;
    if (gradeSending) return true;
    if (selectedGrade < 5 || selectedGrade > 11) { alert('Алдымен сыныпты таңдаңыз.'); return true; }
    const grade = selectedGrade;
    gradeSending = true;
    const popup = window.open('about:blank', '_blank');
    if (popup) popup.opener = null;
    try {
      const {data,error}=await sb.rpc('request_teacher_grade',{p_grade:grade});
      if (error || !data) throw new Error('Order was not recorded');
      const message = `Сәлеметсіз бе! GoTAB-та ${grade}-сыныпқа арналған «1 сынып» пакетіне 2 990 ₸ төледім. Чегін жіберемін. Сұраныс: ${data}`;
      const url='https://wa.me/77055894347?text='+encodeURIComponent(message);
      if (popup) popup.location.replace(url); else location.assign(url);
    } catch (_) { popup?.close(); alert('Сұраныс сақталмады. Қайта көріңіз.'); } finally { gradeSending = false; }
    return true;
  };
  window.payPlanText = () => `${renewal ? 'Жазылымды ұзарту. ' : ''}Тариф: ${chosen.label} — ${money(chosen.price)}${chosen.bonus ? ' (' + chosen.bonus + ')' : ''}`;

  const CSS = `.pp-tabs.pp-grade-tabs{grid-template-columns:repeat(2,minmax(0,1fr))}.pp-grade-picker[hidden]{display:none}.pp-grade-picker,.pp-shared{background:#eff6ff;color:#1e3a8a;border-radius:10px;padding:10px;margin:10px 0;text-align:left;font-size:13px;line-height:1.45}.pp-grade-picker select{width:100%;min-height:44px;margin-top:6px;font:inherit}.pp-tab[data-m=grade].on{border-color:#2563eb;background:#eff6ff}.pp-card[data-grade-needed] .payment-info,.pp-card[data-grade-needed] .pay-wall-info{display:none}.pp-tab[data-m=grade] span:first-of-type{font-size:10px}
@property --pp-a{syntax:'<angle>';inherits:false;initial-value:0deg}
.pp-renew{margin:0 0 6px;text-align:center;font-size:12.5px;font-weight:800;color:#047857}.pp-tab s{display:block;font-size:10px;color:#94a3b8;font-weight:600}.pp-tab em{display:block;font-style:normal;font-size:10px;font-weight:900;color:#059669;margin-top:1px}
.pp-warn{display:flex;align-items:center;justify-content:center;gap:6px;margin:0 0 12px;padding:0 36px;color:#dc2626;font-size:12px;font-weight:700;line-height:1.35;text-align:center}
.pp-warn svg{width:14px;height:14px;flex-shrink:0}
.pp-tabs{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:12px 0}
.pp-tab{position:relative;padding:10px 4px 8px;border-radius:14px;border:1.5px solid #e2e8f0;background:#fff;cursor:pointer;font-family:inherit;color:#0f172a;min-height:58px;transition:transform .2s,box-shadow .2s}
.pp-tab:hover{transform:translateY(-2px)}
.pp-tab b{display:block;font-size:14px;font-weight:800}.pp-tab span{display:block;font-size:11px;font-weight:700;color:#64748b;margin-top:2px}
/* 1 month: calm */
.pp-tab[data-m="1"].on{border-color:#1a56db;background:rgba(26,86,219,.07);box-shadow:0 4px 12px rgba(26,86,219,.15)}.pp-tab[data-m="1"].on b{color:#1a56db}
/* 6 months: violet-pink running border with a soft glow */
.pp-tab[data-m="6"]{border:2px solid transparent;background:linear-gradient(#fff,#fdf4ff) padding-box,conic-gradient(from var(--pp-a),#8b5cf6,#ec4899,#6366f1,#d946ef,#8b5cf6) border-box;animation:pp-spin 4s linear infinite,pp-glow6 2.2s ease-in-out infinite alternate}
.pp-tab[data-m="6"] b{background:linear-gradient(90deg,#7c3aed,#db2777);-webkit-background-clip:text;background-clip:text;color:transparent}
.pp-tab[data-m="6"].on{background:linear-gradient(135deg,#f5f3ff,#fce7f3) padding-box,conic-gradient(from var(--pp-a),#8b5cf6,#ec4899,#6366f1,#d946ef,#8b5cf6) border-box}
/* 1 year: rainbow-gold running border, the brightest glow and a shine */
.pp-tab[data-m="12"]{border:2px solid transparent;background:linear-gradient(110deg,transparent 35%,rgba(221,214,254,.9) 50%,transparent 65%) padding-box,linear-gradient(#f8faff,#f3efff) padding-box,conic-gradient(from var(--pp-a),#3b82f6,#8b5cf6,#60a5fa,#a855f7,#2563eb,#3b82f6) border-box;background-size:250% 100%,100% 100%,100% 100%;animation:pp-spin 2.6s linear infinite,pp-glow12 1.8s ease-in-out infinite alternate,pp-sweep 3.2s ease-in-out infinite}
.pp-tab[data-m="12"] b{background:linear-gradient(90deg,#2563eb,#7c3aed,#4f46e5,#2563eb);background-size:200% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:pp-text 3s linear infinite}
.pp-tab[data-m="12"] span{color:#6d28d9}
.pp-tab[data-m="12"].on{background:linear-gradient(110deg,transparent 35%,rgba(255,255,255,.95) 50%,transparent 65%) padding-box,linear-gradient(135deg,#dbeafe,#e0e7ff 50%,#ede9fe) padding-box,conic-gradient(from var(--pp-a),#3b82f6,#8b5cf6,#60a5fa,#a855f7,#2563eb,#3b82f6) border-box;background-size:250% 100%,100% 100%,100% 100%}
.pp-tab.on{transform:translateY(-2px) scale(1.03)}
.pp-tab i{position:absolute;top:-10px;left:50%;transform:translateX(-50%);font-style:normal;font-size:9.5px;font-weight:900;letter-spacing:.3px;background:linear-gradient(90deg,#2563eb,#7c3aed,#3b82f6,#2563eb);background-size:200% 100%;color:#fff;border-radius:99px;padding:2px 8px;white-space:nowrap;animation:pp-badge 1.6s ease-in-out infinite alternate,pp-text 3s linear infinite}
/* the big price follows the chosen plan */
[data-pp] .pp-amount{transition:color .3s}
[data-pp][data-plan="6"]{box-shadow:0 0 0 1.5px rgba(168,85,247,.35),0 0 22px rgba(236,72,153,.18)}
[data-pp][data-plan="6"] .pp-amount{background:linear-gradient(90deg,#7c3aed,#db2777);-webkit-background-clip:text;background-clip:text;color:transparent}
[data-pp][data-plan="12"]{box-shadow:0 0 0 1.5px rgba(124,58,237,.45),0 0 28px rgba(59,130,246,.3)}
[data-pp][data-plan="12"] .pp-amount{background:linear-gradient(90deg,#2563eb,#7c3aed,#4f46e5,#9333ea,#2563eb);background-size:200% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:pp-text 3s linear infinite;filter:drop-shadow(0 0 10px rgba(124,58,237,.35))}
/* the WhatsApp receipt button: running light border, shine and a soft green glow */
button.btn-whatsapp{position:relative;overflow:hidden;border:2px solid transparent;background:linear-gradient(135deg,#25d366,#16a34a) padding-box,conic-gradient(from var(--pp-a),#dcfce7,#22c55e,#fef08a,#4ade80,#dcfce7) border-box;animation:pp-spin 3s linear infinite,pp-wa 1.8s ease-in-out infinite alternate;transition:transform .2s}
button.btn-whatsapp::after{content:'';position:absolute;inset:0;background:linear-gradient(110deg,transparent 35%,rgba(255,255,255,.5) 50%,transparent 65%);transform:translateX(-120%);animation:pp-shine 2.8s ease-in-out infinite;pointer-events:none}
button.btn-whatsapp:hover{opacity:1;transform:translateY(-2px)}
button.btn-whatsapp:disabled{animation:none;box-shadow:none}button.btn-whatsapp:disabled::after{display:none}
/* the whole payment card: running light border in the chosen plan's colours */
.pp-card{border:3px solid transparent!important;background:linear-gradient(#fff,#fff) padding-box,conic-gradient(from var(--pp-a),var(--pp-c1),var(--pp-c2),var(--pp-c3),var(--pp-c4),var(--pp-c1)) border-box!important;animation:pp-spin 4s linear infinite,pp-cardglow 2s ease-in-out infinite alternate;--pp-c1:#93c5fd;--pp-c2:#1a56db;--pp-c3:#60a5fa;--pp-c4:#2563eb;--pp-g1:rgba(26,86,219,.18);--pp-g2:rgba(26,86,219,.32)}
.pp-card[data-plan="6"]{--pp-c1:#c084fc;--pp-c2:#ec4899;--pp-c3:#6366f1;--pp-c4:#d946ef;--pp-g1:rgba(168,85,247,.25);--pp-g2:rgba(236,72,153,.4)}
.pp-card[data-plan="12"]{--pp-c1:#3b82f6;--pp-c2:#8b5cf6;--pp-c3:#60a5fa;--pp-c4:#a855f7;--pp-g1:rgba(59,130,246,.3);--pp-g2:rgba(168,85,247,.45);animation-duration:2.6s,1.6s}
@keyframes pp-cardglow{from{box-shadow:0 20px 50px rgba(15,23,42,.18),0 0 18px var(--pp-g1)}to{box-shadow:0 20px 50px rgba(15,23,42,.18),0 0 44px var(--pp-g2),0 0 90px var(--pp-g1)}}
@keyframes pp-spin{to{--pp-a:360deg}}
@keyframes pp-glow6{from{box-shadow:0 0 8px rgba(139,92,246,.25)}to{box-shadow:0 0 18px rgba(236,72,153,.45)}}
@keyframes pp-glow12{from{box-shadow:0 0 12px rgba(59,130,246,.35)}to{box-shadow:0 0 24px rgba(139,92,246,.45),0 0 40px rgba(59,130,246,.3)}}
@keyframes pp-sweep{0%,55%{background-position:120% 0,0 0,0 0}100%{background-position:-20% 0,0 0,0 0}}
@keyframes pp-badge{from{box-shadow:0 0 4px rgba(59,130,246,.5)}to{box-shadow:0 0 12px rgba(168,85,247,.7)}}
@keyframes pp-text{to{background-position:200% 0}}
@keyframes pp-wa{from{box-shadow:0 4px 14px rgba(34,197,94,.3)}to{box-shadow:0 6px 26px rgba(34,197,94,.6),0 0 0 4px rgba(34,197,94,.12)}}
@keyframes pp-shine{0%,50%{transform:translateX(-120%)}100%{transform:translateX(120%)}}
@media (prefers-reduced-motion:reduce){.pp-card,.pp-tab,.pp-tab i,[data-pp] .pp-amount,button.btn-whatsapp,button.btn-whatsapp::after{animation:none!important}}`;
  const WARN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>';

  function paint() {
    // tabs sit right before each price box
    document.querySelectorAll('[data-pp="tag"], [data-pp="wall"]').forEach(box => {
      const tabs=box.previousElementSibling;
      tabs.querySelectorAll('.pp-tab').forEach(t => {
        const active=t.dataset.m===planId(chosen);
        t.classList.toggle('on',active);
        t.setAttribute('aria-pressed',String(active));
      });
      const choice=tabs.querySelector('.pp-grade-picker');
      if(choice){choice.hidden=chosen!==GRADE;choice.querySelector('select').value=String(selectedGrade);}
      box.querySelector('.pp-amount').textContent = money(chosen.price);
      box.dataset.plan = chosen.months;
      const card = box.closest('.modal-box, .pay-wall-box'); if (card) { card.classList.add('pp-card'); card.dataset.plan = chosen.months; card.toggleAttribute('data-grade-needed',chosen===GRADE&&!selectedGrade); }
    });
  }
  // turn each price box (.price-tag on materials pages, .pay-wall-price on games/labs) into a plan picker
  window.mountPayPlans = function () {
    if (!document.getElementById('ppCss')) document.head.insertAdjacentHTML('beforeend', `<style id="ppCss">${CSS}</style>`);
    document.querySelectorAll('.price-tag:not([data-pp]), .pay-wall-price:not([data-pp])').forEach(box => {
      const wall = box.classList.contains('pay-wall-price'), amt = wall ? 'pay-wall-amount' : 'price-amount';
      box.dataset.pp = wall ? 'wall' : 'tag';
      box.insertAdjacentHTML('beforebegin', (renewal ? '<div class="pp-renew">🔁 Ұзартушыларға арнайы баға</div>' : '') + '<div class="pp-tabs">' + PLANS.map(p => `<button type="button" class="pp-tab" data-m="${planId(p)}">${p.best ? '<i>Тиімді</i>' : ''}<b>${p.label}</b>${p.subjects ? `<span>${p.subjects}</span>` : ''}${p.old ? `<s>${money(p.old)}</s>` : ''}<span>${money(p.price)}</span>${p.bonus ? `<em>${p.bonus}</em>` : ''}</button>`).join('') + '</div>');
      box.innerHTML = `<div class="${amt} pp-amount"></div>`;
      const tabs=box.previousElementSibling;
      tabs.addEventListener('click', e => { const t=e.target.closest('.pp-tab'); if(!t)return; chosen=PLANS.find(p=>planId(p)===t.dataset.m); paint(); });
      if (gradeCheckout && isMath) {
        tabs.classList.add('pp-grade-tabs');
        tabs.insertAdjacentHTML('beforeend', '<label class="pp-grade-picker" hidden style="grid-column:1/-1">Сыныпты таңдаңыз<select><option value="0">Сынып таңдалмаған</option>'+[5,6,7,8,9,10,11].map(g=>`<option value="${g}">${g}-сынып</option>`).join('')+'</select></label>');
        tabs.querySelector('select').onchange=e=>{selectedGrade=Number(e.target.value);paint();};
        box.insertAdjacentHTML('afterend','<div class="pp-shared"><strong>Барлық пакетке кіреді</strong><br>Қай пакетті алсаңыз да, сайттағы зертхана, ойындар, көрнекіліктер, викториналар және анимациялар қоса кіреді.</div>');
      }
      const card = box.closest('.modal-box, .pay-wall-box');
      if (card && !card.querySelector('.pp-warn')) { const close = card.querySelector('.modal-close, .lab-payment-close, .pay-wall-close');
        const w = `<div class="pp-warn">${WARN}Жақсылап тексеріп алыңыз! Төлем жасаған соң қайтарылмайды.</div>`;
        close ? close.insertAdjacentHTML('afterend', w) : card.insertAdjacentHTML('afterbegin', w); }
    });
    paint();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', window.mountPayPlans); else window.mountPayPlans();
  // switch the cards to renewal prices for teachers who already had a subscription
  window.GoTABSetRenewal = function (on) {
    if (renewal === !!on) return;
    renewal = !!on; PLANS = choices(renewal ? RENEW : BASE); chosen = PLANS.find(p => planId(p) === planId(chosen)) || PLANS[0];
    document.querySelectorAll('.pp-tabs, .pp-renew, .pp-shared').forEach(el => el.remove());
    document.querySelectorAll('[data-pp]').forEach(box => box.removeAttribute('data-pp'));
    window.mountPayPlans();
  };
  (async () => {
    if (new URLSearchParams(location.search).get('subject') === 'informatics') return;
    for (let i = 0; i < 40 && !(typeof sb !== 'undefined' ? sb : window.sb)?.rpc; i++) await new Promise(r => setTimeout(r, 150));
    try { const { data } = await sb.rpc('check_my_subscription'); const row = Array.isArray(data) ? data[0] : data; if (row?.is_paid) window.GoTABSetRenewal(true); } catch (_) {}
  })();
})();
