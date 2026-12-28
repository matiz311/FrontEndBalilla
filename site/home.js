// Home: the rods follow the pointer.
(() => {
  const scene = document.querySelector('.scene');
  if (!scene || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  // The mouse moves the rods from anywhere on the page, a finger only while it is on the table.
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' && !scene.contains(e.target)) return;
    scene.style.setProperty('--slide', Math.max(-1, Math.min(1, e.clientX / innerWidth * 2 - 1)).toFixed(3));
  }, {passive: true});
})();
