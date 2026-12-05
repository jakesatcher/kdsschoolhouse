'use strict';

document.querySelectorAll('[data-print]').forEach((b) => b.addEventListener('click', () => window.print()));
document.querySelectorAll('select[data-nav]').forEach((s) => s.addEventListener('change', () => { window.location.href = s.value; }));
document.querySelectorAll('[data-back]').forEach((b) => b.addEventListener('click', () => window.history.back()));

// Show/hide the parts of a form that depend on a radio choice: data-show-if="field:value".
function syncShowIf() {
  document.querySelectorAll('[data-show-if]').forEach((el) => {
    const [name, value] = el.dataset.showIf.split(':');
    // works for radio groups and for <select>
    const field = document.querySelector(`input[name="${name}"]:checked`) || document.querySelector(`select[name="${name}"]`);
    el.hidden = !(field && field.value === value);
  });
}
document.addEventListener('change', syncShowIf);
syncShowIf();

// Slow forms (AI writing): show progress and block double-submits.
document.querySelectorAll('form[data-busy]').forEach((f) => f.addEventListener('submit', () => {
  const b = f.querySelector('button[type=submit]');
  if (b) { b.disabled = true; b.textContent = f.dataset.busy; }
}));

// Phonics: choosing a type reveals a second dropdown with just that type's sub-types.
document.querySelectorAll('[data-phonics-pick]').forEach((box) => {
  const subs = JSON.parse(box.dataset.subs);
  const cat = box.querySelector('select[name=category]');
  const wrap = box.querySelector('[data-sub-wrap]');
  const sub = wrap.querySelector('select');
  cat.addEventListener('change', () => {
    sub.replaceChildren(...(subs[cat.value] || []).map(([value, label]) => new Option(label, value)));
    wrap.hidden = !subs[cat.value];
  });
});

// Top menus behave like an accordion: opening one closes the others; a click elsewhere or Escape closes them all.
const menus = [...document.querySelectorAll('.topbar details.menu')];
menus.forEach((d) => d.addEventListener('toggle', () => {
  if (d.open) menus.forEach((o) => { if (o !== d) o.open = false; });
}));
document.addEventListener('click', (e) => { if (!e.target.closest('details.menu')) menus.forEach((o) => { o.open = false; }); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') menus.forEach((o) => { o.open = false; }); });

// "Show password" checkbox on the request-access form.
document.querySelectorAll('[data-reveal-toggle]').forEach((t) => t.addEventListener('change', () => {
  document.querySelectorAll('[data-reveal]').forEach((i) => { i.type = t.checked ? 'text' : 'password'; });
}));

// Multiplication / division: suggest fewer problems per page when switching to multi-digit (unless the teacher already chose a count).
(() => {
  const mode = document.querySelector('select[name=mode]');
  const count = document.querySelector('select[name=count]');
  if (!mode || !count) return;
  let touched = false;
  count.addEventListener('change', () => { touched = true; });
  mode.addEventListener('change', () => { if (!touched) count.value = mode.value === 'multi' ? '12' : '30'; });
})();

// Math word problems: the "Write with AI" button sends the same settings by POST (with the CSRF token) instead of the usual GET.
document.querySelectorAll('button[data-ai-post]').forEach((b) => b.addEventListener('click', () => {
  const f = b.form;
  f.method = 'post'; f.action = b.dataset.aiPost;
  if (!f.querySelector('input[name=_csrf]')) { const i = document.createElement('input'); i.type = 'hidden'; i.name = '_csrf'; i.value = b.dataset.csrf; f.appendChild(i); }
  f.dataset.busy = 'Writing your problems… this can take up to a minute.';
  const hold = f.querySelector('button[type=submit]:not([data-ai-post])'); if (hold) hold.disabled = true;
}));

// Phonics and sight words: choosing sentences or a passage sends the same settings by POST (with the CSRF token) to the writer.
document.querySelectorAll('form[data-extra-post]').forEach((f) => f.addEventListener('submit', () => {
  const sel = f.querySelector('select[name=extra]');
  if (!sel || sel.value === 'none') return;
  f.method = 'post'; f.action = f.dataset.extraPost;
  if (!f.querySelector('input[name=_csrf]')) { const i = document.createElement('input'); i.type = 'hidden'; i.name = '_csrf'; i.value = f.dataset.csrf; f.appendChild(i); }
  const b = f.querySelector('button[type=submit]'); if (b) { b.disabled = true; b.textContent = 'Writing your practice… this can take a moment.'; }
}));

// Text size: remembered in a cookie (the server draws the page at that size next time) and applied at once.
document.querySelectorAll('[data-ts]').forEach((b) => b.addEventListener('click', () => {
  const n = Number(b.dataset.ts);
  document.documentElement.classList.remove('ts-1', 'ts-2', 'ts-3', 'ts-4'); document.documentElement.classList.add('ts-' + n);
  document.querySelectorAll('[data-ts]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  document.cookie = 'ts=' + n + '; Max-Age=31536000; Path=/; SameSite=Lax' + (location.protocol === 'https:' ? '; Secure' : '');
}));

// Typeface: same idea. Only the four known names are ever stored.
document.querySelectorAll('select[data-font]').forEach((sel) => sel.addEventListener('change', () => {
  const root = document.documentElement;
  [...root.classList].filter((c) => c.startsWith('ff-')).forEach((c) => root.classList.remove(c));
  root.classList.add('ff-' + sel.value);
  document.cookie = 'ff=' + sel.value + '; Max-Age=31536000; Path=/; SameSite=Lax' + (location.protocol === 'https:' ? '; Secure' : '');
}));

// Mixed practice: shows how many skills are chosen, enables the button only when 1 to the maximum are picked, ticks a
// skill when one of its sizes or types is ticked, and clears the sizes and types when a group is cleared.
const mixForm = document.querySelector('[data-mix-form]');
if (mixForm) {
  const max = Number(mixForm.dataset.max) || 12;
  const boxes = () => [...mixForm.querySelectorAll('input[name=skill]')];
  const sync = () => {
    const n = boxes().filter((b) => b.checked).length;
    const out = mixForm.querySelector('[data-mix-count]');
    out.textContent = n ? `${n} skill${n === 1 ? '' : 's'} chosen (up to ${max}).` : `Choose up to ${max} skills.`;
    out.classList.toggle('bad', n > max);
    mixForm.querySelector('[data-mix-submit]').disabled = n === 0 || n > max;
  };
  mixForm.addEventListener('change', (e) => {
    const opt = e.target.closest && e.target.matches('input[name=opt]') ? e.target : null;
    if (opt && opt.checked) {
      const skill = mixForm.querySelector(`input[name=skill][data-skill="${opt.dataset.optOf}"]`);
      if (skill) skill.checked = true;
    }
    sync();
  });
  mixForm.addEventListener('click', (e) => {
    const b = e.target.closest('[data-check-all]');
    if (!b) return;
    const on = b.dataset.checkAll === 'on';
    const group = b.closest('fieldset');
    group.querySelectorAll('input[name=skill]').forEach((x) => { x.checked = on; });
    if (!on) group.querySelectorAll('input[name=opt]').forEach((x) => { x.checked = false; });
    sync();
  });
  sync();
}
