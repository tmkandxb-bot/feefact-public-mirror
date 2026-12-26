(function () {
  'use strict';
  var bar = document.getElementById('stickybar');
  if (!bar) return;
  function on() {
    var y = window.scrollY || 0;
    bar.classList.toggle('show', y > 520);
  }
  window.addEventListener('scroll', on, { passive: true });
  on();
})();
