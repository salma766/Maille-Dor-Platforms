// Génère l'identité MAILLE D'OR en SVG vectoriel (texte converti en tracés).
// Usage : node scripts/build-brand.mjs <dossier-polices> <dossier-sortie>
// Polices : Cormorant Garamond 300/400/500 (OFL), fichiers cg300.ttf, cg400.ttf, cg500.ttf
import opentype from 'opentype.js';
import fs from 'node:fs';
import path from 'node:path';

const [fontDir, outDir] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });
const font = (w) => opentype.parse(fs.readFileSync(path.join(fontDir, `cg${w}.ttf`)).buffer);
const light = font(400); // graisse 400 : les fichiers 300 et 500 ont des contours superposés mal rendus
const regular = font(400);
const medium = font(400);

export const COLORS = {
  ivory: '#F8F5EF',
  champagne: '#E9DFD2',
  sand: '#D8C8B7',
  gold: '#A8916E', // or mat, discret
  goldLight: '#CDBA9A',
  espresso: '#332820',
};

const MSIZE = 92;
// Anneau « fil » : ovale incliné, fermé en bas par une petite boucle nouée.
const RING = (() => {
  const cx = 60, cy = 57, rx = 24, ry = 40, rot = (-10 * Math.PI) / 180;
  const P = (deg) => {
    const t = (deg * Math.PI) / 180;
    const x = rx * Math.cos(t), y = ry * Math.sin(t);
    return [cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)];
  };
  const f = (v) => Math.round(v * 100) / 100;
  // l'ovale part du bas (96°) et fait le tour jusqu'à 444°, se croisant au point bas
  let d = '';
  for (let a = 98; a <= 446; a += 3) {
    const [x, y] = P(a);
    d += (d ? ' L ' : 'M ') + f(x) + ' ' + f(y);
  }
  const [ex, ey] = P(446);
  // petite boucle nouée sous le croisement
  d += ` C ${f(ex + 1.5)} ${f(ey + 3)} ${f(ex + 4.2)} ${f(ey + 6.5)} ${f(ex + 1.2)} ${f(ey + 8.6)}`;
  d += ` C ${f(ex - 1.6)} ${f(ey + 10.4)} ${f(ex - 5)} ${f(ey + 7.4)} ${f(ex - 2.6)} ${f(ey + 4)}`;
  d += ` C ${f(ex - 1.6)} ${f(ey + 2.4)} ${f(ex - 1.2)} ${f(ey + 1)} ${f(ex - 2.4)} ${f(ey - 0.6)}`;
  return d;
})();

const r = (n) => Math.round(n * 100) / 100;
const n2 = (v) => String(Math.round(v * 100) / 100);
/** Sérialisation fiable (toPathData produit parfois des NaN) */
function pd(p) {
  return p.commands
    .map((c) =>
      c.type === 'Z' ? 'Z'
      : c.type === 'Q' ? `Q${n2(c.x1)} ${n2(c.y1)} ${n2(c.x)} ${n2(c.y)}`
      : c.type === 'C' ? `C${n2(c.x1)} ${n2(c.y1)} ${n2(c.x2)} ${n2(c.y2)} ${n2(c.x)} ${n2(c.y)}`
      : `${c.type}${n2(c.x)} ${n2(c.y)}`
    )
    .join('');
}

/** Texte espacé converti en un seul tracé, retourne { d, width, height } */
function textPath(f, text, size, tracking = 0) {
  let x = 0;
  const parts = [];
  const glyphs = f.stringToGlyphs(text);
  glyphs.forEach((g, i) => {
    const p = g.getPath(x, 0, size);
    parts.push(pd(p));
    x += (g.advanceWidth / f.unitsPerEm) * size;
    if (i < glyphs.length - 1) {
      x += (f.getKerningValue(g, glyphs[i + 1]) / f.unitsPerEm) * size;
      x += tracking * size;
    }
  });
  const bb = new opentype.Path();
  glyphs.forEach(() => {});
  const ascent = (f.tables.os2.sCapHeight / f.unitsPerEm) * size;
  return { d: parts.join(' '), width: x, capHeight: ascent };
}

/**
 * Monogramme : un M fin à fort contraste traversé par un O ovale tracé comme un fil.
 * Le fil passe DEVANT la jambe gauche du M et DERRIÈRE la jambe droite,
 * comme une maille qui se referme ; une petite boucle à la base évoque le point noué.
 */
function monogram({ size = 120, letter, ring, id, sw = 1.7 }) {
  const s = size / 120;
  const M = light.charToGlyph('M').getPath(0, 0, MSIZE);
  const bb = M.getBoundingBox();
  const mw = bb.x2 - bb.x1;
  const mh = bb.y2 - bb.y1;
  const tx = 60 - mw / 2 - bb.x1;
  const ty = 60 + mh / 2 - bb.y2 + 1;
  const mPath = pd(M);
  // Anneau : ellipse inclinée, ouverte en bas où le fil forme une petite boucle.
  const ringD = RING;

  return `
  <defs>
    <mask id="${id}-mM" maskUnits="userSpaceOnUse" x="0" y="0" width="120" height="120">
      <rect width="120" height="120" fill="#fff"/>
      <path d="${ringD}" fill="none" stroke="#000" stroke-width="${sw + 3.2}" clip-path="url(#${id}-left)"/>
    </mask>
    <mask id="${id}-mR" maskUnits="userSpaceOnUse" x="0" y="0" width="120" height="120">
      <rect width="120" height="120" fill="#fff"/>
      <g clip-path="url(#${id}-right)"><path transform="translate(${r(tx)} ${r(ty)})" d="${mPath}" fill="#000" stroke="#000" stroke-width="3.2"/></g>
    </mask>
    <clipPath id="${id}-left"><rect x="0" y="0" width="60" height="120"/></clipPath>
    <clipPath id="${id}-right"><rect x="60" y="0" width="60" height="120"/></clipPath>
  </defs>
  <g transform="scale(${s})">
    <path d="${ringD}" fill="none" stroke="${ring}" stroke-width="${sw}" stroke-linecap="round" mask="url(#${id}-mR)"/>
    <g mask="url(#${id}-mM)"><path transform="translate(${r(tx)} ${r(ty)})" d="${mPath}" fill="${letter}"/></g>
  </g>`;
}

function svg(w, h, body, bg) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${r(w)} ${r(h)}" width="${r(w)}" height="${r(h)}">${
    bg ? `<rect width="100%" height="100%" fill="${bg}"/>` : ''
  }${body}</svg>\n`;
}

const word = textPath(regular, 'MAILLE D’OR', 40, 0.24);
const tag = textPath(medium, 'MAISON DE CROCHET · FAIT MAIN', 9.5, 0.42);

function wordmark({ color, x = 0, y = 0, scale = 1 }) {
  return `<path transform="translate(${r(x)} ${r(y)}) scale(${scale})" d="${word.d}" fill="${color}"/>`;
}

const themes = {
  light: { letter: COLORS.espresso, ring: COLORS.gold, text: COLORS.espresso, sub: COLORS.gold, bg: COLORS.ivory },
  dark: { letter: COLORS.ivory, ring: COLORS.goldLight, text: COLORS.ivory, sub: COLORS.goldLight, bg: COLORS.espresso },
};

for (const [name, t] of Object.entries(themes)) {
  // 1. Logo principal : monogramme centré au-dessus du mot-symbole + signature
  {
    const W = Math.max(word.width, tag.width) + 40;
    const mono = 96;
    const H = mono + 22 + word.capHeight + 26 + 14 + 20;
    const mx = W / 2 - mono / 2;
    const wy = mono + 22 + word.capHeight + 10;
    const body = `<g transform="translate(${r(mx)} 10)">${monogram({ size: mono, letter: t.letter, ring: t.ring, id: `p${name}` })}</g>
      ${wordmark({ color: t.text, x: (W - word.width) / 2, y: wy })}
      <line x1="${r(W / 2 - 18)}" y1="${r(wy + 13)}" x2="${r(W / 2 + 18)}" y2="${r(wy + 13)}" stroke="${t.sub}" stroke-width="0.6"/>
      <path transform="translate(${r((W - tag.width) / 2)} ${r(wy + 32)})" d="${tag.d}" fill="${t.sub}"/>`;
    fs.writeFileSync(path.join(outDir, `logo-principal-${name}.svg`), svg(W, wy + 44, body));
  }
  // 2. Logo secondaire : horizontal, monogramme + mot-symbole
  {
    const mono = 64;
    const gap = 18;
    const W = mono + gap + 1 + gap + word.width + 8;
    const H = mono + 8;
    const body = `<g transform="translate(4 4)">${monogram({ size: mono, letter: t.letter, ring: t.ring, id: `s${name}` })}</g>
      <line x1="${r(4 + mono + gap)}" y1="${r(H / 2 - 16)}" x2="${r(4 + mono + gap)}" y2="${r(H / 2 + 16)}" stroke="${t.sub}" stroke-width="0.6"/>
      ${wordmark({ color: t.text, x: 4 + mono + gap * 2 + 1, y: H / 2 + word.capHeight / 2 })}`;
    fs.writeFileSync(path.join(outDir, `logo-secondaire-${name}.svg`), svg(W, H, body));
  }
  // 3. Mot-symbole seul (en-tête du site)
  fs.writeFileSync(
    path.join(outDir, `mot-symbole-${name}.svg`),
    svg(word.width + 4, word.capHeight + 4, wordmark({ color: t.text, x: 2, y: word.capHeight + 2 }))
  );
  // 4. Monogramme seul
  fs.writeFileSync(path.join(outDir, `monogramme-${name}.svg`), svg(120, 120, monogram({ size: 120, letter: t.letter, ring: t.ring, id: `m${name}` })));
  // 5. Icône (favicon / réseaux sociaux) sur fond plein
  fs.writeFileSync(
    path.join(outDir, `icone-${name}.svg`),
    svg(512, 512, `<rect width="512" height="512" fill="${t.bg}"/><g transform="translate(76 76)">${monogram({ size: 360, letter: t.letter, ring: t.ring, id: `i${name}`, sw: 2.8 })}</g>`)
  );
}

// Données pour le composant React (tracés partagés)
const M = light.charToGlyph('M').getPath(0, 0, MSIZE);
const bb = M.getBoundingBox();
fs.writeFileSync(
  path.join(outDir, '..', '..', 'src', 'components', 'brand', 'brand-paths.json'),
  JSON.stringify(
    {
      word: { d: word.d, width: r(word.width), capHeight: r(word.capHeight) },
      monogram: {
        ring: RING,
        m: pd(M),
        tx: r(60 - (bb.x2 - bb.x1) / 2 - bb.x1),
        ty: r(60 + (bb.y2 - bb.y1) / 2 - bb.y2 + 1),
      },
    },
    null,
    1
  )
);
console.log('brand ok');
