// Demo videos play only while they are on the screen; made still for people who asked for less motion.
(function () {
  var vids = document.querySelectorAll('.demo video');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
    vids.forEach(function (v) { v.controls = true; v.preload = 'metadata'; });
    return;
  }
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.play().catch(function () {}); } else { e.target.pause(); } });
  }, { threshold: 0.35 });
  vids.forEach(function (v) { io.observe(v); });
})();
