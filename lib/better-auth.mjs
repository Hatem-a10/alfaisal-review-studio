import {betterAuth} from 'better-auth';
import {drizzleAdapter} from 'better-auth/adapters/drizzle';
import {drizzle} from 'drizzle-orm/d1';
import * as schema from '../db/auth-schema.mjs';

// Sessions last 90 days and renew daily while the student keeps using the site (Clerk's free plan capped them at 7).
const DAY = 86400;
export function createAuth(env, origin) {
 return betterAuth({
  baseURL: origin, secret: env.BETTER_AUTH_SECRET, trustedOrigins: [origin],
  database: drizzleAdapter(drizzle(env.DB), {provider: 'sqlite', schema}),
  emailAndPassword: {enabled: true, minPasswordLength: 10, autoSignIn: true},
  session: {expiresIn: 90 * DAY, updateAge: DAY},
  // shortcut: no email sender yet, so no verification or password reset; add one before opening sign-up to outside emails.
 });
}
const reply = (message, status) => new Response(message, {status, headers: {'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff'}});
export const betterAuthConfig = env => {
 const production = env.REVIEW_STUDIO_DEPLOYMENT === 'production';
 try {
  const origin = new URL(production ? env.REVIEW_STUDIO_ORIGIN : env.REVIEW_STUDIO_STAGING_ORIGIN);
  if (origin.protocol !== 'https:' || !env.BETTER_AUTH_SECRET || env.BETTER_AUTH_SECRET.length < 32) return null;
  return {origin: origin.origin};
 } catch { return null; }
};
async function namespace(origin, subject) {
 const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(origin));
 return 'ba:' + [...new Uint8Array(digest)].map(x => x.toString(16).padStart(2, '0')).join('') + ':' + subject;
}
const cleanHeaders = request => {
 const headers = new Headers(request.headers);
 for (const key of [...headers.keys()]) if (/^(oai-authenticated-user-|x-review-studio-)/i.test(key)) headers.delete(key);
 return headers;
};
/** Same contract as authenticateManaged: strips forged identity headers, then sets them from a verified Better Auth session. */
export async function authenticateBetterAuth(request, env, deps = {}) {
 const headers = cleanHeaders(request), clean = new Request(request, {headers});
 const cfg = betterAuthConfig(env);
 if (!cfg || new URL(request.url).origin !== cfg.origin) return {request: clean, response: reply('Authentication unavailable', 503)};
 if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method) && request.headers.get('origin') !== cfg.origin) return {request: clean, response: reply('Forbidden', 403)};
 try {
  const auth = (deps.createAuth || createAuth)(env, cfg.origin);
  const result = await auth.api.getSession({headers: request.headers, returnHeaders: true});
  const responseHeaders = new Headers();
  for (const cookie of result.headers?.getSetCookie?.() || []) responseHeaders.append('Set-Cookie', cookie);
  const session = result.response;
  if (!session?.user || !session?.session || +new Date(session.session.expiresAt) <= Date.now()) return {request: clean, headers: responseHeaders};
  const {user: account, session: current} = session, email = account.email;
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(account.id) || typeof email !== 'string' || email.length > 254) return {request: clean, headers: responseHeaders};
  const id = await namespace(cfg.origin, account.id), name = String(account.name || email).slice(0, 200);
  headers.set('oai-authenticated-user-id', id);
  headers.set('oai-authenticated-user-email', email);
  try { headers.set('oai-authenticated-user-full-name', name); } catch { headers.set('oai-authenticated-user-full-name', email); }
  headers.set('x-review-studio-managed', '1');
  const owner = env.REVIEW_STUDIO_OWNER_USER_ID === account.id;
  if (owner) headers.set('x-review-studio-owner', '1');
  // Admin actions ask for a recent sign-in: the session must be under 10 minutes old.
  const recentReauth = Date.now() - +new Date(current.createdAt) < 600000;
  return {request: new Request(clean, {headers}), headers: responseHeaders, user: {id, email, name, subject: account.id, sessionId: current.id, recentReauth, recentMfa: false}};
 } catch { return {request: clean, response: reply('Authentication unavailable', 503)}; }
}
