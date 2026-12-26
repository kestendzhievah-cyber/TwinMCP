import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { getBrandLogo } from "@/components/brand/brand-logo";
import { walletFacts } from "@/components/pricing/wallet-copy";
import { CATALOG_ROUNDED } from "@/lib/servers/catalog-size";

// Node runtime on purpose: the card has no dynamic input, so Next pre-renders
// it once at build time, when src/app/fonts is on disk (no network fetch, and
// nothing to read at request time in the standalone image).

// Every figure comes from the wallet facts (docs/DESIGN.md "Copy rules").
const FACTS = walletFacts("en");

export const alt = `TwinMCP: host any MCP server. Start with ${FACTS.signupCredit} free.`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// "Clear sky" (docs/DESIGN.md, spec §2.1): a white card on the light-blue page,
// navy ink, one rose figure, the offer pill, and the clients it works with.
// Hex constants, not tokens: Satori renders outside the CSS (the design-tokens
// guard exempts this file).
const PAGE = "#F3F8FF";
const CARD = "#FFFFFF";
const INK = "#0B1F3A";
const MUTED = "#3D5272";
const RULE = "#D2DEEE";
const PRIMARY = "#C2255C";

// Satori has no font fallback chain of its own: these names are the static OFL
// faces in src/app/fonts, cut from the site's variable fonts (Hanken Grotesk
// Medium for text; Newsreader Medium at opsz 60 for the headline, SemiBold at
// opsz 24 for the wordmark, as the header draws it).
const SANS = "Hanken Grotesk";
const DISPLAY = "Newsreader";

type CardFont = { name: string; data: ArrayBuffer; weight: 500 | 600; style: "normal" };

// Missing or unreadable fonts must never break the build: fall back to the
// renderer's default face rather than throwing.
async function loadFonts(): Promise<CardFont[]> {
  const dir = join(process.cwd(), "src", "app", "fonts");
  try {
    const [sans, display, wordmark] = await Promise.all([
      readFile(join(dir, "HankenGrotesk-Medium.ttf")),
      readFile(join(dir, "Newsreader-Medium.ttf")),
      readFile(join(dir, "Newsreader-SemiBold.ttf")),
    ]);
    const buf = (b: Buffer) =>
      b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
    return [
      { name: SANS, data: buf(sans), weight: 500, style: "normal" },
      { name: DISPLAY, data: buf(display), weight: 500, style: "normal" },
      { name: DISPLAY, data: buf(wordmark), weight: 600, style: "normal" },
    ];
  } catch {
    return [];
  }
}

// "Works with" row: unmodified marks with their names (spec §7.3). VS Code is
// text only (no Microsoft icon); black-only marks take the ink colour.
const CLIENTS: { key: string | null; label: string }[] = [
  { key: "cursor", label: "Cursor" },
  { key: "claude-code", label: "Claude Code" },
  { key: null, label: "VS Code" },
  { key: "windsurf", label: "Windsurf" },
  { key: "cline", label: "Cline" },
  { key: "zed", label: "Zed" },
];

function ClientMark({ slug }: { slug: string }) {
  const def = getBrandLogo(slug);
  if (!def) return null;
  return (
    <svg width={28} height={28} viewBox="0 0 24 24">
      <path d={def.path} fill={def.hex ? `#${def.hex}` : INK} />
    </svg>
  );
}

// The TwinMCP mark, as drawn by components/marketing/logo.tsx: a navy tile
// holding a T in two pieces, the left arm and stem in the card colour, the
// right arm in rose.
function Mark({ size: s }: { size: number }) {
  return (
    <svg width={s} height={s} viewBox="0 0 32 32">
      <rect width="32" height="32" rx="8" fill={INK} />
      <rect x="6.5" y="8" width="12" height="5" rx="1" fill={CARD} />
      <rect x="13.5" y="8" width="5" height="16.5" rx="1" fill={CARD} />
      <rect x="19.5" y="8" width="6" height="5" rx="1" fill={PRIMARY} />
    </svg>
  );
}

export default async function OpengraphImage() {
  const fonts = await loadFonts();

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: PAGE,
          padding: "56px 72px 48px",
          fontFamily: SANS,
          fontWeight: 500,
          color: INK,
        }}
      >
        {/* top line: logo left, site right */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <Mark size={48} />
            <div
              style={{
                fontFamily: DISPLAY,
                fontWeight: 600,
                fontSize: 38,
                letterSpacing: "-0.015em",
              }}
            >
              TwinMCP
            </div>
          </div>
          <div style={{ fontSize: 22, color: MUTED }}>twinmcp.fr</div>
        </div>

        {/* headline, lead, the offer and its terms */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start" }}>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              fontFamily: DISPLAY,
              fontWeight: 500,
              fontSize: 84,
              lineHeight: 1.02,
              letterSpacing: "-0.02em",
            }}
          >
            <div>Host any MCP server.</div>
            <div>{`Start with ${FACTS.signupCredit} free.`}</div>
          </div>
          <div
            style={{ marginTop: 24, fontSize: 28, lineHeight: 1.35, color: MUTED, maxWidth: 940 }}
          >
            {`${CATALOG_ROUNDED}+ ready-to-run MCPs, each in its own isolated sandbox behind one URL.`}
          </div>
          <div style={{ marginTop: 18, fontSize: 24, color: PRIMARY }}>
            {`${FACTS.signupCredit} free credit, no card`}
          </div>
        </div>

        {/* works with */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 28,
            borderTop: `1px solid ${RULE}`,
            paddingTop: 22,
            fontSize: 20,
          }}
        >
          <div style={{ fontSize: 18, color: MUTED }}>Works with</div>
          {CLIENTS.map((c) => (
            <div key={c.label} style={{ display: "flex", alignItems: "center", gap: 10 }}>
              {c.key && <ClientMark slug={c.key} />}
              <span>{c.label}</span>
            </div>
          ))}
        </div>
      </div>
    ),
    {
      ...size,
      fonts,
    }
  );
}
