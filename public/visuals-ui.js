// Көрнекіліктер: captions, stats and quick-jump chips for the sections
(() => {
  const accents = ['linear-gradient(#2563eb,#0ea5e9)', 'linear-gradient(#7c3aed,#a855f7)', 'linear-gradient(#059669,#10b981)', 'linear-gradient(#ea580c,#f59e0b)', 'linear-gradient(#db2777,#f472b6)', 'linear-gradient(#0891b2,#22d3ee)'];
  const cards = [...document.querySelectorAll('#visualsGrid > .sticker-card')];
  let total = 0;
  cards.forEach((card, i) => {
    card.style.setProperty('--vz-accent', accents[i % accents.length]);
    card.id = card.id || 'vz-' + i;
    card.querySelectorAll('.sticker-grid .sticker-item').forEach(item => {
      const img = item.querySelector('img'); total++;
      const w = +img.getAttribute('width'), h = +img.getAttribute('height');
      if (w && h) item.style.setProperty('--vz-ratio', `${w}/${h}`);
      if (!item.querySelector('.vz-cap')) { const c = document.createElement('div'); c.className = 'vz-cap'; c.textContent = (img.alt || '').replace(/^\d+-сынып · /, m => m); item.insertBefore(c, item.querySelector('.sticker-overlay')); }
    });
    if (card.querySelector(':scope > .sticker-item')) total++;
  });
  const sections = cards.filter(c => c.querySelector('.sticker-grid'));
  const stats = document.getElementById('vzStats');
  if (stats) stats.innerHTML = `<span class="vz-stat">${total} көрнекілік</span><span class="vz-stat">${sections.length + 1} бөлім</span><span class="vz-stat">5–11 сынып</span><span class="vz-stat">A4 · басып шығаруға дайын</span>`;
  const nav = document.getElementById('vzNav'); if (!nav) return;
  const chip = (text, target) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'vz-chip'; b.textContent = text;
    b.onclick = () => { nav.querySelectorAll('.vz-chip').forEach(x => x.classList.remove('on')); b.classList.add('on'); (target || document.querySelector('.visuals-page')).scrollIntoView({ behavior: 'smooth', block: 'start' }); }; nav.append(b); return b; };
  chip('Барлығы').classList.add('on');
  if (cards[0] && !cards[0].querySelector('.sticker-grid')) chip('Стикер жиынтықтары', cards[0]);
  sections.forEach(c => chip(c.querySelector('h2').textContent.trim(), c));
})();
