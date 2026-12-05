import 'server-only';
import { getStore } from './db';
import { UploadError } from './upload-error';

const MAX_BYTES = 5 * 1024 * 1024;

/** Détecte le vrai format à partir des premiers octets (on ne se fie ni au nom ni au type annoncé). */
function sniff(buf: Buffer): 'jpg' | 'png' | 'webp' | 'avif' | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  if (buf.toString('ascii', 4, 8) === 'ftyp' && /avi[fs]/.test(buf.toString('ascii', 8, 12))) return 'avif';
  return null;
}

export { UploadError };

export async function saveImage(file: File, folder: 'products' | 'categories' | 'site'): Promise<string> {
  if (file.size === 0) throw new UploadError('Fichier vide.');
  if (file.size > MAX_BYTES) throw new UploadError(`« ${file.name} » dépasse 5 Mo.`);
  const buf = Buffer.from(await file.arrayBuffer());
  const ext = sniff(buf);
  if (!ext) throw new UploadError(`« ${file.name} » n’est pas une image JPEG, PNG, WebP ou AVIF.`);
  return getStore().uploadImage(buf, ext, folder);
}

/** Récupère les fichiers non vides d'un champ de formulaire. */
export function filesFrom(form: FormData, name: string): File[] {
  return form.getAll(name).filter((f): f is File => typeof f === 'object' && f !== null && 'size' in f && (f as File).size > 0);
}
