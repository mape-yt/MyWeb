(() => {
  const $ = selector => document.querySelector(selector);
  const art = $('.experiment');
  const ink = '#b2ceff', mint = '#74efd2', blue = '#568bff';
  const path = (d, stroke = ink, width = 2, opacity = 1, fill = 'none') =>
    `<path d="${d}" stroke="${stroke}" stroke-width="${width}" opacity="${opacity}" fill="${fill}" stroke-linejoin="round"/>`;
  const dot = (x,y,r,color) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`;
  const label = (x,y,text) => `<text x="${x}" y="${y}" fill="${ink}" font-size="15">${text}</text>`;
  const series = (n, fn) => Array.from({length:n}, (_,i) => fn(i));
  const curve = (n, fn) => 'M' + series(n+1,i => fn(i/n).map(v => v.toFixed(2)).join(',')).join(' L');
  const { PI, sin, cos } = Math;
  if (art) {
    const slider = $('#parameter');
    let cx=240, cy=140;
    const draw = () => {
      const v = Number(slider.value);
      let output = v, image = '';
      switch (art.dataset.art) {
        case 'computer-science': {
          const bars = series(24,i => (i*13+17)%24+1);
          for (let pass=0; pass<v; pass++) {
            for (let i=0; i<23-pass; i++) {
              if (bars[i]>bars[i+1]) [bars[i],bars[i+1]]=[bars[i+1],bars[i]];
            }
          }
          image = bars.map((h,i) => path(`M${33+i*18} 248v-${h*9}`,i>=24-v?mint:blue,12)).join('');
          output = v + ' / 23';
          break;
        }
        case 'ai-ml': {
          const points = series(52,i => {
            const x=35+(i*157)%410, y=25+(i*73)%230;
            const group = x+0.42*y+70*sin(i*77)>300;
            return {x,y,group,d:Math.hypot(x-cx,y-cy)};
          }).sort((a,b)=>a.d-b.d);
          const near = points.slice(0,v);
          const votes = near.filter(p=>p.group).length;
          output = v+' · '+(votes>v/2?'Mint':'Blue')+' wins';
          image = near.map(p=>path(`M${cx} ${cy}L${p.x} ${p.y}`,ink,1.5,.7)).join('');
          image += points.map((p,i)=>dot(p.x,p.y,i<v?6:4,p.group?mint:blue)).join('');
          image += path(`M${cx} ${cy-9}l9 9-9 9-9-9Z`,'white',2,1,'#12213b');
          break;
        }
        case 'stem-mathematics':
          image = series(12,j=>path(curve(800,t=>{
            const a=t*2*PI, r=124*cos(v*a);
            return [240+r*cos(a+j*.011),140+r*sin(a+j*.011)];
          }),j===11?mint:blue,1.5,.14+j*.042)).join('');
          output = 'k = '+v+' · '+(v%2?v:v*2)+' petals';
          break;
        case 'sports': {
          const a=v*PI/180, speed=8.6;
          const height = x => 2+x*Math.tan(a)-4.905*(x/(speed*cos(a)))**2;
          const range = speed*cos(a)*(speed*sin(a)+Math.sqrt((speed*sin(a))**2+39.24))/9.81;
          const point = t => [32+47*t*range,250-40*height(t*range)];
          image = path('M20 250H460M331 250V90',ink,2,.5)+path('M303 128h28',mint,4);
          image += path(curve(120,point),blue,3)+series(13,i=>dot(...point(i/12),3,ink)).join('');
          image += dot(...point(.55),9,'#ffb879');
          output=v+'° · '+range.toFixed(2)+' m range';
          break;
        }
        case 'music':
          image = series(30,i=>path(curve(260,t=>{
            const a=t*4*PI+i*.045;
            return [18+444*t,105+i*2.4+48*(sin(a)+v/100*sin(2*a))];
          }),i===29?mint:blue,i===29?3:1,.22+i*.022)).join('');
          output=v+'%';
          break;
        case 'layers':
          image = ['Database','Server','Interface'].map((title,i)=>{
            const y=140+(1-i)*(19+v*.7);
            const edge=[blue,'#89b6ff',mint][i];
            let layer=path(`M35 ${y}l150 -47 150 47 -150 47Z`,edge,2,.97,'#152d51');
            for(let j=-2;j<=2;j++) {
              layer+=path(`M${110+j*24} ${y+23-j*7.5}l150 -47`,edge,1,.35);
            }
            return layer+path(`M335 ${y}h24`,edge)+dot(335,y,4,edge)+label(368,y+5,title);
          }).join('');
          output=v+'%';
          break;
      }
      art.querySelector('svg').innerHTML=image;
      art.querySelector('output').textContent=output;
      slider.setAttribute('aria-valuetext',String(output));
    };
    if (art.dataset.art === 'ai-ml') {
      const plot = art.querySelector('svg');
      plot.setAttribute('tabindex','0');
      plot.setAttribute('aria-label','Move the test point with the arrow keys');
      const move = (x,y) => {
        cx = Math.max(12,Math.min(468,x));
        cy = Math.max(12,Math.min(268,y));
        draw();
      };
      plot.addEventListener('click',event=>{
        const point = new DOMPoint(event.clientX,event.clientY).matrixTransform(plot.getScreenCTM().inverse());
        move(point.x,point.y);
      });
      plot.addEventListener('keydown',event=>{
        const delta = {ArrowLeft:[-12,0],ArrowRight:[12,0],ArrowUp:[0,-12],ArrowDown:[0,12]}[event.key];
        if (!delta) return;
        event.preventDefault();
        move(cx+delta[0],cy+delta[1]);
      });
    }
    slider.addEventListener('input',draw);
    draw();
  }

  // Draw miniature signatures for the same five subjects on the landing page.
  document.querySelectorAll('.interest-row, .lab-interest-card').forEach(link=>{
    const id=link.getAttribute('href').split('/').pop().split('.')[0];
    let lines='';
    if (id==='computer-science') lines=series(9,i=>path(`M${6+i*7} 43v-${9+(i*13)%32}`,i>5?mint:ink,4)).join('');
    else if(id==='ai-ml') {
      for(const y of [9,25,41]) for(const z of [15,35])
        lines+=path(`M10 ${y}L36 ${z}L62 25`,ink,1,.6)+dot(10,y,3,ink)+dot(36,z,3,mint)+dot(62,25,3,ink);
    } else if(id==='sports') lines=path('M3 43Q28 -26 66 39',ink)+dot(46,14,5,mint);
    else if(id==='music') lines=series(4,i=>path(curve(80,t=>[3+t*66,25+15*sin(t*PI*4+i*.5)]),i?ink:mint,1.5)).join('');
    else lines=path(curve(240,t=>[36+22*cos(10*PI*t)*cos(2*PI*t),25+22*cos(10*PI*t)*sin(2*PI*t)]),mint,1.6);
    link.insertAdjacentHTML('afterbegin',`<svg class="signature" viewBox="0 0 72 50" aria-hidden="true">${lines}</svg>`);
  });

  const chapters = $('.chapters');
  if (chapters) {
    const links = [...chapters.querySelectorAll('a')];
    const update = () => {
      const current = links.filter(a=>$(a.hash).getBoundingClientRect().top<=160).pop() || links[0];
      if(current.hasAttribute('aria-current')) return;
      links.forEach(a=>a.removeAttribute('aria-current'));
      current.setAttribute('aria-current','location');
      chapters.scrollLeft=current.offsetLeft-(chapters.clientWidth-current.offsetWidth)/2;
    };
    addEventListener('scroll',update,{passive:true});
    update();
  }
  if (window.preferences.motion && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries=>{
      for(const entry of entries) if(entry.isIntersecting) {
        observer.unobserve(entry.target);
        if (window.preferences.motion && !$('.effects-paused, [data-motion="off"]'))
          entry.target.animate?.([{opacity:.4,translate:'0 14px'},{opacity:1,translate:'0 0'}],{duration:430,easing:'ease-out'});
      }
    });
    document.querySelectorAll('.interest-experience-card, .feature-card, .future-card, .experiment, .learning-card').forEach(el=>observer.observe(el));
  }
})();

(() => {
  const nav = document.querySelector('.site-nav');
  if (!nav || !window.HTMLDialogElement) return;
  const root = new URL('.',nav.querySelector('.site-brand').href);
  const destinations = [
    ['Home','index.html','Portfolio'],
    ['About me','about.html','Story'],
    ['Projects','projects.html','Portfolio'],
    ['MaplePath','projects/maplepath.html','Case study'],
    ['Open MaplePath','https://maplepath-3b6a.onrender.com/','Live app ↗'],
    ['FindInPI','projects/findinpi.html','π search'],
    ['Robot Tool Database','projects/robot-tool-database.html','Sample'],
    ['Computer Science','interests/computer-science.html','Sorting'],
    ['AI & Machine Learning','interests/ai-ml.html','Classification'],
    ['STEM & Mathematics','interests/stem-mathematics.html','Polar curves'],
    ['Sports & Competition','interests/sports.html','Basketball'],
    ['Music & Creativity','interests/music.html','Waveform'],
    ["Let’s connect",'contact.html','Email']
  ];
  const trigger = document.createElement('button');
  trigger.className = 'find-page';
  trigger.setAttribute('aria-label','Find a page');
  trigger.title = 'Find a page (Ctrl or ⌘ + K)';
  trigger.innerHTML = '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>';
  nav.append(trigger);
  const dialog = document.createElement('dialog');
  dialog.className = 'finder';
  dialog.setAttribute('aria-label','Find a page');
  dialog.innerHTML = '<header><input type="search" placeholder="Find a page…" aria-label="Find a page" autofocus><button type="button">Close</button></header><nav aria-label="Matching pages"></nav>';
  document.body.append(dialog);
  const input = dialog.querySelector('input');
  const results = dialog.querySelector('nav');
  const filter = () => {
    results.replaceChildren();
    for (const [name,url,group] of destinations) {
      if (!(name+' '+group+' '+url).toLowerCase().includes(input.value.trim().toLowerCase())) continue;
      const link = document.createElement('a');
      link.href = new URL(url,root);
      if (link.origin !== root.origin) {
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
      }
      link.textContent = name;
      const tag = document.createElement('small');
      tag.textContent = group;
      link.append(tag);
      results.append(link);
    }
    if (!results.children.length) results.textContent = 'No matching pages. Try another word.';
  };
  trigger.onclick = () => {
    if (nav.querySelector('.is-open')) nav.querySelector('.nav-toggle').click();
    input.value = '';
    filter();
    dialog.showModal();
    input.focus();
  };
  input.oninput = filter;
  dialog.onclick = event => {
    if (event.target===dialog || event.target.closest('button,a')) dialog.close();
  };
  document.addEventListener('keydown',event => {
    if (document.querySelector('.preferences[open]')) return;
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase()==='k') {
      event.preventDefault();
      if(dialog.open) dialog.close();
      else trigger.click();
    }
  });
  dialog.onkeydown = event => {
    if (event.key==='Enter' && event.target===input) results.firstElementChild?.click();
    if (!['ArrowDown','ArrowUp'].includes(event.key)) return;
    event.preventDefault();
    const items = [input,...results.children];
    const next = items.indexOf(event.target)+(event.key==='ArrowDown'?1:-1);
    items[(next+items.length)%items.length].focus();
  };
})();
