import 'server-only';
import { cache } from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { SignJWT, jwtVerify } from 'jose';
import type { AdminRole, AdminUser } from './types';
import { getStore } from './db';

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

/** Identifiants du compte propriétaire défini dans les variables d'environnement */
export const OWNER_IDS = ['env-admin', 'local-admin'];
export function ownerEmail(): string | null {
  const env = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (env) return env;
  return getStore().kind === 'local' && process.env.NODE_ENV !== 'production' ? 'admin@mailledor.tn' : null;
}

async function readSession(): Promise<AdminUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ['HS256'] });
    // (une clé absente lève MissingSecretError, traitée comme « non connectée »)
    if (!payload.sub || payload.purpose) return null;
    const email = String(payload.email);
    if (OWNER_IDS.includes(payload.sub)) return email === ownerEmail() ? { id: payload.sub, email, role: 'admin' } : null;
    // Compte en base : le rôle est relu à chaque requête, un compte supprimé ou modifié l'est immédiatement
    const account = await getStore().getAdmin(payload.sub);
    return account ? { id: account.id, email: account.email, role: account.role } : null;
  } catch {
    return null;
  }
}

/** Session de la requête en cours (lue une seule fois par requête) */
export const getSession = cache(readSession);

/**
 * Contrôle d'accès pour les pages et actions du back-office.
 * - admin : accès complet (par défaut)
 * - editor : commandes uniquement
 */
export async function requireAdmin(role: AdminRole = 'admin'): Promise<AdminUser> {
  const user = await getSession();
  if (!user) redirect('/admin/login');
  if (role === 'admin' && user.role !== 'admin') redirect('/admin/commandes?refus=1');
  return user;
}

// ---------------------------------------------------------------------------
// Liens de réinitialisation et d'invitation (signés, limités dans le temps, à usage unique)
// ---------------------------------------------------------------------------
export async function createResetToken(user: { id: string; email: string }, version: string, ttl: '30m' | '7d') {
  return new SignJWT({ email: user.email, v: version, purpose: 'reset' })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(ttl)
    .sign(secret());
}

/** Renvoie le compte si le lien est valide et n'a pas déjà servi */
export async function verifyResetToken(token: string) {
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ['HS256'] });
    if (payload.purpose !== 'reset' || !payload.sub) return null;
    const store = getStore();
    const account = await store.getAdmin(payload.sub);
    if (!account || account.email !== payload.email) return null;
    if ((await store.adminPasswordVersion(account.id)) !== payload.v) return null;
    return account;
  } catch {
    return null;
  }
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
