import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { SignJWT, jwtVerify } from 'jose';
import type { AdminRole, AdminUser } from './types';

export class MissingSecretError extends Error {
  constructor() {
    super('ADMIN_SESSION_SECRET (32 caractères minimum) est requis en production.');
  }
}

export const SESSION_COOKIE = 'md_admin';
const MAX_AGE = 60 * 60 * 8; // 8 h

function secret() {
  const s = process.env.ADMIN_SESSION_SECRET;
  if (!s || s.length < 32) {
    if (process.env.NODE_ENV === 'production') throw new MissingSecretError();
    return new TextEncoder().encode('dev-only-secret-change-me-dev-only-secret');
  }
  return new TextEncoder().encode(s);
}

export async function createSession(user: AdminUser) {
  const token = await new SignJWT({ email: user.email, role: user.role })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(secret());
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: MAX_AGE,
  });
}

export async function destroySession() {
  (await cookies()).delete(SESSION_COOKIE);
}

export async function getSession(): Promise<AdminUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ['HS256'] });
    // (une clé absente lève MissingSecretError, traitée comme « non connectée »)
    const role = payload.role as AdminRole;
    if (!payload.sub || (role !== 'admin' && role !== 'editor')) return null;
    return { id: payload.sub, email: String(payload.email), role };
  } catch {
    return null;
  }
}

/**
 * Contrôle d'accès pour les pages et actions du back-office.
 * - admin : accès complet
 * - editor : produits, catégories, commandes (pas de coupons, promotions ni contenu du site)
 */
export async function requireAdmin(role: AdminRole = 'editor'): Promise<AdminUser> {
  const user = await getSession();
  if (!user) redirect('/admin/login');
  if (role === 'admin' && user.role !== 'admin') redirect('/admin?refus=1');
  return user;
}

// Limitation simple des tentatives de connexion (par instance)
const attempts = new Map<string, { count: number; until: number }>();
export function loginAllowed(key: string) {
  const a = attempts.get(key);
  return !a || a.until < Date.now() || a.count < 5;
}
export function recordLoginFailure(key: string) {
  const a = attempts.get(key);
  if (!a || a.until < Date.now()) attempts.set(key, { count: 1, until: Date.now() + 15 * 60_000 });
  else a.count += 1;
}
export function clearLoginFailures(key: string) {
  attempts.delete(key);
}
