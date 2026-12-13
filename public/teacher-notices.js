/* Account notices are claimed once on the server, including across devices. */
(async function teacherNotices() {
  'use strict';
  if (window.__gotabTeacherNotices) return;
  window.__gotabTeacherNotices = true;
  const page = location.pathname.split('/').pop();
  if (!['dashboard.html', 'content.html', 'visuals.html', 'games.html', 'animations.html',
    'labs.html', 'quiz-maker.html', 'quiz-play.html', 'lab-pyramid.html', 'lab-cube.html',
    'lab-polyhedra.html', 'lab-distance.html', 'lab-sqrt.html', 'space-3d.html'].includes(page)) return;

  const visible = () => document.visibilityState !== 'hidden' ? Promise.resolve() : new Promise(resolve => {
    function resume() {
      if (document.visibilityState !== 'hidden') {
        document.removeEventListener('visibilitychange', resume);
        resolve();
      }
    }
    document.addEventListener('visibilitychange', resume);
  });
  try {
    if (document.readyState === 'loading') await new Promise(resolve => document.addEventListener('DOMContentLoaded', resolve, { once: true }));
    await visible();
    const { data: { session } } = await sb.auth.getSession();
    if (!session || session.user.email === ADMIN_EMAIL) return;

    const style = document.createElement('style');
    style.textContent = `
      .gt-renewal { box-sizing:border-box; width:384px; max-width:calc(100vw - 32px); padding:0; border:1px solid #e2eaf5; border-radius:26px; background:#fff; color:#142645; box-shadow:0 24px 100px #132a4f26; font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif; text-align:center; max-height:calc(100dvh - 32px); overflow:auto; }
      .gt-renewal::backdrop { background:#14264538; backdrop-filter:blur(4px); }
      .gt-renewal[open] { animation:gt-renewal-in .28s ease-out; }
      .gt-renewal * { box-sizing:border-box; }
      .gt-renewal__body { padding:32px 28px 26px; }
      .gt-renewal__close { position:absolute; top:12px; right:12px; width:32px; height:32px; border:0; border-radius:50%; background:#f4f7fc; color:#7b8ba4; cursor:pointer; display:grid; place-items:center; }
      .gt-renewal__icon { margin:0 auto 22px; width:68px; height:68px; display:grid; place-items:center; border-radius:22px; color:#fff; background:linear-gradient(135deg,#2765ed,#14b5d5); box-shadow:0 8px 24px #2879e329; }
      .gt-renewal h2 { margin:0; font-size:23px; font-weight:750; line-height:1.3; letter-spacing:-.5px; color:#142645; }
      .gt-renewal__message { margin:12px 0 20px; font-size:15px; line-height:1.65; color:#65758e; }
      .gt-renewal__gift { display:flex; align-items:center; justify-content:center; gap:9px; width:fit-content; margin:0 auto 23px; padding:10px 16px; border:1px solid #ceeaf7; border-radius:12px; color:#1477ad; background:#eff9fe; font-size:14px; font-weight:700; }
      .gt-renewal__thanks { margin:0 0 21px; color:#8793a6; font-size:12px; line-height:1.5; }
      .gt-renewal__ok { width:100%; min-height:48px; border:0; border-radius:13px; background:linear-gradient(105deg,#2c64e8,#149fbe); color:white; font-family:inherit; font-size:15px; font-weight:700; cursor:pointer; transition:filter .15s; }
      .gt-renewal__ok:hover { filter:brightness(1.06); }
      .gt-renewal button:focus-visible { outline:3px solid #8cc8ff; outline-offset:3px; }
      @keyframes gt-renewal-in { from { opacity:0; transform:translateY(10px) scale(.98); } to { opacity:1; transform:none; } }
      @media (prefers-reduced-motion:reduce) { .gt-renewal[open] { animation:none; } }
      @media (max-width:380px) { .gt-renewal__body { padding:30px 22px 22px; } .gt-renewal h2 { font-size:22px; } }
    `;
    const dialog = document.createElement('dialog');
    dialog.className = 'gt-renewal';
    dialog.setAttribute('aria-labelledby', 'gt-renewal-title');
    dialog.setAttribute('aria-describedby', 'gt-renewal-message');
    dialog.innerHTML = `<button type="button" class="gt-renewal__close" aria-label="Жабу"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button>
      <div class="gt-renewal__body">
        <div class="gt-renewal__icon" aria-hidden="true"><svg width="35" height="35" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="12" width="22" height="6" rx="2"/><path d="M7 18v10h18V18M16 12v16"/><path d="M16 12H11a4 4 0 1 1 4-4l1 4Zm0 0h5a4 4 0 1 0-4-4l-1 4Z"/></svg></div>
        <h2 id="gt-renewal-title"></h2>
        <p id="gt-renewal-message" class="gt-renewal__message"></p>
        <div class="gt-renewal__gift"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg><span></span></div>
        <p class="gt-renewal__thanks">GoTAB-пен бірге болғаныңызға рақмет!</p>
        <button type="button" class="gt-renewal__ok" autofocus>Түсінікті</button>
      </div>`;

    // A single atomic claim prevents repeats on refresh, in another tab or on another device.
    const { data, error } = await sb.rpc('claim_teacher_notice');
    const notice = Array.isArray(data) ? data[0] : null;
    if (error || !notice) return;
    await visible();
    const { data: current } = await sb.auth.getSession();
    if (current.session?.user.id !== session.user.id) return;
    dialog.querySelector('h2').textContent = notice.title;
    dialog.querySelector('.gt-renewal__message').textContent = notice.message;
    dialog.querySelector('.gt-renewal__gift span').textContent = `+${notice.bonus_days} күн сыйлық`;
    const focused = document.activeElement;
    document.head.append(style);
    document.body.append(dialog);
    const close = () => dialog.close();
    dialog.querySelectorAll('button').forEach(button => button.addEventListener('click', close));
    const { data: { subscription } } = sb.auth.onAuthStateChange(event => {
      if (event === 'SIGNED_OUT') close();
    });
    dialog.addEventListener('close', () => {
      subscription.unsubscribe();
      dialog.remove();
      style.remove();
      if (focused?.isConnected) focused.focus();
    }, { once: true });
    dialog.showModal();
  } catch (_) {
    // An optional notice must never prevent a teacher from opening their materials.
  }
})();
