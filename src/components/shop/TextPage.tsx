export function TextPage({ eyebrow, title, text }: { eyebrow: string; title: string; text: string }) {
  return (
    <article className="mx-auto max-w-2xl px-6 pb-28 pt-16 md:pt-24">
      <p className="eyebrow text-center">{eyebrow}</p>
      <h1 className="mt-5 text-center text-5xl md:text-6xl">{title}</h1>
      <div className="mx-auto mt-6 h-px w-10 bg-gold" />
      <div className="prose-luxe mt-14 text-[1rem]">
        {text.split(/\n{2,}/).map((p, i) => (
          <p key={i} className="whitespace-pre-line">{p}</p>
        ))}
      </div>
    </article>
  );
}
