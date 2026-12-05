import paths from './brand-paths.json';

/**
 * Identité MAILLE D'OR en SVG vectoriel (tracés générés par scripts/build-brand.mjs).
 * Le M et le fil du O sont entrelacés : le fil passe devant la jambe gauche et derrière la droite.
 */
export function Monogram({
  className,
  letterColor = 'currentColor',
  ringColor = '#A8916E',
  id = 'mono',
  strokeWidth = 2.4,
  title = 'MAILLE D’OR',
}: {
  className?: string;
  letterColor?: string;
  ringColor?: string;
  id?: string;
  strokeWidth?: number;
  title?: string;
}) {
  const { ring, m, tx, ty } = paths.monogram;
  return (
    <svg viewBox="0 0 120 120" className={className} role="img" aria-label={title}>
      <defs>
        <clipPath id={`${id}-l`}>
          <rect x="0" y="0" width="60" height="120" />
        </clipPath>
        <clipPath id={`${id}-r`}>
          <rect x="60" y="0" width="60" height="120" />
        </clipPath>
        <mask id={`${id}-mm`} maskUnits="userSpaceOnUse" x="0" y="0" width="120" height="120">
          <rect width="120" height="120" fill="#fff" />
          <path d={ring} fill="none" stroke="#000" strokeWidth={strokeWidth + 3.2} clipPath={`url(#${id}-l)`} />
        </mask>
        <mask id={`${id}-mr`} maskUnits="userSpaceOnUse" x="0" y="0" width="120" height="120">
          <rect width="120" height="120" fill="#fff" />
          <g clipPath={`url(#${id}-r)`}>
            <path transform={`translate(${tx} ${ty})`} d={m} fill="#000" stroke="#000" strokeWidth="3.2" />
          </g>
        </mask>
      </defs>
      <path d={ring} fill="none" stroke={ringColor} strokeWidth={strokeWidth} strokeLinecap="round" mask={`url(#${id}-mr)`} />
      <g mask={`url(#${id}-mm)`}>
        <path transform={`translate(${tx} ${ty})`} d={m} fill={letterColor} />
      </g>
    </svg>
  );
}

export function Wordmark({ className, color = 'currentColor' }: { className?: string; color?: string }) {
  const { d, width, capHeight } = paths.word;
  return (
    <svg viewBox={`0 0 ${width + 4} ${capHeight + 4}`} className={className} role="img" aria-label="MAILLE D’OR">
      <path transform={`translate(2 ${capHeight + 2})`} d={d} fill={color} />
    </svg>
  );
}

/** Logo principal empilé (pied de page, pages de marque) */
export function LogoStacked({ className, dark = false, id = 'stack' }: { className?: string; dark?: boolean; id?: string }) {
  const text = dark ? '#F8F5EF' : '#332820';
  const ring = dark ? '#CDBA9A' : '#A8916E';
  return (
    <div className={`flex flex-col items-center ${className ?? ''}`}>
      <Monogram id={id} className="h-16 w-16" letterColor={text} ringColor={ring} />
      <Wordmark className="mt-4 h-4 w-auto" color={text} />
      <span className="mt-3 h-px w-8" style={{ background: ring }} />
      <span className="mt-3 text-[0.55rem] uppercase tracking-[0.42em]" style={{ color: ring }}>
        Maison de crochet · Fait main
      </span>
    </div>
  );
}
