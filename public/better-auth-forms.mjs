/* Sign-in and sign-up card for Better Auth. Passwords go only to /api/auth on this origin. */
const post = async (path, body) => {
 const r = await fetch('/api/auth' + path, {method: 'POST', headers: {'Content-Type': 'application/json'}, credentials: 'same-origin', body: JSON.stringify(body)});
 const data = await r.json().catch(() => ({}));
 if (!r.ok) throw Error(data.message || 'That did not work. Check your details and try again.');
 return data;
};
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
// Static markup only (no user text), so innerHTML is safe here.
const LOGOS = {
 google: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8z"/><path fill="#34A853" d="M12 24c3.2 0 6-1.1 7.9-2.9l-3.9-3c-1.1.7-2.5 1.2-4 1.2-3.1 0-5.7-2.1-6.6-4.9H1.4v3.1A12 12 0 0 0 12 24z"/><path fill="#FBBC05" d="M5.4 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.4a12 12 0 0 0 0 10.8l4-3.1z"/><path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.4 6.6l4 3.1C6.3 6.9 8.9 4.8 12 4.8z"/></svg>',
 microsoft: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="#F25022" d="M2 2h9.5v9.5H2z"/><path fill="#7FBA00" d="M12.5 2H22v9.5h-9.5z"/><path fill="#00A4EF" d="M2 12.5h9.5V22H2z"/><path fill="#FFB900" d="M12.5 12.5H22V22h-9.5z"/></svg>',
};
const NAMES = {google: 'Google', microsoft: 'Microsoft'};
function field(label, type, name, extra = {}) {
 const input = el('input', {type, name, required: true, autocomplete: extra.autocomplete, minLength: extra.minLength || 0, placeholder: extra.placeholder || ''});
 const box = el('span', {className: 'ba-input'}, input);
 if (type === 'password') {
  const eye = el('button', {type: 'button', className: 'ba-eye', ariaLabel: 'Show password', title: 'Show password'}, 'Show');
  eye.onclick = () => { const show = input.type === 'password'; input.type = show ? 'text' : 'password'; eye.textContent = show ? 'Hide' : 'Show'; eye.ariaLabel = show ? 'Hide password' : 'Show password'; };
  box.append(eye);
 }
 return el('label', {className: 'ba-field'}, el('span', {}, label), box);
}
export function mountForms(mount, mode, cfg) {
 const signUp = mode === 'sign-up', status = el('p', {role: 'status', className: 'ba-status'});
 const form = el('form', {className: 'ba-form'});
 const submit = el('button', {type: 'submit', className: 'ba-primary'}, signUp ? 'Create account' : 'Sign in');
 form.append(
  ...(signUp ? [field('Full name', 'text', 'name', {autocomplete: 'name', placeholder: 'Your name'})] : []),
  field('Email address', 'email', 'email', {autocomplete: 'email', placeholder: 'you@example.com'}),
  field('Password', 'password', 'password', {autocomplete: signUp ? 'new-password' : 'current-password', minLength: signUp ? 10 : 0, placeholder: signUp ? 'At least 10 characters' : 'Your password'}),
  submit);
 form.onsubmit = async e => {
  e.preventDefault(); submit.disabled = true; status.className = 'ba-status'; status.textContent = signUp ? 'Creating your account…' : 'Signing in…';
  const v = Object.fromEntries(new FormData(form));
  try {
   if (signUp) await post('/sign-up/email', {name: v.name, email: v.email, password: v.password});
   else await post('/sign-in/email', {email: v.email, password: v.password});
   location.replace('/');
  } catch (err) { status.className = 'ba-status ba-error'; status.textContent = err.message; submit.disabled = false; }
 };
 const social = (cfg.providers || []).map(p => {
  const b = el('button', {type: 'button', className: 'ba-social'}, el('span', {className: 'ba-logo', innerHTML: LOGOS[p]}), NAMES[p]);
  b.onclick = async () => { b.disabled = true; status.className = 'ba-status'; status.textContent = 'Opening ' + NAMES[p] + '…'; try { const d = await post('/sign-in/social', {provider: p, callbackURL: '/'}); location.assign(d.url); } catch (err) { status.className = 'ba-status ba-error'; status.textContent = err.message; b.disabled = false; } };
  return b;
 });
 const foot = signUp && cfg.registrationClosed ? [] : [el('p', {className: 'ba-switch'}, signUp ? 'Already have an account? ' : 'New here? ', el('a', {href: signUp ? '/auth/sign-in' : '/auth/sign-up'}, signUp ? 'Sign in' : 'Create an account'))];
 mount.replaceChildren(el('div', {className: 'ba-card'},
  ...(social.length ? [el('div', {className: 'ba-socials'}, ...social), el('div', {className: 'ba-or'}, el('span', {}, 'or'))] : []),
  form, status, ...foot));
 form.querySelector('input')?.focus();
}
