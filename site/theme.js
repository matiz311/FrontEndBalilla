// The table chosen by the visitor recolours every page. The choice stays in this browser. Loaded in <head> without
// defer, so that the page is drawn once, already in its colours.
(() => {
  const KEY = 'balilla-tavolo', TABLES = ['tavolo', 'cremisi', 'torneo', 'estate', 'faggio', 'bordeaux'], root = document.documentElement;
  let current = 'tavolo';
  try { const saved = localStorage.getItem(KEY); if (TABLES.includes(saved)) current = saved; } catch { /* storage off: the choice lasts for this page */ }

  function show(table) {
    current = table; root.dataset.table = table;
    for (const b of document.querySelectorAll('button[data-pick]')) b.setAttribute('aria-pressed', String(b.dataset.pick === table));
    const colour = getComputedStyle(root).getPropertyValue('--ground').trim();
    if (colour) document.querySelector('meta[name=theme-color]')?.setAttribute('content', colour);
  }
  root.dataset.table = current;
  document.addEventListener('DOMContentLoaded', () => {
    show(current);
    for (const b of document.querySelectorAll('button[data-pick]')) b.addEventListener('click', () => {
      show(b.dataset.pick);
      try { localStorage.setItem(KEY, current); } catch { /* as above */ }
    });
  });
})();
