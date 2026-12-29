(() => {
  const prompts = {
    en: ['Search languages', 'No languages found'],
    fa: ['جست‌وجوی زبان', 'زبانی پیدا نشد'],
    ar: ['ابحث عن لغة', 'لم يتم العثور على لغة'],
    ru: ['Поиск языка', 'Языки не найдены'],
    tr: ['Dil ara', 'Dil bulunamadı']
  };
  const paths = {
    globe: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M3 12h18M12 3C7 7 7 17 12 21C17 17 17 7 12 3',
    down: 'm6 9 6 6 6-6', check: 'm4 12 5 5L20 6',
    search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6'
  };
  function icon(key) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 24 24');
    svg.setAttribute('aria-hidden','true');
    const path = document.createElementNS(svg.namespaceURI,'path');
    path.setAttribute('d',paths[key]);
    svg.append(path);
    return svg;
  }
  function make(tag, cls) {
    const el = document.createElement(tag);
    el.className = cls;
    return el;
  }
  const normalize = value => value.toLowerCase().normalize('NFKD')
    .replace(/[\p{M}\u200c]/gu,'').replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/ı/g,'i').trim();

  function enhance(select) {
    const id = select.id, speech = id === 'speech';
    const button = make('button','picker-trigger picker-'+id);
    const caption = make('bdi','picker-caption');
    const panel = make('div','picker-panel');
    const list = make('div','picker-list');
    const search = make('input','picker-query');
    const empty = make('div','picker-empty');
    const focusTarget = speech ? search : list;
    button.type = 'button';
    button.id = id+'-trigger';
    if (!speech) button.append(icon('globe'));
    button.append(caption,icon('down'));
    panel.hidden = true;
    list.id = id+'-options';
    list.setAttribute('role','listbox');
    list.tabIndex = -1;
    button.setAttribute('aria-haspopup','listbox');
    button.setAttribute('aria-controls',list.id);
    button.setAttribute('aria-expanded','false');
    if (speech) {
      const bar = make('div','picker-search');
      search.type = 'search';
      search.autocomplete = 'off';
      search.spellcheck = false;
      search.setAttribute('role','combobox');
      search.setAttribute('aria-autocomplete','list');
      search.setAttribute('aria-controls',list.id);
      search.setAttribute('aria-expanded','true');
      bar.append(icon('search'),search);
      panel.append(bar);
    }
    empty.setAttribute('role','status');
    panel.append(list,empty);
    select.after(button,panel);
    select.hidden = true;

    let rows = [], filtered = [], current;
    function position() {
      if (panel.hidden) return;
      const box = button.getBoundingClientRect(), view = window.visualViewport;
      const top = (view?.offsetTop || 0)+10, left = (view?.offsetLeft || 0)+10;
      const bottom = top+(view?.height || innerHeight)-20;
      const width = Math.min((view?.width || innerWidth)-20,speech ? Math.max(294,box.width) : 188);
      const rtl = document.documentElement.dir === 'rtl';
      const anchor = rtl === speech ? box.right-width : box.left;
      panel.style.width = width+'px';
      panel.style.left = Math.max(left,Math.min(anchor,left+(view?.width || innerWidth)-20-width))+'px';
      const above = box.top-top-7, below = bottom-box.bottom-7;
      const up = below < 272 && above > below;
      const maxHeight = Math.min(speech ? 354 : 295,bottom-top,Math.max(235,up ? above : below));
      panel.style.maxHeight = maxHeight+'px';
      const height = panel.offsetHeight;
      const y = up ? box.top-height-7 : box.bottom+7;
      panel.style.top = Math.max(top,Math.min(bottom-height,y))+'px';
    }
    function mark(row) {
      current?.classList.remove('is-current');
      current = row;
      if (!row) return focusTarget.removeAttribute('aria-activedescendant');
      row.classList.add('is-current');
      focusTarget.setAttribute('aria-activedescendant',row.id);
      const y = row.offsetTop, end = y+row.offsetHeight;
      if (y < list.scrollTop) list.scrollTop = y;
      else if (end > list.scrollTop+list.clientHeight) list.scrollTop = end-list.clientHeight;
    }
    function filter() {
      const query = normalize(search.value);
      filtered = rows.filter(row => {
        row.hidden = !row.dataset.terms.includes(query);
        return !row.hidden;
      });
      empty.hidden = !!filtered.length;
      position();
      const match = query ? filtered.find(row=>row.dataset.value===query) :
        filtered.find(row=>row.dataset.value===select.value);
      mark(match || filtered[0]);
    }
    function close(restore = false) {
      panel.hidden = true;
      button.setAttribute('aria-expanded','false');
      if (restore) button.focus({preventScroll:true});
    }
    function open() {
      if (select.disabled) return;
      search.value = '';
      panel.hidden = false;
      button.setAttribute('aria-expanded','true');
      filter();
      focusTarget.focus({preventScroll:true});
    }
    function choose(row) {
      if (!row || select.disabled) return;
      close(true);
      if (select.value === row.dataset.value) return;
      select.value = row.dataset.value;
      select.dispatchEvent(new Event('change',{bubbles:true}));
    }
    function update() {
      const lang = document.documentElement.lang;
      const [find,none] = prompts[lang] || prompts.en;
      const label = speech ? document.getElementById('label') : null;
      if (label) label.htmlFor = button.id;
      const title = label?.textContent || select.getAttribute('aria-label');
      caption.textContent = select.selectedOptions[0]?.text || '…';
      button.setAttribute('aria-label',title+' · '+caption.textContent);
      button.disabled = select.disabled;
      if (button.disabled) close();
      search.placeholder = find;
      search.setAttribute('aria-label',find);
      empty.textContent = none;
      list.setAttribute('aria-label',title);
      rows = Array.from(select.options).filter(opt=>!opt.disabled).map(opt=>{
        const row = make('div','picker-option');
        row.id = id+'-opt-'+opt.index;
        row.setAttribute('role','option');
        row.setAttribute('aria-selected',String(opt.selected));
        row.dataset.value = opt.value;
        const name = make('bdi','picker-name');
        name.textContent = opt.text;
        row.append(name);
        // The app already has the multilingual catalog in memory.
        const entry = speech && typeof packs !== 'undefined'
          ? packs.get(opt.value)?.languages.find(item=>item.code===opt.value) : null;
        row.dataset.terms = normalize([opt.text,opt.value,entry?.native,entry?.en,entry?.fa].join(' '));
        if (entry && normalize(entry.native)!==normalize(opt.text)) {
          const local = make('bdi','picker-native');
          local.textContent = entry.native;
          row.append(local);
        }
        row.append(icon('check'));
        return row;
      });
      if (speech) rows.sort((a,b)=>a.firstChild.textContent.localeCompare(b.firstChild.textContent,lang));
      list.replaceChildren(...rows);
      if (!panel.hidden) filter();
    }
    button.onclick = () => panel.hidden ? open() : close();
    button.onkeydown = e => {
      if (['ArrowDown','ArrowUp'].includes(e.key)) { e.preventDefault(); open(); }
    };
    search.oninput = filter;
    list.onclick = e => choose(e.target.closest('[role=option]'));
    panel.onkeydown = e => {
      if (e.isComposing) return;
      if (e.key === 'Tab') { close(true); return; }
      if (e.key === 'Escape') { e.preventDefault(); close(true); return; }
      if (e.key === 'Enter' || (!speech && e.key === ' ')) {
        e.preventDefault(); choose(current); return;
      }
      const index = filtered.indexOf(current);
      const target = {ArrowDown:index+1,ArrowUp:index-1,Home:0,End:filtered.length-1}[e.key];
      if (target === undefined || (speech && ['Home','End'].includes(e.key))) return;
      e.preventDefault();
      mark(filtered[Math.min(filtered.length-1,Math.max(0,target))]);
    };
    const outside = e => {
      if (!panel.hidden && !panel.contains(e.target) && !button.contains(e.target)) close();
    };
    document.addEventListener('pointerdown',outside);
    document.addEventListener('focusin',outside);
    window.addEventListener('resize',position);
    window.addEventListener('scroll',position,{passive:true});
    window.visualViewport?.addEventListener('resize',position);
    window.visualViewport?.addEventListener('scroll',position);
    select.addEventListener('change',update);
    const observer = new MutationObserver(update);
    observer.observe(select,{attributes:true,subtree:true,characterData:true,childList:true});
    observer.observe(document.documentElement,{attributes:true,attributeFilter:['lang','dir']});
    update();
  }
  for (const id of ['language','speech']) enhance(document.getElementById(id));
})();
