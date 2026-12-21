// Sends one plain email through Resend's HTTPS API (Workers cannot open SMTP ports). Swap this one function to change provider.
export const mailConfigured = env => Boolean(env.RESEND_API_KEY && env.MAIL_FROM);
export async function sendMail(env, {to, subject, text}, fetcher = fetch) {
 const r = await fetcher('https://api.resend.com/emails', {method: 'POST', headers: {Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json'}, body: JSON.stringify({from: env.MAIL_FROM, to: [to], subject, text})});
 if (!r.ok) throw Error('Email provider refused the message (' + r.status + ')');
}
