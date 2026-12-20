import { BrandLogo, MCP_LOGO_KEY } from "@/components/brand/brand-logo";
import type { Locale } from "@/lib/i18n/locales";

// Every client the dashboard generates a config block for
// (lib/mcp/client-config.ts), in "works with" order. These are compatible
// clients, never "customers". VS Code is text only: Microsoft does not allow
// its icon here, so a plain word chip holds its place (no Copilot mark either).
const CLIENTS: { key: string; name: string; logo: string | null }[] = [
  { key: "cursor", name: "Cursor", logo: "cursor" },
  { key: "claude-code", name: "Claude Code", logo: "claude-code" },
  { key: "claude-desktop", name: "Claude Desktop", logo: "claude-desktop" },
  { key: "vscode", name: "VS Code", logo: null },
  { key: "windsurf", name: "Windsurf", logo: "windsurf" },
  { key: "cline", name: "Cline", logo: "cline" },
  { key: "zed", name: "Zed", logo: "zed" },
];

const COPY: Record<Locale, { eyebrow: string; list: string; any: string; caption: string }> = {
  en: {
    eyebrow: "Works with",
    list: "Compatible MCP clients",
    any: "Any MCP client",
    caption: "Works with these MCP clients: the dashboard writes the config for each one.",
  },
  fr: {
    eyebrow: "Compatible avec",
    list: "Clients MCP compatibles",
    any: "Tout client MCP",
    caption: "Compatible avec ces clients MCP : le tableau de bord écrit la config de chacun.",
  },
};

// A white strip under the hero: the clients across the container, the caption
// under them (it names what the row is, so no label sits above it).
export function IdeLogosBar({ locale = "en" }: { locale?: Locale }) {
  const t = COPY[locale];
  const items = [...CLIENTS, { key: "other", name: t.any, logo: MCP_LOGO_KEY }];
  return (
    <section aria-label={t.eyebrow} className="border-y border-border bg-card">
      <figure className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <ul
          aria-label={t.list}
          className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-4 lg:flex lg:items-center lg:justify-between lg:gap-x-8"
        >
          {items.map((c) => (
            <li
              key={c.key}
              className="flex min-w-0 items-center gap-2.5 text-base font-medium text-foreground"
            >
              {c.logo && <BrandLogo slug={c.logo} size={22} decorative className="shrink-0" />}
              {/* VS Code is text only: no substitute mark. */}
              <span className="truncate">{c.name}</span>
            </li>
          ))}
        </ul>
        <figcaption className="mt-6 text-sm text-muted-foreground">{t.caption}</figcaption>
      </figure>
    </section>
  );
}
