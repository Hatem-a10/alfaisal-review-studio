// Better Auth core tables (user, session, account, verification), kept in sync with drizzle/0003_better_auth.sql.
import { sqliteTable, text, integer, index } from 'drizzle-orm/sqlite-core';
const stamps = { createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(), updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull() };
export const user = sqliteTable('user', {
 id: text('id').primaryKey(), name: text('name').notNull(), email: text('email').notNull().unique(),
 emailVerified: integer('email_verified', { mode: 'boolean' }).notNull().default(false), image: text('image'), ...stamps,
});
export const session = sqliteTable('session', {
 id: text('id').primaryKey(), expiresAt: integer('expires_at', { mode: 'timestamp_ms' }).notNull(), token: text('token').notNull().unique(),
 ipAddress: text('ip_address'), userAgent: text('user_agent'), userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }), ...stamps,
}, t => [index('session_user_idx').on(t.userId)]);
export const account = sqliteTable('account', {
 id: text('id').primaryKey(), accountId: text('account_id').notNull(), providerId: text('provider_id').notNull(),
 userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }), accessToken: text('access_token'), refreshToken: text('refresh_token'), idToken: text('id_token'),
 accessTokenExpiresAt: integer('access_token_expires_at', { mode: 'timestamp_ms' }), refreshTokenExpiresAt: integer('refresh_token_expires_at', { mode: 'timestamp_ms' }),
 scope: text('scope'), password: text('password'), ...stamps,
}, t => [index('account_user_idx').on(t.userId)]);
export const verification = sqliteTable('verification', {
 id: text('id').primaryKey(), identifier: text('identifier').notNull(), value: text('value').notNull(), expiresAt: integer('expires_at', { mode: 'timestamp_ms' }).notNull(), ...stamps,
}, t => [index('verification_identifier_idx').on(t.identifier)]);
