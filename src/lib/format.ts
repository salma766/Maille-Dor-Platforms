const nfInt = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });
const nfDec = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 3, maximumFractionDigits: 3 });

/** Dinar tunisien : 120 → « 120 TND », 95.5 → « 95,500 TND » (millimes sur 3 chiffres) */
export function formatPrice(value: number): string {
  const v = Math.round(value * 1000) / 1000;
  return `${Number.isInteger(v) ? nfInt.format(v) : nfDec.format(v)} TND`;
}

export function formatDate(iso: string, withTime = false): string {
  const d = new Date(iso);
  return d.toLocaleString('fr-FR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
    timeZone: 'Africa/Tunis',
  });
}

export function slugify(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/['’]/g, '-')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

/** Arrondi au millime (3 décimales, monnaie tunisienne). */
export function roundMoney(v: number): number {
  return Math.round(v * 1000) / 1000;
}

export function cn(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(' ');
}

/** Numéro tunisien pour lien WhatsApp : 22 123 456 → 21622123456 */
export function whatsappNumber(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 8) return `216${digits}`;
  return digits.replace(/^00/, '');
}
