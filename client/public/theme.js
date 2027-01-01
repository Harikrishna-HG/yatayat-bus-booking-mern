// Runs before the page is drawn, so a dark page never flashes white. A separate file, because
// the content security policy does not allow scripts inside the page.
(function () {
  var saved = null;
  try { saved = localStorage.getItem('theme'); } catch { /* storage is switched off */ }
  var dark = saved ? saved === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
  document.documentElement.classList.toggle('dark', dark);
})();
