'use server';

import crypto from 'node:crypto';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { getStore } from '@/lib/db';
import { createResetToken, ownerEmail, requireAdmin, verifyResetToken } from '@/lib/auth';
import { brandedHtml, mailConfigured, sendMail, siteUrl } from '@/lib/mail';
import type { AdminAccount, AdminRole } from '@/lib/types';
import type { ActionState } from './actions';

const MIN_PASSWORD = 10;
const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim();
const emailSchema = z.string().trim().toLowerCase().email().max(200);
const roleOf = (v: string): AdminRole => (v === 'editor' ? 'editor' : 'admin');
const randomPassword = () => crypto.randomBytes(24).toString('base64url');

function passwordError(pw: string, confirm?: string) {
  if (pw.length < MIN_PASSWORD) return `Le mot de passe doit contenir au moins ${MIN_PASSWORD} caractères.`;
  if (pw.length > 200) return 'Mot de passe trop long.';
  if (confirm !== undefined && pw !== confirm) return 'Les deux mots de passe ne correspondent pas.';
  return null;
}

async function sendResetLink(account: AdminAccount, kind: 'reset' | 'invite') {
  const store = getStore();
  const version = (await store.adminPasswordVersion(account.id)) ?? '0';
  const token = await createResetToken(account, version, kind === 'invite' ? '7d' : '30m');
  const href = `${siteUrl()}/admin/reinitialiser?token=${encodeURIComponent(token)}`;
  const invite = kind === 'invite';
  const role = account.role === 'admin' ? 'administrateur' : 'éditeur (commandes)';
  const title = invite ? 'Votre accès au back-office' : 'Nouveau mot de passe';
  const intro = invite
    ? `Un compte ${role} a été créé pour vous sur le back-office MAILLE D’OR. Choisissez votre mot de passe pour l’activer.`
    : 'Vous avez demandé à réinitialiser votre mot de passe du back-office MAILLE D’OR. Cliquez sur le bouton pour en choisir un nouveau.';
  const outro = invite
    ? 'Ce lien est valable 7 jours et ne peut servir qu’une fois.'
    : 'Ce lien est valable 30 minutes et ne peut servir qu’une fois. Si vous n’êtes pas à l’origine de cette demande, ignorez cet e-mail : votre mot de passe reste inchangé.';
  return sendMail({
    to: account.email,
    subject: invite ? 'MAILLE D’OR · Activez votre accès au back-office' : 'MAILLE D’OR · Réinitialisation du mot de passe',
    text: `${title}\n\n${intro}\n\n${href}\n\n${outro}`,
    html: brandedHtml({ title, intro, button: invite ? 'Choisir mon mot de passe' : 'Réinitialiser', href, outro }),
  });
}

// ---------------------------------------------------------------------------
// Mot de passe oublié
// ---------------------------------------------------------------------------
const resetHits = new Map<string, number[]>();
function tooMany(key: string, max: number) {
  const now = Date.now();
  const recent = (resetHits.get(key) ?? []).filter((t) => now - t < 15 * 60_000);
  recent.push(now);
  resetHits.set(key, recent);
  return recent.length > max;
}

export async function requestPasswordReset(_: ActionState, form: FormData): Promise<ActionState> {
  const parsed = emailSchema.safeParse(str(form, 'email'));
  if (!parsed.success) return { error: 'Adresse e-mail invalide.' };
  const email = parsed.data;
  const ip = (await headers()).get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  if (tooMany(`ip:${ip}`, 10) || tooMany(`email:${email}`, 3)) return { error: 'Trop de demandes. Réessayez dans 15 minutes.' };

  // Même réponse que le compte existe ou non : on ne révèle pas qui a accès au back-office
  const done: ActionState = { ok: true, message: 'Si un compte existe pour cette adresse, vous allez recevoir un e-mail avec un lien valable 30 minutes. Pensez à vérifier les indésirables.' };
  try {
    const store = getStore();
    let account = await store.findAdminByEmail(email);
    // Compte propriétaire (variables d'environnement) : on lui crée un compte en base pour qu'il puisse choisir son mot de passe
    if (!account && email === ownerEmail()) account = await store.createAdmin(email, randomPassword(), 'admin');
    if (account) {
      const sent = await sendResetLink(account, 'reset');
      if (!sent && !mailConfigured()) console.error('[mot de passe oublié] RESEND_API_KEY manquant : aucun e-mail envoyé');
    }
  } catch (e) {
    console.error('[mot de passe oublié]', e);
  }
  return done;
}

export async function resetPassword(_: ActionState, form: FormData): Promise<ActionState> {
  const account = await verifyResetToken(str(form, 'token'));
  if (!account) return { error: 'Ce lien a expiré ou a déjà été utilisé. Faites une nouvelle demande.' };
  const pw = String(form.get('password') ?? '');
  const err = passwordError(pw, String(form.get('confirm') ?? ''));
  if (err) return { error: err };
  await getStore().setAdminPassword(account.id, pw);
  redirect('/admin/login?reinitialise=1');
}

// ---------------------------------------------------------------------------
// Gestion des utilisateurs (administrateurs uniquement)
// ---------------------------------------------------------------------------
async function adminCount() {
  const admins = (await getStore().listAdmins()).filter((a) => a.role === 'admin');
  const owner = ownerEmail();
  return admins.length + (owner && !admins.some((a) => a.email === owner) ? 1 : 0);
}

export async function createUser(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin('admin');
  const parsed = emailSchema.safeParse(str(form, 'email'));
  if (!parsed.success) return { error: 'Adresse e-mail invalide.' };
  const email = parsed.data;
  const role = roleOf(str(form, 'role'));
  const pw = String(form.get('password') ?? '');
  if (pw) {
    const err = passwordError(pw);
    if (err) return { error: err };
  } else if (!mailConfigured()) {
    return { error: 'L’envoi d’e-mails n’est pas configuré (RESEND_API_KEY) : indiquez un mot de passe provisoire à transmettre vous-même.' };
  }
  if (email === ownerEmail()) return { error: 'Cette adresse est déjà celle du compte propriétaire.' };
  try {
    const account = await getStore().createAdmin(email, pw || randomPassword(), role);
    revalidatePath('/admin/utilisateurs');
    if (!pw) {
      const sent = await sendResetLink(account, 'invite');
      if (!sent) return { error: `Compte créé, mais l’e-mail d’invitation n’a pas pu partir. Utilisez « Renvoyer l’invitation » ou définissez un mot de passe.` };
      return { ok: true, message: `Invitation envoyée à ${email}.` };
    }
    return { ok: true, message: `Compte créé pour ${email}. Transmettez-lui son mot de passe provisoire.` };
  } catch (e) {
    if (e instanceof Error && /existe déjà/.test(e.message)) return { error: 'Un compte existe déjà avec cette adresse.' };
    console.error('[utilisateurs]', e);
    return { error: 'Une erreur est survenue. Merci de réessayer.' };
  }
}

export async function updateUserRole(_: ActionState, form: FormData): Promise<ActionState> {
  const me = await requireAdmin('admin');
  const id = str(form, 'id');
  const role = roleOf(str(form, 'role'));
  if (id === me.id) return { error: 'Vous ne pouvez pas modifier votre propre rôle.' };
  const store = getStore();
  const target = await store.getAdmin(id);
  if (!target) return { error: 'Compte introuvable.' };
  if (target.email === ownerEmail()) return { error: 'Le compte propriétaire reste administrateur.' };
  if (target.role === 'admin' && role !== 'admin' && (await adminCount()) <= 1) return { error: 'Il doit rester au moins un administrateur.' };
  await store.updateAdminRole(id, role);
  revalidatePath('/admin/utilisateurs');
  return { ok: true, message: 'Rôle mis à jour.' };
}

export async function setUserPassword(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin('admin');
  const id = str(form, 'id');
  const pw = String(form.get('password') ?? '');
  const err = passwordError(pw);
  if (err) return { error: err };
  const store = getStore();
  if (!(await store.getAdmin(id))) return { error: 'Compte introuvable.' };
  await store.setAdminPassword(id, pw);
  return { ok: true, message: 'Mot de passe modifié.' };
}

export async function resendInvite(id: string) {
  await requireAdmin('admin');
  const account = await getStore().getAdmin(id);
  if (!account) return { error: 'Compte introuvable.' };
  const sent = await sendResetLink(account, 'invite');
  return sent ? { ok: true, message: `Lien envoyé à ${account.email}.` } : { error: 'Envoi impossible : vérifiez la configuration e-mail (RESEND_API_KEY).' };
}

export async function deleteUser(id: string) {
  const me = await requireAdmin('admin');
  if (id === me.id) return;
  const store = getStore();
  const target = await store.getAdmin(id);
  if (!target || target.email === ownerEmail()) return;
  if (target.role === 'admin' && (await adminCount()) <= 1) return;
  await store.deleteAdmin(id);
  revalidatePath('/admin/utilisateurs');
}
