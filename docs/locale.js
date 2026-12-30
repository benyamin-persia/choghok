// Shared by the landing page and web app. Only an explicit UI choice is stored.
window.choghokLocale = (() => {
  const labels = {en:'Automatic', fa:'خودکار', ar:'تلقائي', ru:'Автоматически', tr:'Otomatik'};
  const supported = code => Object.hasOwn(labels, code);
  const key = 'choghok-ui-language';
  function remember(code) {
    try {
      if (code === 'auto') localStorage.removeItem(key);
      else if (supported(code)) localStorage.setItem(key, code);
      return true;
    } catch { return false; }
  }

  // A physical key map can be ambiguous or ASCII-only even on a multilingual
  // device. Use distinctive letters only. Never inspect typed text or key events.
  async function keyboardLanguage() {
    try {
      if (!navigator.keyboard?.getLayoutMap) return;
      const map = await navigator.keyboard.getLayoutMap();
      const letters = Array.from(map.values()).join('').toLowerCase();
      if (/[پچگژ]/.test(letters) && /[یک]/.test(letters)) return 'fa';
      if (/[ضة]/.test(letters) && /[يك]/.test(letters)) return 'ar';
      if (letters.includes('ы') && /[ъэё]/.test(letters)) return 'ru';
      if (letters.includes('ğ') && /[şı]/.test(letters)) return 'tr';
    } catch { /* Layout information isn't available in every browser. */ }
  }
  async function detect() {
    const layout = await Promise.race([
      keyboardLanguage(), new Promise(resolve => setTimeout(resolve, 120))
    ]);
    const preferred = navigator.languages?.length ? navigator.languages : [navigator.language];
    return layout || preferred.map(tag => tag.toLowerCase().split(/[-_]/)[0]).find(supported) || 'en';
  }

  const current = document.documentElement.lang;
  const menu = document.querySelector('.languages div');
  if (menu) {
    const auto = document.createElement('a');
    auto.textContent = labels[current];
    auto.href = './';
    menu.append(auto);
    menu.addEventListener('click', event => {
      const link = event.target.closest('a');
      if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const saved = remember(link.hreflang || 'auto');
      if (!saved && link.hreflang === 'en') link.href = './?lang=en';
    });
  }
  async function redirect() {
    // Keep shared links to specific translations intact, including deep links.
    if (current !== 'en' || document.documentElement.hasAttribute('data-choghoki')) return false;
    const params = new URLSearchParams(location.search);
    const requested = params.get('lang') || (!menu && params.get('speech'));
    let code = requested;
    if (!supported(code)) {
      try { code = localStorage.getItem(key); } catch {}
      if (!supported(code)) code = await detect();
    }
    if (code === current) return false;
    location.replace(code + '.html' + location.search + location.hash);
    return true;
  }
  return {labels, detect, remember, redirecting:redirect()};
})();
