import type { Metadata } from 'next';
import { ownerEmail, requireAdmin } from '@/lib/auth';
import { getStore } from '@/lib/db';
import { formatDate } from '@/lib/format';
import { mailConfigured } from '@/lib/mail';
import { Card, PageHeader, Pill, inputCls } from '@/components/admin/shared';
import { ActionButton, ActionForm, SubmitButton } from '@/components/admin/ui';
import { createUser, deleteUser, setUserPassword, updateUserRole } from '../../account-actions';
import { ResendInvite } from './ResendInvite';

export const metadata: Metadata = { title: 'Utilisateurs' };

const ROLE_LABEL = { admin: 'Administrateur', editor: 'Éditeur (commandes)' } as const;

export default async function UsersPage() {
  const me = await requireAdmin('admin');
  const accounts = await getStore().listAdmins();
  const owner = ownerEmail();
  const mail = mailConfigured();

  return (
    <>
      <PageHeader title="Utilisateurs" subtitle="Les personnes qui ont accès au back-office. Un éditeur ne voit que les commandes." />
      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <div className="space-y-4">
          {owner && !accounts.some((a) => a.email === owner) && (
            <Card className="p-0!">
              <div className="flex flex-wrap items-center gap-4 p-5">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{owner}</p>
                  <p className="text-xs text-taupe">Compte propriétaire (défini sur l’hébergement)</p>
                </div>
                <Pill tone="dark">{ROLE_LABEL.admin}</Pill>
              </div>
            </Card>
          )}
          {accounts.map((a) => {
            const isMe = a.id === me.id || a.email === me.email;
            const isOwner = a.email === owner;
            return (
              <Card key={a.id} className="p-0!">
                <div className="flex flex-wrap items-center gap-4 p-5">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">
                      {a.email} {isMe && <span className="text-xs font-normal text-taupe">(vous)</span>}
                    </p>
                    <p className="text-xs text-taupe">
                      {isOwner ? 'Compte propriétaire · ' : ''}Ajouté le {formatDate(a.created_at)}
                    </p>
                  </div>
                  <Pill tone={a.role === 'admin' ? 'dark' : 'neutral'}>{ROLE_LABEL[a.role]}</Pill>
                </div>
                {!isMe && !isOwner && (
                  <details className="border-t border-sand/60">
                    <summary className="cursor-pointer list-none px-5 py-3 text-xs uppercase tracking-[0.16em] text-brown hover:text-espresso [&::-webkit-details-marker]:hidden">
                      Gérer
                    </summary>
                    <div className="grid gap-6 px-5 pb-5 md:grid-cols-2">
                      <ActionForm action={updateUserRole} className="space-y-3">
                        <input type="hidden" name="id" value={a.id} />
                        <label className="block">
                          <span className="field-label">Rôle</span>
                          <select name="role" defaultValue={a.role} className={inputCls}>
                            <option value="admin">{ROLE_LABEL.admin}</option>
                            <option value="editor">{ROLE_LABEL.editor}</option>
                          </select>
                        </label>
                        <SubmitButton>Changer le rôle</SubmitButton>
                      </ActionForm>
                      <ActionForm action={setUserPassword} className="space-y-3" resetOnSuccess>
                        <input type="hidden" name="id" value={a.id} />
                        <label className="block">
                          <span className="field-label">Nouveau mot de passe</span>
                          <input name="password" type="password" minLength={10} required autoComplete="new-password" className={inputCls} />
                        </label>
                        <SubmitButton>Définir</SubmitButton>
                      </ActionForm>
                      <div className="flex flex-wrap items-center gap-5 border-t border-sand/60 pt-4 md:col-span-2">
                        {mail && <ResendInvite id={a.id} />}
                        <ActionButton action={deleteUser.bind(null, a.id)} confirm="Cliquer à nouveau pour retirer l’accès" className="text-xs text-red-900 hover:underline">
                          Retirer l’accès
                        </ActionButton>
                      </div>
                    </div>
                  </details>
                )}
              </Card>
            );
          })}
          {accounts.length === 0 && !owner && <p className="text-sm text-taupe">Aucun compte.</p>}
        </div>

        <Card title="Ajouter un utilisateur">
          <ActionForm action={createUser} className="space-y-5" resetOnSuccess>
            <label className="block">
              <span className="field-label">E-mail *</span>
              <input name="email" type="email" required autoComplete="off" className={inputCls} />
            </label>
            <label className="block">
              <span className="field-label">Rôle</span>
              <select name="role" defaultValue="editor" className={inputCls}>
                <option value="editor">{ROLE_LABEL.editor}</option>
                <option value="admin">{ROLE_LABEL.admin}</option>
              </select>
            </label>
            <label className="block">
              <span className="field-label">Mot de passe provisoire{mail ? ' (facultatif)' : ' *'}</span>
              <input name="password" type="password" minLength={10} required={!mail} autoComplete="new-password" className={inputCls} />
              <span className="mt-1.5 block text-xs text-taupe">
                {mail
                  ? 'Laissez vide pour envoyer une invitation par e-mail : la personne choisira elle-même son mot de passe.'
                  : '10 caractères minimum, à transmettre vous-même. Configurez l’envoi d’e-mails (RESEND_API_KEY) pour envoyer des invitations.'}
              </span>
            </label>
            <SubmitButton>Ajouter</SubmitButton>
          </ActionForm>
        </Card>
      </div>
    </>
  );
}
