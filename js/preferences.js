// Apply saved choices before the first paint. Storage is optional.
(() => {
  const key = 'myweb.preferences.v1';
  const system = matchMedia('(prefers-reduced-motion: reduce)');
  const defaults = { palette:'ocean', type:'modern', scale:'normal', animation:'system', interaction:'full' };
  const choices = {
    palette:['Ocean','Forest','Orchid','Amber'],
    type:['Modern','Serif','Mono'],
    scale:['Normal','Large'],
    animation:['System','Off'],
    interaction:['Full','Quiet']
  };
  let state = {...defaults};
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    for (const name in choices) {
      if (choices[name].some(label=>label.toLowerCase()===saved?.[name])) state[name]=saved[name];
    }
  } catch {}
  function apply() {
    const motion = state.animation==='system' && !system.matches;
    window.preferences = {motion, quiet:state.interaction==='quiet'};
    Object.assign(document.documentElement.dataset,state,{effects:motion?'on':'off'});
    document.dispatchEvent(new Event('preferenceschange'));
  }
  apply();
  system.addEventListener('change',apply);
  document.addEventListener('DOMContentLoaded',()=>{
    const nav = document.querySelector('.site-nav');
    const button = document.createElement('button');
    button.className='preferences-open';
    button.type='button';
    button.title='Display settings';
    button.setAttribute('aria-label', button.title);
    button.setAttribute('aria-haspopup','dialog');
    button.innerHTML='<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M3 7h4m5 0h9M3 17h9m5 0h4"/><circle cx="9.5" cy="7" r="2.5"/><circle cx="14.5" cy="17" r="2.5"/></svg>';
    nav.append(button);
    const panel = document.createElement('dialog');
    panel.className='preferences';
    panel.setAttribute('aria-labelledby','preferences-title');
    const names = {palette:'Color',type:'Font',scale:'Text size',animation:'Animation',interaction:'Pointer effects'};
    panel.innerHTML = `<form method="dialog">
      <header><h2 id="preferences-title">Display settings</h2><button aria-label="Close settings" autofocus>×</button></header>
      ${Object.entries(choices).map(([key,labels])=>`<fieldset><legend>${names[key]}</legend><div>${labels.map(label=>
        `<label><input type="radio" name="${key}" value="${label.toLowerCase()}"><span>${label}</span></label>`).join('')}</div></fieldset>${key==='animation'?'<p>System follows your device’s motion preference.</p>':''}`).join('')}
      <p>Quiet turns off pointer tracking and hover movement.</p>
      <footer><button type="button" class="restore">Reset</button><button class="done">Done</button></footer>
      <p role="status"></p>
    </form>`;
    document.body.append(panel);
    const form = panel.querySelector('form');
    function updateControls() {
      for(const name in state) form.elements.namedItem(name).value=state[name];
    }
    function save() {
      apply();
      const status = panel.querySelector('[role=status]');
      try {
        localStorage.setItem(key,JSON.stringify(state));
        status.textContent='Saved in this browser.';
      } catch { status.textContent='Storage unavailable. Changes apply to this page only.'; }
    }
    button.onclick=()=>{
      if(nav.querySelector('.is-open')) nav.querySelector('.nav-toggle').click();
      updateControls();
      panel.showModal();
    };
    form.onchange=event=>{
      state[event.target.name]=event.target.value;
      save();
    };
    panel.querySelector('.restore').onclick=()=>{
      state={...defaults};
      updateControls();
      save();
    };
    panel.onclick=event=>{ if(event.target===panel) panel.close(); };
    const contact=document.querySelector('.contact-panel a[href^="mailto:"]');
    if (contact && navigator.clipboard) {
      const group=document.createElement('div');
      group.className='email-actions';
      contact.replaceWith(group);
      const copy=document.createElement('button');
      copy.textContent='Copy email';
      copy.setAttribute('aria-live','polite');
      group.append(contact,copy);
      copy.onclick=async()=>{
        try {
          await navigator.clipboard.writeText(contact.textContent.trim());
          copy.textContent='Copied!';
          setTimeout(()=>copy.textContent='Copy email',2200);
        } catch { copy.textContent='Select the address to copy it'; }
      };
    }
  });
})();
