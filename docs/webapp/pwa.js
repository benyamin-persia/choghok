(() => {
  const installed = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  const sw = navigator.serviceWorker;
  const supported = !!sw && !!window.caches && window.isSecureContext && engineSupported;
  const help = document.createElement('button');
  help.id = 'appHelp';
  help.type = 'button';
  help.setAttribute('aria-haspopup','dialog');
  help.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 4.5 2.6Q12 12.4 12 14m0 2.8v.1"/></svg><span></span>';
  $('language').before(help);
  const panel = document.createElement('dialog');
  panel.id = 'appGuide';
  panel.setAttribute('aria-labelledby','guideTitle');
  panel.innerHTML = `
    <div class="guideHead"><h2 id="guideTitle" data-label="title"></h2><button autofocus type="button">×</button></div>
    <a id="iosInstall" data-label="install" target="_blank" rel="noopener"></a>
    <h3 data-label="offline"></h3>
    <p id="offlineInfo" role="status"></p>
    <button id="saveAgain" type="button" data-label="retry" hidden></button>
    <h3 data-label="mic"></h3>
    <p data-label="allow"></p>
    <p data-label="blocked"></p>
    <p data-label="file"></p>
    <h3 data-label="update"></h3>
    <p data-label="auto"></p>
    <p id="updateInfo" role="status"></p>
    <button id="checkUpdate" type="button"></button>`;
  document.body.append(panel);
  const close = panel.querySelector('button');
  const checkButton = $('checkUpdate');
  const retry = $('saveAgain');
  const labels = () => pwaLabels[locale] || pwaLabels.en;
  let shell = supported ? 'saving' : 'unavailable';
  let registration, checking = false, applying = false, changed = false;
  let update = '', lastCheck = 0, lastLocale;
  const interval = 30*60*1000;
  const canReload = () => languagesReady && !busy && !transfer && !output.value &&
    !document.hidden && document.activeElement!==output;
  function offlineState(model) {
    if (!supported) return 'unavailable';
    if (model && !model.saved) return 'unsaved';
    if (shell!=='ready') return shell;
    return model ? 'ready' : 'need';
  }
  function modelStatus(model) {
    if (!engineSupported) return labels().unavailable;
    if (!model) return navigator.onLine ? '' : labels().need;
    const state = offlineState(model);
    return (state==='ready'?'✓ ':'')+labels()[state];
  }
  function render() {
    const l = labels();
    if (lastLocale!==locale) {
      lastLocale = locale;
      help.lastElementChild.textContent = l.help;
      help.title = l.title;
      help.setAttribute('aria-label',l.title);
      close.setAttribute('aria-label',l.close);
      for (const el of panel.querySelectorAll('[data-label]')) el.textContent = l[el.dataset.label];
      $('iosInstall').hidden = !!installed;
      $('iosInstall').href = 'ios-'+locale+'.html';
    }
    const state = offlineState(prepared);
    $('offlineInfo').textContent = (state==='ready'?'✓ ':'')+l[state];
    retry.hidden = state!=='failed' && state!=='unsaved';
    retry.disabled = busy || checking;
    const waiting = !!registration?.waiting || changed;
    help.classList.toggle('notice',waiting || state==='failed' || state==='unsaved');
    $('updateInfo').textContent = l[!supported?'unavailable':update] || '';
    checkButton.hidden = !supported;
    checkButton.disabled = checking || applying || !!registration?.installing || (waiting && !canReload());
    checkButton.textContent = waiting ? l.apply : l.check;
  }
  function setShell(state) {
    shell = state;
    if ($('status').dataset.model && !busy) showModelState();
    render();
  }
  function showGuide() {
    dismissTip();
    render();
    panel.showModal();
    panel.scrollTop = 0;
  }
  help.onclick = showGuide;
  close.onclick = () => panel.close();
  panel.onclick = event => {
    if (event.target!==panel) return;
    const r = panel.getBoundingClientRect();
    if (event.clientX<r.left || event.clientX>r.right || event.clientY<r.top || event.clientY>r.bottom) panel.close();
  };
  function reload() {
    if (!canReload()) {
      update = 'pending';
      render();
      return;
    }
    // Keep only a notification flag. Transcripts never enter persistent storage.
    try { sessionStorage.setItem('choghok-updated','1'); } catch {}
    location.reload();
  }
  function apply() {
    if (changed) return reload();
    if (!registration?.waiting || applying) return;
    update = 'pending';
    if (canReload()) {
      applying = true;
      registration.waiting.postMessage('APPLY');
    }
    render();
  }
  function refresh() {
    render();
    if ((registration?.waiting || changed) && update!=='others' && canReload()) apply();
  }
  window.choghokPwa = {modelStatus,refresh,micHelp:showGuide};
  output.addEventListener('input',refresh);
  output.addEventListener('blur',refresh);
  function observeInstall() {
    const worker = registration.installing;
    if (!worker) return;
    if (registration.active) update = 'downloading';
    render();
    worker.addEventListener('statechange',()=>{
      if (worker.state==='installed' && registration.active) apply();
      if (worker.state==='redundant' && !registration.waiting && worker!==registration.active) {
        update = 'error';
        if (!registration.active) setShell('failed');
      }
      render();
    });
  }
  async function check(manual=false) {
    if (!supported || checking || applying) return;
    if (registration?.waiting || changed) return apply();
    checking = true;
    lastCheck = Date.now();
    if (manual) update = 'checking';
    render();
    try {
      if (registration && !registration.active && !registration.installing && !registration.waiting) registration=null;
      if (!registration) {
        registration = await sw.getRegistration('./');
        if (!registration || registration.scope!==new URL('./',location.href).href ||
            (!registration.active && !registration.installing && !registration.waiting)) {
          update = '';
          setShell('saving');
          registration = await sw.register('sw.js',{scope:'./',updateViaCache:'none'});
        }
        registration.addEventListener('updatefound',observeInstall);
        observeInstall();
      }
      registration.active?.postMessage('STATUS');
      if (registration.waiting) return apply();
      if (registration.installing || !registration.active) return;
      if (!navigator.onLine) { update='offlineCheck'; return; }
      await registration.update();
      if (registration.waiting) apply();
      else if (!registration.installing && !applying && update!=='updated') update='current';
    } catch {
      update = navigator.onLine ? 'error' : 'offlineCheck';
      if (!registration?.active) {
        registration = null;
        setShell('failed');
      }
    } finally {
      checking = false;
      render();
    }
  }
  retry.onclick = async () => {
    retry.disabled = true;
    if (prepared && !prepared.saved) await storeModel(selectedPack());
    if (shell!=='ready') await check();
    setShell(shell);
  };
  checkButton.onclick = () => check(true);
  render();
  if (!supported) return;
  let controller = sw.controller;
  sw.addEventListener('controllerchange',()=>{
    const first = !controller;
    controller = sw.controller;
    if (first && !applying) { controller?.postMessage('STATUS'); return; }
    applying = false;
    changed = true;
    reload();
  });
  sw.addEventListener('message',({data})=>{
    if (data?.type==='READY') {
      if (shell==='saving' && !update) update='current';
      setShell('ready');
      if (installed) navigator.storage?.persist?.().catch(()=>{});
    }
    if (data?.type==='UNAVAILABLE') setShell('failed');
    if (data?.type==='OTHER_WINDOWS') {
      applying = false;
      update = 'others';
      render();
    }
  });
  try {
    if (sessionStorage.getItem('choghok-updated')) {
      sessionStorage.removeItem('choghok-updated');
      update = 'updated';
      const notice = document.createElement('p');
      notice.id = 'updatedNotice';
      notice.setAttribute('role','status');
      document.body.append(notice);
      notice.textContent = labels().updated;
      setTimeout(()=>notice.remove(),4000);
    }
  } catch {}
  window.addEventListener('online',()=>check());
  window.addEventListener('offline',()=>{update='offlineCheck';setShell(shell)});
  document.addEventListener('visibilitychange',()=>{
    if (document.hidden) return;
    if (registration?.waiting || changed) apply();
    else if (Date.now()-lastCheck>interval) check();
  });
  setInterval(()=>{if (!document.hidden && navigator.onLine) check()},interval);
  check();
})();
