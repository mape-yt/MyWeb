(() => {
  'use strict';
  const page = document.body;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const motion = document.querySelector('.motion-toggle');
  let paused = reduced.matches;
  let activeAnimation;
  const syncMotion = () => {
    page.classList.toggle('effects-paused', paused || reduced.matches);
    motion.setAttribute('aria-pressed', String(paused || reduced.matches));
    motion.hidden = reduced.matches;
    motion.textContent = paused ? 'Resume effects' : 'Pause effects';
    if (paused || reduced.matches) activeAnimation?.cancel();
  };
  if (motion) {
  motion.addEventListener('click', () => { paused = !paused; syncMotion(); });
  reduced.addEventListener('change', () => { paused = reduced.matches; syncMotion(); });
  syncMotion();
  }
  document.addEventListener('visibilitychange', () => page.classList.toggle('page-backgrounded', document.hidden));
  const animate = element => {
    activeAnimation?.cancel();
    if (!paused && !reduced.matches && element.animate) activeAnimation = element.animate(
      [{ opacity: .3, transform: 'translateY(8px)' }, { opacity: 1, transform: 'translateY(0)' }],
      { duration: 300, easing: 'cubic-bezier(.2,.7,.2,1)' }
    );
  };
  const selector = document.querySelector('.project-selector');
  if (selector) {
  const projectButtons = [...selector.querySelectorAll('button')];
  const panels = [...document.querySelectorAll('.project-panel')];
  const selectProject = id => {
    projectButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.project === id)));
    panels.forEach(panel => { panel.hidden = panel.id !== id; });
    animate(document.getElementById(id));
  };
  selector.hidden = false;
  panels.forEach((panel, index) => { panel.hidden = index !== 0; });
  projectButtons.forEach(button => button.addEventListener('click', () => selectProject(button.dataset.project)));
  }
  const steps = [
    ['START WITH YOUR STORY', 'Build your profile.', 'Bring your background and goals together in one place.'],
    ['FIND YOUR DIRECTION', 'Explore your pathway.', 'Turn a complex process into a clearer sequence of next steps.'],
    ['SEE THE BIGGER PICTURE', 'Track your progress.', 'Keep milestones and progress together as your journey evolves.']
  ];
  document.querySelectorAll('[data-step]').forEach(button => button.addEventListener('click', () => {
    const index = Number(button.dataset.step);
    document.querySelectorAll('[data-step]').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    ['step-kicker', 'step-title', 'step-copy'].forEach((id, i) => { document.getElementById(id).textContent = steps[index][i]; });
    document.querySelector('.roadmap-progress span').style.width = `${(index + 1) / 3 * 100}%`;
    animate(document.querySelector('.roadmap-detail'));
  }));
  const digitsNode = document.getElementById('pi-digits');
  const digits = digitsNode?.textContent;
  document.getElementById('pi-form')?.addEventListener('submit', event => {
    event.preventDefault();
    const query = document.getElementById('pi-query').value;
    if (!/^\d{1,8}$/.test(query)) return;
    digitsNode.replaceChildren();
    let cursor = 0;
    const positions = [];
    let index = digits.indexOf(query);
    while (index !== -1) {
      positions.push(index + 1);
      index = digits.indexOf(query, index + 1);
    }
    // Merge overlapping matches so every highlighted digit appears exactly once.
    const highlighted = Array.from(digits, (_, i) => positions.some(p => i >= p - 1 && i < p - 1 + query.length));
    while (cursor < digits.length) {
      let end = cursor + 1;
      while (end < digits.length && highlighted[end] === highlighted[cursor]) end++;
      const node = document.createElement(highlighted[cursor] ? 'mark' : 'span');
      node.textContent = digits.slice(cursor, end);
      digitsNode.append(node);
      cursor = end;
    }
    document.getElementById('pi-result').textContent = positions.length
      ? `${positions.length} ${positions.length === 1 ? 'match' : 'matches'} · ${positions.length === 1 ? 'position' : 'positions'} ${positions.join(', ')}`
      : 'No match in this 100-digit sample. Try 159 or 264.';
  });
  document.getElementById('tool-filter')?.addEventListener('change', event => {
    let count = 0;
    document.querySelectorAll('[data-category]').forEach(record => {
      record.hidden = event.target.value !== 'all' && record.dataset.category !== event.target.value;
      if (!record.hidden) count++;
    });
    document.getElementById('tool-result').textContent = `${count} sample ${count === 1 ? 'tool' : 'tools'} shown`;
  });
})();
