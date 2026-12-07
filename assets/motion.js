(() => {
  const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (preference.matches || !('IntersectionObserver' in window) || !Element.prototype.animate) return;

  const running = new Set();
  const observer = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting || preference.matches) continue;
      observer.unobserve(target);
      const animation = target.animate(
        [{ opacity: 0.72, transform: 'translateY(12px)' }, { opacity: 1, transform: 'translateY(0)' }],
        { duration: 460, easing: 'cubic-bezier(.2, .75, .3, 1)' },
      );
      running.add(animation);
      animation.onfinish = animation.oncancel = () => running.delete(animation);
    }
  }, { threshold: 0.15 });

  document.querySelectorAll('[data-reveal]').forEach((element) => observer.observe(element));
  preference.addEventListener?.('change', ({ matches }) => {
    if (!matches) return;
    observer.disconnect();
    for (const animation of running) animation.cancel();
  });
})();
