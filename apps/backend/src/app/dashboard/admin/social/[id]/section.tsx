import type { ReactNode } from "react";

/** A page section: a ruled top, the head in the display face, one muted line under it. */
export function Section({
  title,
  note,
  children,
  id,
}: {
  title: string;
  note?: string;
  children: ReactNode;
  id?: string;
}) {
  const headId = `section-${title.toLowerCase().replace(/[^a-z]+/g, "-")}`;
  return (
    <section id={id} aria-labelledby={headId} className="border-t border-input pt-6">
      <h2 id={headId} className="font-display text-xl">
        {title}
      </h2>
      {note && <p className="mt-1 max-w-3xl text-sm text-muted-foreground">{note}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}
