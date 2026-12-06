import 'server-only';

/** Envoi d'e-mails via Resend (RESEND_API_KEY). Renvoie false si l'envoi n'est pas configuré ou a échoué. */
export function mailConfigured() {
  return Boolean(process.env.RESEND_API_KEY);
}

export async function sendMail({ to, subject, text, html }: { to: string; subject: string; text: string; html?: string }): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    // Développement : le contenu est affiché dans le terminal pour pouvoir tester les liens
    if (process.env.NODE_ENV !== 'production') console.info(`[e-mail non envoyé, RESEND_API_KEY absent] à ${to} · ${subject}\n${text}`);
    return false;
  }
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: process.env.RESEND_FROM || 'MAILLE D’OR <onboarding@resend.dev>', to: [to], subject, text, html }),
    });
    if (!res.ok) console.error('[e-mail]', res.status, await res.text().catch(() => ''));
    return res.ok;
  } catch (e) {
    console.error('[e-mail]', e);
    return false;
  }
}

/** Adresse publique du site, pour les liens envoyés par e-mail (jamais déduite d'un en-tête modifiable). */
export function siteUrl() {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit && !/localhost/.test(explicit)) return explicit.replace(/\/$/, '');
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (vercel) return `https://${vercel}`;
  return (explicit || 'http://localhost:3000').replace(/\/$/, '');
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** Gabarit sobre aux couleurs de la marque, avec un bouton */
export function brandedHtml({ title, intro, button, href, outro }: { title: string; intro: string; button: string; href: string; outro: string }) {
  return `<!doctype html><html><body style="margin:0;background:#F8F5EF;font-family:Georgia,serif;color:#332820">
<table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 16px"><tr><td align="center">
<table width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;padding:40px 32px;border:1px solid #E9DFD2">
<tr><td style="text-align:center;letter-spacing:6px;font-size:18px;color:#332820">MAILLE D’OR</td></tr>
<tr><td style="padding-top:28px;font-size:24px;text-align:center">${esc(title)}</td></tr>
<tr><td style="padding-top:18px;font-family:Arial,sans-serif;font-size:14px;line-height:1.6;color:#756052">${esc(intro)}</td></tr>
<tr><td align="center" style="padding:28px 0"><a href="${esc(href)}" style="display:inline-block;background:#332820;color:#F8F5EF;text-decoration:none;font-family:Arial,sans-serif;font-size:12px;letter-spacing:3px;text-transform:uppercase;padding:16px 28px">${esc(button)}</a></td></tr>
<tr><td style="font-family:Arial,sans-serif;font-size:12px;line-height:1.6;color:#A99583">${esc(outro)}<br><br>Lien : <a href="${esc(href)}" style="color:#756052;word-break:break-all">${esc(href)}</a></td></tr>
</table></td></tr></table></body></html>`;
}
