// One section of the docs (Hallmark redesign): the head held on four of twelve
// columns (sticky from lg), the reference text on the next eight at a reading
// measure, under a hairline. The id stays on the section for the anchors.
export function DocSection({
  id,
  title,
  children,
}: {
  id: string;
  title: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-20 border-t border-border py-16 md:py-20">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:gap-x-10">
        <div className="min-w-0 lg:col-span-4">
          <h2 className="max-w-[13ch] font-display text-4xl leading-[1.05] tracking-tight text-foreground [overflow-wrap:break-word] md:text-5xl lg:sticky lg:top-28">
            {title}
          </h2>
        </div>
        <div className="min-w-0 lg:col-span-8 [&_dd]:max-w-[68ch] [&_p]:max-w-[68ch]">
          {children}
        </div>
      </div>
    </section>
  );
}

/** The "On this page" list of the docs hero: one ruled row per section. */
export function DocsToc({
  label,
  items,
}: {
  label: string;
  items: { href: string; label: string }[];
}) {
  return (
    <nav aria-label={label}>
      <ul className="border-t border-foreground/80">
        {items.map((it) => (
          <li key={it.href} className="border-b border-input">
            <a
              href={it.href}
              className="flex min-h-11 items-center rounded-sm text-base text-foreground transition-colors hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              {it.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
