// Some Home Screen shortcuts reopen the bookmarked page instead of start_url.
if (navigator.standalone || matchMedia('(display-mode: standalone)').matches) {
  location.replace(document.querySelector('main').dataset.start);
} else {
  const button = document.querySelector('button');
  const label = button.textContent;
  let timer;
  button.onclick = async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      button.textContent = button.dataset.copied;
      clearTimeout(timer);
      timer = setTimeout(()=>button.textContent=label,2500);
    } catch {
      const field = document.querySelector('input');
      field.hidden = false;
      field.value = location.href;
      field.select();
    }
  };
}
