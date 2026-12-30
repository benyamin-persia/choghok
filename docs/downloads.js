// Release assets are attachments. Keep redirects and error pages out of
// the current tab and leave the actual transfer to the browser.
(() => {
  const linux = document.getElementById('linux-download');
  const opener = document.querySelector('a[href$="#linux-download"]');
  if (opener && linux?.showModal) {
    opener.onclick = event => {
      event.preventDefault();
      linux.showModal();
    };
    if (!('closedBy' in linux)) linux.onclick = e => { if (e.target === linux) linux.close(); };
  }
  const pending = new Map();
  document.addEventListener('click', event => {
    const link = event.target.closest('a[download]');
    if (!link || event.defaultPrevented || event.button !== 0 ||
        !link.href.startsWith('https://github.com/ohmydevops/choghok/releases/download/')) return;
    event.preventDefault();
    const url = link.href;
    if (pending.has(url)) return;
    // The attachment itself has no load event. A same-origin wrapper waits
    // for the nested navigation to resolve (download handoff or failure).
    const frame = document.createElement('iframe');
    frame.hidden = true;
    frame.title = link.textContent.trim();
    const child = document.createElement('iframe');
    child.referrerPolicy = 'no-referrer';
    child.src = url;
    function refresh() {
      const waiting = pending.has(link.href);
      link.classList.toggle('download-pending',waiting);
      if (waiting) link.setAttribute('aria-busy','true');
      else link.removeAttribute('aria-busy');
    }
    const observer = new MutationObserver(refresh);
    function release() {
      clearTimeout(watchdog);
      observer.disconnect();
      pending.delete(url);
      refresh();
      frame.onload = frame.onerror = null;
      // Let the browser finish handing off the attachment before cleanup.
      setTimeout(() => frame.remove(), 10000);
    }
    pending.set(url,frame);
    observer.observe(link,{attributes:true,attributeFilter:['href']});
    refresh();
    // Recover if the network stalls or the browser never settles the frame.
    const watchdog = setTimeout(release,90000);
    frame.onload = frame.onerror = release;
    frame.srcdoc = child.outerHTML;
    document.body.append(frame);
  });
})();
