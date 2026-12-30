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
  const frames = new Map();
  document.addEventListener('click', event => {
    const link = event.target.closest('a[download]');
    if (!link || event.defaultPrevented || event.button !== 0 ||
        !link.href.startsWith('https://github.com/ohmydevops/choghok/releases/download/')) return;
    event.preventDefault();
    if (link.classList.contains('download-pending')) return;
    link.classList.add('download-pending');
    link.setAttribute('aria-busy','true');
    const url = link.href;
    let frame = frames.get(url);
    if (!frame) {
      frame = document.createElement('iframe');
      frame.hidden = true;
      frame.title = link.textContent.trim();
      frame.referrerPolicy = 'no-referrer';
      frames.set(url,frame);
      document.body.append(frame);
    }
    // Attachment responses do not fire a reliable load or completion event.
    // Indicate the handoff only, without claiming that the file was saved.
    frame.src = url;
    setTimeout(() => {
      link.classList.remove('download-pending');
      link.removeAttribute('aria-busy');
    }, 2400);
  });
})();
