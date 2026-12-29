const escape=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function managedPublicConfig(env){
 if(env.REVIEW_STUDIO_AUTH_PROVIDER==='better-auth')return {provider:'better-auth',providers:[...(env.GOOGLE_CLIENT_ID&&env.GOOGLE_CLIENT_SECRET?['google']:[]),...(env.MICROSOFT_CLIENT_ID&&env.MICROSOFT_CLIENT_SECRET?['microsoft']:[])],mail:Boolean(env.RESEND_API_KEY&&env.MAIL_FROM)};
 throw Error('Managed authentication configuration unavailable');
}
export function managedPage(env,kind='sign-in'){
 managedPublicConfig(env);
 const label=kind==='sign-up'?'Create your study account':kind==='sign-out'?'Sign out':'Sign in';
 const policy="default-src 'self'; script-src 'self'; connect-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; font-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'";
 return new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Alfaisal.Review</title><link rel="icon" type="image/svg+xml" href="/favicon.svg"><link rel="stylesheet" href="/managed-auth.css?v=ba3"><script src="/managed-auth-client.js?v=ba2" defer></script></head><body data-auth-page="${escape(kind)}"><main class="auth-shell"><a class="auth-brand" href="/">Alfaisal.Review</a><h1>${label}</h1><p>Use the same account each time to keep your progress together.</p><div id="managedAuthMount" role="region" aria-label="Account access"><p role="status">Opening secure sign-in…</p></div><p class="auth-privacy">Read our <a href="/auth/privacy">Privacy Policy</a> to see what we collect and who can see it.</p></main></body></html>`,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Content-Security-Policy':policy,'Referrer-Policy':'strict-origin-when-cross-origin','X-Content-Type-Options':'nosniff'}});
}
// Fill these in to name who runs the site. While either is empty the page says it is still missing.
const OPERATOR='',CONTACT_EMAIL='';
const missing=what=>`<strong class="legal-missing">[${what} to be added]</strong>`;
const reportPath='<strong>Settings</strong>, <strong>Account &amp; help</strong>, <strong>Report a technical issue</strong>';
// Each section states what the code does today. Change it in the same PR as the behaviour it describes.
const privacySections=[
 ['who','Who runs this site',()=>`<p>Alfaisal.Review is a study website for medical students. It is run by ${OPERATOR?escape(OPERATOR):missing('Name of the person responsible')}, who decides how your data is used. In this policy, “we” means the people who run the site and “owners” means the people with full admin access.</p>
<p>Contact: ${CONTACT_EMAIL?`<a href="mailto:${escape(CONTACT_EMAIL)}">${escape(CONTACT_EMAIL)}</a>`:missing('Contact email')}. If you are signed in, you can also open ${reportPath}.</p>`],
 ['collect','What we collect',()=>`<h3>Your account</h3>
<ul><li>Your email address and name. You sign in with a code sent to your email, Google or Microsoft. Google and Microsoft also give us your profile picture, if you have one, and sign-in tokens. We never see your Google or Microsoft password.</li>
<li>The profile you fill in: preferred name, class, group, lab group and English schedule. Your student number and an in-app profile picture are optional.</li>
<li>Your sign-in sessions: dates, IP address and browser type.</li></ul>
<h3>Your studying</h3>
<ul><li>Your answers, scores, completed reviews, mock exams, notes, flags, any grades you enter, settings and other saved progress.</li>
<li>Files you upload, such as Anki decks.</li>
<li>An estimate of your active time, which parts of the site you use, and your device, system and browser. It counts only while the site is open in front of you and you are using it.</li></ul>
<h3>What you send us</h3>
<ul><li>Reports about questions or technical problems. The owners see your name with them.</li>
<li>If you are a creator, the videos, lab questions and messages you post.</li></ul>
<h3>Technical problems</h3>
<ul><li>A limited error category, script name, position in the code and app version. Exception messages, stack traces, URLs and study answers are excluded.</li>
<li>On our staging (test) site only, load times grouped by device type and region: Saudi Arabia, other Gulf countries or elsewhere.</li></ul>`],
 ['use','Why we use it',()=>`<ul><li>To sign you in and keep your account safe.</li><li>To save your progress and bring it back on your other devices.</li><li>To show the right schedule for your class and group.</li><li>To see how the site is used, fix problems and decide what to improve.</li><li>To answer your reports and requests.</li></ul>
<p>We need your email address and basic study activity to give you an account. Every student account reports study activity, and there is no opt-out. If you do not want this, please do not create an account, or ask us to delete yours. We do not sell your data, show adverts or use advertising cookies.</p>`],
 ['see','Who can see it',()=>`<ul><li><strong>Other students</strong> cannot see your profile, progress or files. If you are a creator, approved posts are shown to signed-in students without your name.</li>
<li><strong>The owners</strong> can see your email, profile and its last 30 changes, sign-in method, recent sign-ins, active time and device. They can also see how many reviews you completed, how many questions you answered, and how many you attempted and solved in each booklet.</li>
<li>The admin pages do not show the owners your individual answers, notes or uploaded files. The people who manage our hosting could technically reach stored data, for example to fix a fault or restore your progress.</li></ul>
<p>We may also share data if the law requires it.</p>`],
 ['services','Services we rely on',()=>`<ul><li><strong>Cloudflare</strong> hosts the site, its database and its private file storage.</li>
<li><strong>Resend</strong> sends sign-in codes, so it receives your email address.</li>
<li><strong>Google</strong> and <strong>Microsoft</strong> handle sign-in if you choose them.</li>
<li><strong>GitHub</strong> runs our weekly backup job. The backup is stored with Cloudflare.</li>
<li><strong>YouTube</strong> receives your IP address and browser details when you open a lecture recording. We use its privacy-enhanced player inside the site.</li></ul>
<p>These companies use servers in other countries, so your data is transferred, stored and processed outside Saudi Arabia. Links to other websites follow those websites’ own policies.</p>`],
 ['device','Cookies and your device',()=>`<p>We use only the cookies needed to sign you in and keep you signed in. Your browser also keeps a copy of your progress, settings and any lessons you save for offline use. Personal Anki backgrounds stay on your device. On a shared computer, sign out and clear this site’s data in the browser when you finish.</p>`],
 ['keep','How long we keep it',()=>`<ul><li>Your account, progress and uploads: until your account is deleted.</li>
<li>Older copies of your progress, kept so it can be restored: the last few saves, up to a day of hourly copies and one copy for each day of the week.</li>
<li>Daily detail of your active time: 30 days. The running total stays until your account is deleted.</li>
<li>Your sign-in: up to 90 days after you last used it.</li>
<li>The log of admin actions: about 90 days.</li></ul>
<p>When we delete an account, we erase its sign-in, profile, progress, progress copies and uploads. Reports you sent and approved creator posts can stay, without your name or email. Older backups can still hold deleted data until those backups are removed.</p>`],
 ['rights','Your rights',()=>`<p>Under Saudi Arabia’s Personal Data Protection Law, you can ask us to:</p>
<ul><li>tell you what data we hold about you and why;</li><li>give you a copy of it in a readable form;</li><li>correct or complete it;</li><li>delete it;</li><li>stop using it where we rely on your consent.</li></ul>
<p>To ask, ${CONTACT_EMAIL?'email us or ':''}open ${reportPath}. We may need to check that the account is yours. We aim to answer within 30 days. If you are not happy with our answer, you can complain to the Saudi Data &amp; AI Authority (SDAIA).</p>
<p>You can also change your profile and export a copy of your progress yourself while signed in.</p>`],
 ['safe','How we protect it',()=>`<p>The site uses encrypted connections, your progress and files are stored under your own account, and sensitive admin actions need extra checks. No website is perfectly secure. If a breach puts your data at risk, we will tell you and the authorities as the law requires.</p>`],
 ['changes','Changes to this policy',()=>`<p>We will update this page when the site changes, and change the date at the top. If a change matters to you, we will also post a notice in the site.</p>`],
];
export function privacyPage(){return new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Alfaisal.Review · Privacy Policy</title><link rel="icon" type="image/svg+xml" href="/favicon.svg"><link rel="stylesheet" href="/managed-auth.css?v=ba3"></head><body><main class="auth-shell legal"><a class="auth-brand" href="/auth/sign-in">Alfaisal.Review</a><h1>Privacy Policy</h1><p>Last updated 29 December 2026</p>
<div class="legal-short"><h2>The short version</h2><ul><li>We keep your account details and study progress so the site works on all your devices.</li><li>The owners can see your profile and how much you study, not your individual answers or notes.</li><li>We do not sell your data or show adverts.</li><li>You can ask for a copy of your data or have it deleted.</li></ul></div>
<nav aria-label="On this page"><ul>${privacySections.map(([id,title])=>`<li><a href="#${id}">${title}</a></li>`).join('')}</ul></nav>
${privacySections.map(([id,title,body])=>`<section id="${id}"><h2>${title}</h2>${body()}</section>`).join('\n')}
<p><a href="/auth/sign-in">Back to sign-in</a></p></main></body></html>`,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Content-Security-Policy':"default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",'X-Content-Type-Options':'nosniff'}})}

export function managedUnavailablePage(){
 const html='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Alfaisal.Review · Account service unavailable</title><link rel="icon" type="image/svg+xml" href="/favicon.svg"><link rel="stylesheet" href="/managed-auth.css"></head><body><main class="auth-shell"><a class="auth-brand" href="/">Alfaisal.Review</a><h1>Account service temporarily unavailable</h1><p>Secure account verification could not finish. This is not a confirmation that you were signed out.</p><p>Your previously saved device data is not cleared by this error. Do not reset your browser storage or create a replacement account. Reconnect and retry; any unsynced changes remain subject to your existing device copy.</p><p><a href="/">Retry account verification</a></p><p><a href="/auth/sign-in">Open sign-in</a></p></main></body></html>';
 return new Response(html,{status:503,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Retry-After':'15','Content-Security-Policy':"default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; script-src 'none'; form-action 'none'",'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}});
}
