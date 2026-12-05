// Prépare les photos de démonstration à partir des photos originales de la marque.
import sharp from 'sharp';
import path from 'node:path';
const [src1, src2, out] = process.argv.slice(2);
const o = (n) => path.join(out, n);
const q = { quality: 82, effort: 5 };
// Photo 1 : sac ivoire (1080x1350, cadre et légende à retirer)
const inner1 = { left: 92, top: 92, width: 896, height: 1036 };
const p1 = () => sharp(src1).extract(inner1);
await p1().resize(1200, 1500, { fit: 'cover' }).webp(q).toFile(o('nuage-ivoire.webp'));
await p1().resize(1600, 1036 * 1600 / 896 | 0).extract({ left: 0, top: 300, width: 1600, height: 1000 }).webp(q).toFile(o('hero-ivoire.webp'));
await sharp(src1).extract({ left: 520, top: 520, width: 420, height: 525 }).resize(1200, 1500).webp(q).toFile(o('texture-ivoire.webp'));
await sharp(src1).extract({ left: 380, top: 250, width: 440, height: 550 }).resize(1200, 1500).webp(q).toFile(o('noeud-ivoire.webp'));
await p1().linear([0.95, 0.86, 0.72], [0, 0, 0]).resize(1200, 1500, { fit: 'cover' }).webp(q).toFile(o('nuage-sable.webp'));
await sharp(src1).extract({ left: 150, top: 160, width: 600, height: 750 }).resize(1200, 1500).webp(q).toFile(o('nuage-profil.webp'));
// Photo 2 : pochettes dorées (1152x2047)
await sharp(src2).extract({ left: 0, top: 560, width: 1152, height: 1440 }).resize(1200, 1500).webp(q).toFile(o('duo-pochettes.webp'));
await sharp(src2).extract({ left: 60, top: 720, width: 1060, height: 840 }).resize(1500, 1189).extract({ left: 0, top: 0, width: 1500, height: 1189 }).webp(q).toFile(o('soleil-large.webp'));
await sharp(src2).extract({ left: 90, top: 700, width: 980, height: 1225 }).resize(1200, 1500).webp(q).toFile(o('pochette-soleil.webp'));
await sharp(src2).extract({ left: 40, top: 1200, width: 1080, height: 800 }).resize(1500, 1111).webp(q).toFile(o('champagne-large.webp'));
await sharp(src2).extract({ left: 120, top: 1180, width: 680, height: 850 }).resize(1200, 1500).webp(q).toFile(o('pochette-champagne.webp'));
await sharp(src2).extract({ left: 380, top: 820, width: 480, height: 600 }).resize(1200, 1500).webp(q).toFile(o('texture-soleil.webp'));
await sharp(src2).extract({ left: 0, top: 0, width: 1152, height: 1440 }).resize(1200, 1500).webp(q).toFile(o('atelier-lumiere.webp'));
console.log('ok');
