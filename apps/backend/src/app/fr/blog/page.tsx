import type { Metadata } from "next";
import { JsonLd } from "@/components/seo/json-ld";
import { breadcrumbListSchema } from "@/lib/seo/schema";
import { BlogIndex } from "@/components/blog/blog-index";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://twinmcp.fr";

export const metadata: Metadata = {
  title: "Blog — TwinMCP (Français)",
  description:
    "Plongées techniques, tutoriels, et retours d'expérience sur Model Context Protocol, les agents de codage IA, et les runtimes qui les font tourner.",
  alternates: {
    canonical: "/fr/blog",
    languages: { en: "/blog", fr: "/fr/blog", "x-default": "/blog" },
  },
  openGraph: {
    title: "Blog TwinMCP (FR)",
    description:
      "Plongées techniques, tutoriels, et retours d'expérience sur MCP et les agents de codage IA.",
    url: `${SITE_URL}/fr/blog`,
    locale: "fr_FR",
  },
};

const FR_POSTS = [
  {
    slug: "smithery-alternatives",
    title: "Les meilleures alternatives à Smithery pour héberger un serveur MCP (2026)",
    description:
      "Vous cherchez une alternative à Smithery ? Comparez les runtimes MCP gérés, les registres publics, l'auto-hébergement et le serverless — avec un tableau de décision : code privé, isolation, secrets, clés API.",
    publishedAt: "2026-10-01",
    readingTimeMinutes: 10,
    tags: ["mcp", "smithery", "alternatives", "hébergement", "comparaison"],
  },
  {
    slug: "managed-vs-self-hosted-mcp",
    title: "Serveur MCP géré vs auto-hébergé : les vrais compromis (2026)",
    description:
      "Vos serveurs MCP doivent-ils tourner sur une plateforme gérée ou sur votre propre infrastructure ? Comparaison lucide du coût, de l'exploitation, de l'isolation, de la sécurité et du passage à l'échelle — et le point de bascule où chacun l'emporte.",
    publishedAt: "2026-10-01",
    readingTimeMinutes: 10,
    tags: ["mcp", "hébergement", "auto-hébergé", "géré", "comparaison"],
  },
  {
    slug: "what-is-mcp",
    title: "Qu'est-ce que Model Context Protocol ? Le guide complet 2026",
    description:
      "MCP expliqué depuis zéro — ce que c'est, pourquoi Anthropic l'a construit, comment clients et serveurs communiquent, et ce que vous pouvez en faire aujourd'hui.",
    publishedAt: "2026-05-10",
    readingTimeMinutes: 14,
    tags: ["mcp", "anthropic", "agents-ia", "fondamentaux"],
  },
  {
    slug: "mcp-server-hosting",
    title: "Hébergement de serveurs MCP en 2026 : auto-hébergé vs géré, comparaison",
    description:
      "Où devraient réellement tourner vos serveurs Model Context Protocol ? Comparaison entre stdio local, Docker sur VPS, Cloudflare Workers, Smithery, et runtimes gérés comme TwinMCP.",
    publishedAt: "2026-05-10",
    readingTimeMinutes: 16,
    tags: ["mcp", "hébergement", "déploiement", "comparaison"],
  },
  {
    slug: "build-mcp-server",
    title: "Comment construire un serveur Model Context Protocol (étape par étape)",
    description:
      "Construisez un serveur MCP fonctionnel depuis zéro en TypeScript : outils, ressources, prompts, transport, déploiement, et connexion à Cursor et Claude Code. Code complet, aucun raccourci.",
    publishedAt: "2026-05-10",
    readingTimeMinutes: 18,
    tags: ["mcp", "tutoriel", "typescript", "sdk"],
  },
];

const collectionSchema = {
  "@context": "https://schema.org",
  "@type": "Blog",
  name: "Blog TwinMCP (Français)",
  url: `${SITE_URL}/fr/blog`,
  description:
    "Articles sur Model Context Protocol, les agents de codage IA, et les runtimes qui les font tourner.",
  inLanguage: "fr",
  publisher: { "@id": `${SITE_URL}/#organization` },
};

export default function FrBlogIndexPage() {
  return (
    <>
      <JsonLd
        data={[
          breadcrumbListSchema([
            { name: "Accueil", url: "/fr" },
            { name: "Blog", url: "/fr/blog" },
          ]),
          collectionSchema,
        ]}
      />

      <BlogIndex
        crumbsLabel="Fil d’Ariane"
        crumbs={[{ label: "Accueil", href: "/fr" }, { label: "Blog" }]}
        title="Blog"
        lead="Plongées techniques, tutoriels, et retours d’expérience sur Model Context Protocol, les agents de codage IA, et les runtimes qui les font tourner."
        posts={FR_POSTS.map((post) => ({
          slug: post.slug,
          href: `/fr/blog/${post.slug}`,
          title: post.title,
          description: post.description,
          publishedAt: post.publishedAt,
          date: new Date(post.publishedAt).toLocaleDateString("fr-FR", {
            year: "numeric",
            month: "long",
            day: "numeric",
          }),
          minRead: (
            <>
              <span className="tabular-nums">{post.readingTimeMinutes}</span> min de lecture
            </>
          ),
          tags: post.tags,
        }))}
      />
    </>
  );
}
