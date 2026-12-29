import {betterAuth} from 'better-auth';
import {drizzleAdapter} from 'better-auth/adapters/drizzle';
import {emailOTP} from 'better-auth/plugins';
import {drizzle} from 'drizzle-orm/d1';
import * as schema from '../db/auth-schema.mjs';
import {mailConfigured, sendMail} from './mail.mjs';
import {controlRate, isOwnerSubject} from './production-access.mjs';

import {managedUnavailablePage} from './managed-auth-pages.mjs';
function unavailable(request){
 const path=new URL(request.url).pathname;
 if(request.method==='GET'&&['/','/index.html'].includes(path)&&request.headers.get('accept')?.includes('text/html'))return managedUnavailablePage();
 return new Response('Managed authentication unavailable',{status:503,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Retry-After':'15'}});
}
export async function authDeadline(operation,ms=10000){
 let timer;
 try{return await Promise.race([Promise.resolve().then(operation),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Authentication unavailable')),ms)})]);}
 finally{clearTimeout(timer)}
}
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
  // Code requests and guesses are limited by allowSignInRequest below.
  plugins: mailer ? [emailOTP({otpLength: 6, expiresIn: 600, allowedAttempts: 5, sendVerificationOTP: ({email, otp}) => send(email, 'Your Alfaisal.Review sign-in code', 'Your Alfaisal.Review code is ' + otp + '\n\nIt works for 10 minutes. If you did not ask for it, ignore this email.')})] : [],
  // The five-minute signed copy is only read for app files (options.light below); everything else checks the database.
  session: {expiresIn: 90 * DAY, updateAge: DAY, cookieCache: {enabled: true, maxAge: 300}},
 });
}
const WINDOW = 600000;
/** Better Auth's own limiter is off on Workers, so sign-in requests are counted in D1. Returns a refusal, or null to continue. */
export async function allowSignInRequest(request, db) {
 const path = decodeURIComponent(new URL(request.url).pathname), signs = /sign-(in|up)/.test(path);
 if (request.method !== 'POST' || !(signs || /otp|password/.test(path))) return null;
 // Only JSON, so the email counted here is the one Better Auth reads.
 const refuse = (status, message) => Response.json({message}, {status, headers: {'Cache-Control': 'no-store'}});
 if (!/^application\/json\s*(;|$)/i.test(request.headers.get('content-type') || '')) return refuse(415, 'Send JSON.');
 const body = await request.clone().json().catch(() => null);
 const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase().slice(0, 254) : '';
 const key = async text => 'signin:' + [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))].map(x => x.toString(16).padStart(2, '0')).join('');
 // A whole campus can share one address, so the per-network limits are loose; the per-email ones are tight.
 const allowed = await controlRate(db, await key('ip ' + (request.headers.get('CF-Connecting-IP') || '')), signs ? 'signin-try' : 'signin-send', signs ? 300 : 60, WINDOW)
  && (!email || await controlRate(db, await key('email ' + email), signs ? 'signin-try' : 'signin-send', signs ? 20 : 5, WINDOW));
 return allowed ? null : refuse(429, 'Too many tries. Wait 10 minutes, then try again.');
}
export const clearOldSignInCounts = (db, now) => db.prepare("DELETE FROM control_rate WHERE bucket IN ('signin-send','signin-try') AND window<?").bind(Math.floor(now / WINDOW)).run();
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
/** Strip forged identity headers and derive identity from the verified session.
 * options.light: for the app's own files only. Trusts the signed session copy, so a revoked session can still load them for up to five minutes. */
export async function authenticateBetterAuth(request, env, deps = {}, options = {}) {
 const headers = cleanHeaders(request), clean = new Request(request, {headers});
 const cfg = betterAuthConfig(env);
 if (!cfg || new URL(request.url).origin !== cfg.origin) return {request: clean, response: unavailable(request)};
 if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method) && request.headers.get('origin') !== cfg.origin) return {request: clean, response: reply('Forbidden', 403)};
 try {
  const auth = (deps.createAuth || createAuth)(env, cfg.origin);
  const result = await authDeadline(()=>auth.api.getSession({headers: request.headers, query: {disableCookieCache: options.light !== true}, returnHeaders: true}),deps.timeoutMs);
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
  const owner = isOwnerSubject(env, account.id, env.REVIEW_STUDIO_OWNER_USER_ID);
  if (owner) headers.set('x-review-studio-owner', '1');
  // Admin actions ask for a recent sign-in: the session must be under 10 minutes old.
  const age = Date.now() - +new Date(current.createdAt);
  const recentReauth = age >= 0 && age < 600000;
  return {request: new Request(clean, {headers}), headers: responseHeaders, user: {id, email, name, subject: account.id, sessionId: current.id, recentReauth, recentMfa: false}};
 } catch { return {request: clean, response: unavailable(request)}; }
}

/** Owner tools use the same Better Auth tables as sign-in. */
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
