// Match original text, including text created later by interactive panels.
// Only text nodes are updated. Published values are never parsed as markup.
(() => {
  const root=new URL('.',document.querySelector('.site-brand').href);
  const page=location.pathname.slice(root.pathname.length) || 'index.html';
  const originals=new WeakMap();
  const skip='script,style,noscript,pre,code,output,#pi-digits,#pi-result,#tool-result,.experiment svg,.dev-ui,[data-dev-link]';
  let texts={};
  function identify(node) {
    const el=node.parentElement;
    if (!el || el.closest(skip)) return;
    let item=originals.get(node);
    if (!item || node.data!==item.last) {
      const raw=node.data;
      const original=raw.trim().replace(/\s+/g,' ');
      if (!original || !/[\p{L}\p{N}]/u.test(original)) return;
      const shared=el.closest('.site-header,.site-footer,.preferences,.finder');
      const key=(shared?'shared':page)+'|'+original;
      item={raw,original,key,last:raw};
      originals.set(node,item);
    }
    return item;
  }
  function update(node) {
    const item=identify(node);
    if (!item) return;
    const value=texts[item.key];
    const next=typeof value==='string' ? item.raw.replace(item.raw.trim(),()=>value) : item.raw;
    item.last=next;
    if(node.data!==next) node.data=next;
    if(node.parentElement.matches('a.contact-address') && /^[\w.+-]+@[\w.-]+\.[a-z]{2,}$/i.test(next.trim()))
      node.parentElement.href='mailto:'+next.trim();
  }
  function walk(start,fn) {
    if(start.nodeType===3) return fn(start);
    const tree=document.createTreeWalker(start,NodeFilter.SHOW_TEXT);
    while(tree.nextNode()) fn(tree.currentNode);
  }
  function apply(next) {
    texts=next;
    walk(document,update);
  }
  function observe() {
    new MutationObserver(changes=>{
      for (const change of changes) {
        if(change.type==='characterData') update(change.target);
        else for(const child of change.addedNodes) walk(child,update);
      }
    }).observe(document.body,{subtree:true,childList:true,characterData:true});
  }
  if (document.querySelector('script[src="/js/editor.js"]')) {
    window.copyEditor={apply,walk,identify,page};
    observe();
    return;
  }
  fetch(new URL('content.json',root),{cache:'no-cache'}).then(response=>response.json()).then(data=>{
    if(Object.keys(data.texts).length) {
      apply(data.texts);
      observe();
    }
    if(!/^https:\/\/[a-z0-9-]+\.onrender\.com$/.test(data.editor)) return;
    const editorUrl=data.editor+'/'+page;
    const preference='myweb.warmEditor.v1';
    const warm=async()=>fetch(data.editor+'/health',{
      credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',
      signal:AbortSignal.timeout(75000)
    }).then(async response=>response.ok && (await response.json()).ready===true);
    if(new URLSearchParams(location.search).has('dev')) {
      try { localStorage.setItem(preference,'yes'); } catch {}
      const panel=document.createElement('dialog');
      panel.className='preferences';
      panel.setAttribute('aria-label','Dev mode');
      panel.innerHTML='<form method="dialog"><h2>Dev mode</h2><p role="status">Connecting to the editor… This can take a minute after inactivity.</p><footer><button>Cancel</button><a>Open directly ↗</a></footer></form>';
      panel.querySelector('a').href=editorUrl;
      panel.querySelector('a').style.color='var(--accent)';
      panel.onclose=()=>{ location.replace(location.pathname); };
      document.body.append(panel);
      panel.showModal();
      (async()=>{
        for(let attempt=0;attempt<3 && panel.open;attempt++) {
          try {
            if(await warm()) {
              if(panel.open) location.replace(editorUrl);
              return;
            }
          } catch(error) { if(error.name==='TimeoutError') break; }
          if(attempt<2) await new Promise(resolve=>setTimeout(resolve,5000));
        }
        panel.querySelector('p').textContent='The editor is taking longer than expected. Open it directly or try again later.';
      })();
      return;
    }
    // Only browsers that previously opened Dev mode prestart the service.
    try {
      const last=Number(sessionStorage.getItem(preference));
      if(localStorage.getItem(preference)==='yes' && document.visibilityState==='visible' && Date.now()-last>600000) {
        warm().then(ready=>{
          if(ready) sessionStorage.setItem(preference,String(Date.now()));
        }).catch(()=>{});
      }
    } catch {}
    const addLink=()=>{
      const form=document.querySelector('.preferences form');
      if(!form) return;
      const link=document.createElement('a');
      link.dataset.devLink='';
      link.href='?dev';
      link.rel='noopener noreferrer';
      link.target='_blank';
      link.textContent='Dev mode ↗';
      link.style.cssText='display:block;text-align:center;font-size:.85rem;color:var(--accent);padding:12px 0 0';
      form.append(link);
    };
    if(document.readyState==='loading' || !document.querySelector('.preferences')) document.addEventListener('DOMContentLoaded',addLink,{once:true});
    else addLink();
  }).catch(()=>{}); // Original HTML remains readable offline.
})();
