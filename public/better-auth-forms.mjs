/* Sign-in and sign-up forms for Better Auth. Passwords go only to /api/auth on this origin. */
const post = async (path, body) => {
 const r = await fetch('/api/auth' + path, {method: 'POST', headers: {'Content-Type': 'application/json'}, credentials: 'same-origin', body: JSON.stringify(body)});
 const data = await r.json().catch(() => ({}));
 if (!r.ok) throw Error(data.message || 'That did not work. Check your details and try again.');
 return data;
};
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
export function mountForms(mount, mode, cfg) {
 const signUp = mode === 'sign-up', status = el('p', {role: 'status'}), form = el('form', {noValidate: false});
 const field = (label, type, name, extra = {}) => { const input = el('input', {type, name, required: true, autocomplete: extra.autocomplete, minLength: extra.minLength}); return [el('label', {}, label, input), input]; };
 const rows = [];
 if (signUp) rows.push(field('Name', 'text', 'name', {autocomplete: 'name'})[0]);
 rows.push(field('Email', 'email', 'email', {autocomplete: 'email'})[0]);
 rows.push(field('Password', 'password', 'password', {autocomplete: signUp ? 'new-password' : 'current-password', minLength: signUp ? 10 : undefined})[0]);
 const submit = el('button', {type: 'submit'}, signUp ? 'Create account' : 'Sign in');
 form.append(...rows, submit);
 form.onsubmit = async e => {
  e.preventDefault(); submit.disabled = true; status.textContent = signUp ? 'Creating your account…' : 'Signing in…';
  const v = Object.fromEntries(new FormData(form));
  try {
   if (signUp) await post('/sign-up/email', {name: v.name, email: v.email, password: v.password});
   else await post('/sign-in/email', {email: v.email, password: v.password});
   location.replace('/');
  } catch (err) { status.textContent = err.message; submit.disabled = false; }
 };
 const social = (cfg.providers || []).map(p => {
  const b = el('button', {type: 'button', className: 'auth-social'}, (signUp ? 'Sign up with ' : 'Continue with ') + (p === 'google' ? 'Google' : 'Microsoft'));
  b.onclick = async () => { b.disabled = true; try { const d = await post('/sign-in/social', {provider: p, callbackURL: '/'}); location.assign(d.url); } catch (err) { status.textContent = err.message; b.disabled = false; } };
  return b;
 });
 const other = el('p', {}, signUp ? 'Already have an account? ' : 'New here? ', el('a', {href: signUp ? '/auth/sign-in' : '/auth/sign-up'}, signUp ? 'Sign in' : 'Create an account'));
 mount.replaceChildren(...social, form, status, ...(signUp && cfg.registrationClosed ? [] : [other]));
}
