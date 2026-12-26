"use client";

import { useState, type ReactNode } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Locale } from "@/lib/i18n/locales";
import { CodeSnippet } from "./code-snippet";

export interface ConfigTab {
  key: string;
  label: string;
  /** Rendered on the server: never import the logo set here. */
  logo: ReactNode;
  title: string;
  code: string;
  language: string;
}

interface ConfigTabsProps {
  tabs: ConfigTab[];
  locale: Locale;
  label: string;
  foot: string;
}

/** The client configs, one tab per client. Data and logos come from HeroConfigCard. */
export function ConfigTabs({ tabs, locale, label, foot }: ConfigTabsProps) {
  const [active, setActive] = useState(tabs[0].key);
  const current = tabs.find((t) => t.key === active) ?? tabs[0];

  return (
    <figure className="flex w-full min-w-0 flex-col gap-4">
      <p className="min-w-0 truncate font-display text-2xl tracking-tight text-foreground">
        {current.title}
      </p>

      <Tabs value={active} onValueChange={setActive} className="flex min-w-0 flex-1 flex-col">
        <TabsList
          variant="underline"
          aria-label={label}
          className="scroll-fade-x h-11 w-full gap-5 pr-10 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {tabs.map((t) => (
            <TabsTrigger key={t.key} value={t.key} className="shrink-0">
              {t.logo}
              {t.label}
            </TabsTrigger>
          ))}
        </TabsList>
        {tabs.map((t) => (
          <TabsContent key={t.key} value={t.key} className="mt-4 min-w-0">
            <CodeSnippet
              code={t.code}
              language={t.language}
              locale={locale}
              tone="ink"
              codeClassName="h-64 overflow-auto whitespace-pre p-5 pr-16 text-[0.8125rem] leading-relaxed [scrollbar-color:hsl(var(--input))_transparent] [scrollbar-width:thin]"
            />
          </TabsContent>
        ))}
      </Tabs>

      <figcaption className="text-sm text-muted-foreground">{foot}</figcaption>
    </figure>
  );
}
