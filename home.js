// Directory enhancements. The hosted category pages work even without JavaScript.
(() => {
  const recent=mk('div');
  recent.className='recent';
  $('#popular').before(recent);
  function renderRecent(){
    const list=recents();
    recent.hidden=!list.length;
    recent.replaceChildren();
    if(!list.length)return;
    const title=mk('strong'),clear=mk('button');
    title.textContent='Recently used';
    clear.textContent='Clear recent';
    clear.className='link';
    clear.onclick=()=>{
      try{sessionStorage.removeItem('mmt.recent')}catch{}
      renderRecent();
      Q.focus();
    };
    recent.append(title);
    for(const [id,name] of list){
      const a=mk('a');
      a.href=href(id);
      a.textContent=name;
      recent.append(a);
    }
    recent.append(clear);
  }
  renderRecent();
  on(W,'pageshow',renderRecent);
  if(!M)on(W,'hashchange',renderRecent);
  // Honor bookmarks copied from the offline edition, including late catalog batches.
  const legacy = /^#\/([a-z0-9-]{2,48})$/.exec(location.hash);
  if (M && legacy) {
    const id = legacy[1];
    if (TM.has(id)) location.replace(href(id));
    else loadIdx().then(index => {
      if (legacy[0] === location.hash && index?.some(t => t.id === id)) location.replace(href(id));
    });
  }
  // Search the complete index, including tools outside the loaded card batches.
  GR.before(MT);
  MM.results = list => {
    MT.replaceChildren();
    MT.hidden = !list.length;
    const count = list.length + (list.length === 1 ? ' result' : ' results');
    $('#feedback').textContent = count;
    if (!list.length) return;
    EM.hidden = true;
    const more = mk('button');
    more.className = 'link';
    let offset = 0;
    function append() {
      more.remove();
      for (const item of list.slice(offset, offset + 50)) {
        const a = mk('a');
        const category = mk('small');
        a.href = href(item.id);
        category.textContent = item.category;
        a.append(icon(item.icon), item.name, category);
        MT.append(a);
      }
      offset += 50;
      if (offset < list.length) {
        more.textContent = 'Show more results (' + (list.length - offset) + ' remaining)';
        MT.append(more);
      }
    }
    more.onclick = () => {
      const start = offset;
      append();
      MT.children[start].focus();
    };
    append();
  };

  async function revealMissing() {
    try {
      while (PS.length && (!OF || [...SV].some(id => !TM.has(id)))) await nextShard();
    } catch {
      $('#feedback').classList.remove('sr-only');
      $('#feedback').textContent = 'Some tools could not load. Select Load more tools to retry.';
    }
  }

  on(FV, 'click', revealMissing);
  if (!M) {
    for (const link of D.querySelectorAll('.topics a')) {
      on(link, 'click', event => {
        event.preventDefault();
        showCol(false);
        FL.value = link.querySelector('span').textContent;
        filt();
        $('#all').focus();
        $('#all').scrollIntoView();
        revealMissing();
      });
    }
    on(FL, 'change', () => { if (FL.selectedIndex) revealMissing(); });
    // Keep the compact search bar on individual file-based tool pages.
    const search = Q.closest('.search');
    function layout() {
      if (D.body.classList.contains('editing')) {
        $('.bar').append(search);
        search.append(MT);
      } else {
        $('.welcome .wrap').append(search);
        GR.before(MT);
      }
    }
    new MutationObserver(layout).observe(D.body, { attributes: true, attributeFilter: ['class'] });
    layout();
  }
  for (const link of D.querySelectorAll('.jump a')) {
    on(link, 'click', () => showCol(false));
  }
})();
