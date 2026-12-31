// Loaded by the authenticated editor host only, never by GitHub Pages.
(() => {
  const {apply,walk,identify}=window.copyEditor;
  const style=document.createElement('link');
  style.rel='stylesheet';
  style.href='/css/editor.css';
  document.head.append(style);
  const dialog=document.createElement('dialog');
  dialog.className='dev-ui';
  dialog.setAttribute('aria-labelledby','dev-title');
  document.body.append(dialog);
  const bar=document.createElement('div');
  bar.className='dev-ui dev-bar';
  bar.innerHTML='<strong>Dev mode</strong><button id="pick">Edit text</button><button id="list">All text</button><button id="review" class="primary"></button><button id="exit">Sign out</button><p role="status"></p>';
  const control=id=>bar.querySelector('#'+id);
  const note=bar.querySelector('p');
  let baseline, draft, sha, picking=false, connected=false, target, busy=false;
  const changed=()=>[...new Set([...Object.keys(baseline),...Object.keys(draft)])].filter(k=>baseline[k]!==draft[k]);
  const original=key=>key.slice(key.indexOf('|')+1);
  async function api(endpoint,body) {
    const res=await fetch('/api/'+endpoint,body===undefined?{}:{
      method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)
    });
    if(!res.ok) throw Error(String(res.status));
    return res.json();
  }
  function open(title,html) {
    dialog.innerHTML='<h2 id="dev-title"></h2>'+html;
    dialog.querySelector('h2').textContent=title;
    if(!dialog.open) dialog.showModal();
    dialog.querySelector('input, textarea, button')?.focus();
    dialog.querySelector('.cancel')?.addEventListener('click',()=>dialog.close());
  }
  function signIn(expired=false) {
    open('Dev mode',`<form><p>${expired?'Session expired. Sign in again to keep your draft.':'Sign in to edit this portfolio.'}</p>
      <label>Editor password<input type="password" required autocomplete="current-password"></label>
      <p role="alert"></p><div class="row"><button class="primary">Sign in</button><a href="https://mape-yt.github.io/MyWeb/" style="color:#bed8ff">Public site</a></div></form>`);
    dialog.oncancel=e=>e.preventDefault();
    const form=dialog.querySelector('form');
    form.onsubmit=async e=>{
      e.preventDefault();
      const input=form.querySelector('input');
      const button=form.querySelector('button');
      button.disabled=true;
      try {
        const login=api('login',{password:input.value});
        input.value='';
        await login;
        if(!expired) await start();
        dialog.oncancel=null;
        dialog.close();
        if(expired) review();
      } catch(error) {
        form.querySelector('[role=alert]').textContent=error.message==='401'?'Incorrect password.':error.message==='429'?'Too many attempts. Wait a minute.':'Could not load the text. Check the Render service and GitHub access.';
      } finally { button.disabled=false; }
    };
  }
  function selectMode(enabled) {
    picking=enabled;
    target?.classList.remove('dev-target');
    control('pick').textContent=enabled?'Browse':'Edit text';
    control('pick').setAttribute('aria-pressed',String(enabled));
    note.textContent=enabled?'Select words on the page. Switch to Browse to use links and tabs.':'';
  }
  function refresh() {
    apply(draft);
    const count=changed().length;
    control('review').textContent=count?'Review ('+count+')':connected?'Review':'Connect site';
    control('review').disabled=connected&&!count;
  }
  function edit(key) {
    const source=original(key);
    open('Edit text',`<form><p></p><label>Text<textarea rows="6" required maxlength="12000"></textarea></label>
      <div class="row"><button type="button" class="reset">Original text</button><button type="button" class="cancel">Cancel</button><button class="primary">Apply draft</button></div></form>`);
    const form=dialog.querySelector('form');
    form.querySelector('p').textContent=key.startsWith('shared|')?'Shared across the site wherever this label appears.':'Updates matching text on this page.';
    const field=form.querySelector('textarea');
    const startingText=draft[key]??source;
    field.value=startingText;
    form.querySelector('.reset').onclick=()=>{
      field.value=startingText;
      field.setCustomValidity('');
      field.focus();
    };
    field.oninput=()=>field.setCustomValidity('');
    form.onsubmit=e=>{
      e.preventDefault();
      const value=field.value.trim();
      if(!value || (source==='sylim.cs@gmail.com' && !/^[\w.+-]+@[\w.-]+\.[a-z]{2,}$/i.test(value))) {
        field.setCustomValidity('Enter valid text or an email address.');
        field.reportValidity();
        return;
      }
      if(value===source) delete draft[key];
      else draft[key]=value;
      refresh();
      dialog.close();
    };
  }
  function keysFor(element) {
    const keys=new Set();
    walk(element,node=>{
      const item=identify(node);
      if(item) keys.add(item.key);
    });
    return [...keys];
  }
  function list(keys) {
    open('Choose text','<input type="search" placeholder="Search this page" aria-label="Search text"><div class="results"></div><div class="row"><button class="cancel">Close</button></div>');
    const input=dialog.querySelector('input');
    const results=dialog.querySelector('.results');
    input.oninput=()=>{
      results.replaceChildren();
      for(const key of keys) {
        const value=draft[key]??original(key);
        if(!value.toLowerCase().includes(input.value.toLowerCase())) continue;
        const button=document.createElement('button');
        button.textContent=value;
        button.onclick=()=>edit(key);
        results.append(button);
      }
      if(!results.childElementCount) results.textContent='No matching text.';
    };
    input.oninput();
  }
  function review() {
    const keys=changed();
    open(keys.length?'Review changes':'Connect Dev mode',`<p>${keys.length?'Publishing creates a GitHub commit. Allow a few minutes for GitHub Pages to update.':'Publish a link to this sign-in page in Display settings on the public site.'}</p>
      <div class="results"></div><p role="alert"></p><div class="row"><button class="cancel">Back</button><button class="discard">Discard draft</button><button class="primary">Publish</button></div>`);
    for(const key of keys) {
      const row=document.createElement('button');
      const before=document.createElement('del'), after=document.createElement('ins');
      before.textContent=baseline[key]??original(key);
      after.textContent=draft[key]??original(key);
      row.append(before,after);
      row.onclick=()=>edit(key);
      dialog.querySelector('.results').append(row);
    }
    const discard=dialog.querySelector('.discard');
    discard.hidden=!keys.length;
    discard.onclick=()=>{draft={...baseline}; refresh(); dialog.close();};
    dialog.querySelector('.primary').onclick=async()=>{
      if(busy) return;
      busy=true;
      dialog.oncancel=e=>e.preventDefault();
      dialog.querySelectorAll('button').forEach(b=>b.disabled=true);
      try {
        const result=await api('publish',{sha,texts:draft});
        sha=result.sha;
        baseline={...draft};
        connected=true;
        refresh();
        dialog.close();
        selectMode(false);
        note.textContent='Committed to GitHub. The public site will update after deployment.';
      } catch(error) {
        if(error.message==='401') return signIn(true);
        dialog.querySelector('[role=alert]').textContent=error.message==='409'?'A newer version exists. Copy your edits, reload, then reapply them.':'Publish failed. Your draft is still here. Check GitHub access and try again.';
      } finally {
        busy=false;
        if(!dialog.querySelector('input[type=password]')) dialog.oncancel=null;
        dialog.querySelectorAll('button').forEach(b=>b.disabled=false);
      }
    };
  }
  control('pick').onclick=()=>selectMode(!picking);
  control('list').onclick=()=>list(keysFor(document));
  control('review').onclick=review;
  control('exit').onclick=async()=>{
    if(changed().length && !confirm('Discard unpublished changes and sign out?')) return;
    try { await api('logout',{}); } catch(error) {
      if(error.message!=='401') { note.textContent='Sign out failed. Try again.'; return; }
    }
    draft=baseline;
    location.replace('https://mape-yt.github.io/MyWeb/');
  };
  function candidate(el) {
    if(!picking || el.closest('.dev-ui')) return null;
    return el.closest('h1,h2,h3,h4,h5,h6,p,li,span,small,strong,em,a,button,summary,figcaption,label,legend,b,div');
  }
  document.addEventListener('pointerover',e=>{
    target?.classList.remove('dev-target');
    target=candidate(e.target);
    target?.classList.add('dev-target');
  });
  document.addEventListener('click',e=>{
    const el=candidate(e.target);
    if(!el) return;
    const keys=keysFor(el);
    if(!keys.length) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if(keys.length===1) edit(keys[0]);
    else list(keys);
  },true);
  window.addEventListener('beforeunload',e=>{
    if(baseline && changed().length) { e.preventDefault(); e.returnValue=true; }
  });
  async function start() {
    const data=await api('content');
    sha=data.sha;
    connected=data.editor===location.origin;
    baseline=data.texts;
    draft={...baseline};
    document.body.append(bar);
    refresh();
    selectMode(true);
    if(!connected) note.textContent='Choose Connect site to add Dev mode to public Display settings.';
  }
  start().catch(()=>signIn());
})();
