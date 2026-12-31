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
    const addLink=()=>{
      const form=document.querySelector('.preferences form');
      if(!form) return;
      const link=document.createElement('a');
      link.dataset.devLink='';
      link.href=data.editor+'/'+page;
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
