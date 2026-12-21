import {betterAuth} from 'better-auth';
import {drizzleAdapter} from 'better-auth/adapters/drizzle';
import {emailOTP} from 'better-auth/plugins';
import {drizzle} from 'drizzle-orm/d1';
import * as schema from '../db/auth-schema.mjs';
import {mailConfigured, sendMail} from './mail.mjs';

// Sessions last 90 days and renew daily while the student keeps using the site (Clerk's free plan capped them at 7).
const DAY = 86400;
export function createAuth(env, origin, mail = sendMail) {
 const mailer = mailConfigured(env);
 const send = (to, subject, text) => mail(env, {to, subject, text});
 return betterAuth({
  baseURL: origin, secret: env.BETTER_AUTH_SECRET, trustedOrigins: [origin],
  database: drizzleAdapter(drizzle(env.DB), {provider: 'sqlite', schema}),
  socialProviders: {
   ...(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET ? {google: {clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET}} : {}),
   ...(env.MICROSOFT_CLIENT_ID && env.MICROSOFT_CLIENT_SECRET ? {microsoft: {clientId: env.MICROSOFT_CLIENT_ID, clientSecret: env.MICROSOFT_CLIENT_SECRET, tenantId: 'common'}} : {}),
  },
  account: {accountLinking: {enabled: true, trustedProviders: ['google', 'microsoft']}},
  // With a mail sender, students sign in with a 6-digit emailed code (no passwords). Without one, fall back to email and password so dev and tests still work.
  emailAndPassword: {enabled: !mailer, minPasswordLength: 10, autoSignIn: true},
  // shortcut: the code-request limiter (3 per minute) lives in each Worker instance's memory, so a distributed attacker could burn the free Resend quota; move it to D1 if that happens.
  plugins: mailer ? [emailOTP({otpLength: 6, expiresIn: 600, allowedAttempts: 5, sendVerificationOTP: ({email, otp}) => send(email, 'Your Alfaisal Atlas sign-in code', 'Your Alfaisal Atlas code is ' + otp + '\n\nIt works for 10 minutes. If you did not ask for it, ignore this email.')})] : [],
  session: {expiresIn: 90 * DAY, updateAge: DAY},
 });
}
const reply = (message, status) => new Response(message, {status, headers: {'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff'}});
export const betterAuthConfig = env => {
 const production = env.REVIEW_STUDIO_DEPLOYMENT === 'production';
 try {
  const origin = new URL(production ? env.REVIEW_STUDIO_ORIGIN : env.REVIEW_STUDIO_STAGING_ORIGIN);
  if ((origin.protocol !== 'https:' && origin.hostname !== 'localhost') || !env.BETTER_AUTH_SECRET || env.BETTER_AUTH_SECRET.length < 32) return null;
  return {origin: origin.origin};
 } catch { return null; }
};
async function namespace(origin, subject) {
 const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(origin));
 return 'bauth:' + [...new Uint8Array(digest)].map(x => x.toString(16).padStart(2, '0')).join('') + ':' + subject;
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

/** Clerk-shaped admin lookups (profile photo, session history, revoke) over the Better Auth tables, so admin-control.mjs works unchanged. */
export function betterAuthAdmin(db) {
 const sessions = {
  async getSessionList({userId, limit = 10}) {
   const rows = await db.prepare('SELECT id,user_id,created_at,updated_at,user_agent FROM session WHERE user_id=? AND expires_at>? ORDER BY updated_at DESC LIMIT ?').bind(userId, Date.now(), limit).all();
   return {data: rows.results.map(r => ({id: r.id, userId: r.user_id, createdAt: r.created_at, lastActiveAt: r.updated_at,
    latestActivity: {browserName: /Edg\//.test(r.user_agent || '') ? 'Edge' : /Chrome\//.test(r.user_agent || '') ? 'Chrome' : /Safari\//.test(r.user_agent || '') ? 'Safari' : /Firefox\//.test(r.user_agent || '') ? 'Firefox' : '', isMobile: /Mobile|iPhone|Android/.test(r.user_agent || '')}}))};
  },
  async revokeSession(id) { await db.prepare('DELETE FROM session WHERE id=?').bind(id).run(); },
 };
 const photo = r => ({id: r.id, hasImage: false, externalAccounts: r.image ? [{provider: 'google', imageUrl: r.image, verification: {status: 'verified'}}] : []});
 const users = {
  async getUser(id) { const r = await db.prepare('SELECT id,image FROM user WHERE id=?').bind(id).first(); if (!r) throw Error('Not found'); return photo(r); },
  async getUserList({userId, limit}) {
   const ids = userId.slice(0, limit);
   const rows = await db.prepare(`SELECT id,image FROM user WHERE id IN (${ids.map(() => '?').join(',')})`).bind(...ids).all();
   return {data: rows.results.map(photo)};
  },
 };
 // revoke() in admin-control passes this object as the sessions API, so expose both shapes.
 return {users, sessions, ...sessions};
}
