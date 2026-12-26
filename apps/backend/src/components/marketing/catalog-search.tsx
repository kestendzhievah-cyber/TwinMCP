"use client";

import Link from "next/link";
import type { Route } from "next";
import { useDeferredValue, useId, useMemo, useState } from "react";
import { Search } from "lucide-react";

/** One published MCP: slug, name, index of its category in `categories`. */
export type CatalogRow = readonly [slug: string, name: string, category: number];

interface CatalogSearchProps {
  rows: CatalogRow[];
  categories: string[];
  base: string;
  copy: {
    label: string;
    placeholder: string;
    none: string;
    noneHint: string;
    count: string;
  };
}

const MAX_RESULTS = 6;

const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

/** Names that start with the query first, then a word that does, then the rest. */
function search(rows: CatalogRow[], query: string): CatalogRow[] {
  const q = fold(query.trim());
  if (!q) return [];
  const ranked: [number, CatalogRow][] = [];
  for (const row of rows) {
    const name = fold(row[1]);
    const at = name.indexOf(q);
    if (at === 0) ranked.push([0, row]);
    else if (at > 0) ranked.push([/[a-z0-9]/.test(name[at - 1]) ? 2 : 1, row]);
    else if (row[0].includes(q)) ranked.push([3, row]);
  }
  return ranked.sort((a, b) => a[0] - b[0]).map(([, row]) => row);
}

/** "Is my tool there?", answered on the page: names only, no logo download. */
export function CatalogSearch({ rows, categories, base, copy }: CatalogSearchProps) {
  const id = useId();
  const [query, setQuery] = useState("");
  const deferred = useDeferredValue(query);
  const found = useMemo(() => search(rows, deferred), [rows, deferred]);
  const asked = deferred.trim() !== "";

  return (
    <div className="w-full max-w-xl">
      <label htmlFor={id} className="sr-only">
        {copy.label}
      </label>
      <div className="relative">
        <Search
          aria-hidden
          className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground"
        />
        <input
          id={id}
          type="search"
          autoComplete="off"
          spellCheck={false}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={copy.placeholder}
          className="h-14 w-full rounded-xl border border-input bg-card pl-12 pr-4 text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-background focus-visible:ring-offset-2 focus-visible:ring-offset-foreground"
        />
      </div>
      <p role="status" className="sr-only">
        {asked ? copy.count.replace("{n}", String(found.length)) : ""}
      </p>
      {asked && (
        <div className="mt-2 overflow-hidden rounded-xl border border-border bg-card text-foreground">
          {found.length > 0 ? (
            <ul>
              {found.slice(0, MAX_RESULTS).map(([slug, name, category]) => (
                <li key={slug} className="border-b border-border last:border-b-0">
                  <Link
                    href={`${base}/${slug}` as Route}
                    prefetch={false}
                    data-cta-location="marketplace_search"
                    className="flex min-h-12 items-center justify-between gap-4 px-4 py-2.5 hover:bg-accent focus-visible:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                  >
                    <span className="min-w-0 truncate text-base font-medium">{name}</span>
                    <span className="shrink-0 text-sm text-muted-foreground">
                      {categories[category]}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-4 py-3.5 text-base">
              {copy.none} <span className="text-muted-foreground">{copy.noneHint}</span>
            </p>
          )}
        </div>
      )}
    </div>
  );
}
