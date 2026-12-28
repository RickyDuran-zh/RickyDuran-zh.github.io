(() => {
  'use strict';
  const nav = document.querySelector('#site-nav');
  if (!nav) return;
  const menu = document.querySelector('#open-nav');
  const toggle = document.querySelector('#color-toggle-btn');
  const search = document.querySelector('#search-btn');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const art = document.querySelector('.home-page .mast-art');
  function open(value) {
    menu.setAttribute('aria-expanded', String(value));
    nav.classList.toggle('open', value);
  }
  document.addEventListener('click', e => open(menu.contains(e.target) && !nav.classList.contains('open')));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') open(false);
    if (search && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (!document.querySelector('.modal.show')) search.click();
      else document.getElementById('local-search-input').focus();
    }
  });
  if (document.startViewTransition) {
    toggle.addEventListener('click', e => {
      if (!e.isTrusted || motion.matches) return;
      e.stopImmediatePropagation();
      const box = toggle.getBoundingClientRect();
      const style = document.documentElement.style;
      style.setProperty('--x', box.left + box.width/2 + 'px');
      style.setProperty('--y', box.top + box.height/2 + 'px');
      document.startViewTransition(() => toggle.click());
    }, true);
  }
  let previous = scrollY, pending = false;
  function paint() {
    const y = Math.max(0, scrollY);
    nav.classList.toggle('scrolled', y > 24);
    if (Math.abs(y - previous) > 6 || y < 90) {
      nav.classList.toggle('away', y > 100 && y > previous);
      previous = y;
    }
    if (art && !motion.matches && innerWidth > 780 && y < 700) {
      art.style.transform = 'translateY(' + y * .13 + 'px)';
    }
    pending = false;
  }
  paint();
  window.addEventListener('scroll', () => {
    if (!pending) requestAnimationFrame(paint);
    pending = true;
  }, { passive:true });
  window.addEventListener('resize', () => {
    open(false);
    if (art) art.style.transform = '';
    paint();
  });
})();
