/**
 * Database Seed Script for TwinMCP Backend
 * Run with: pnpm db:seed
 */

import { PrismaClient, UserTier, ApiKeyStatus } from "@prisma/client";
import { hashApiKey } from "@twinmcp/core/auth";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding database...");

  // Create sample users
  const freeUser = await prisma.user.upsert({
    where: { email: "free@twinmcp.dev" },
    update: {},
    create: {
      email: "free@twinmcp.dev",
      name: "Free User",
      tier: UserTier.FREE,
    },
  });

  const proUser = await prisma.user.upsert({
    where: { email: "pro@twinmcp.dev" },
    update: {},
    create: {
      email: "pro@twinmcp.dev",
      name: "Pro User",
      tier: UserTier.PRO,
    },
  });

  const enterpriseUser = await prisma.user.upsert({
    where: { email: "enterprise@twinmcp.dev" },
    update: {},
    create: {
      email: "enterprise@twinmcp.dev",
      name: "Enterprise User",
      tier: UserTier.ENTERPRISE,
    },
  });

  console.log("✅ Created users");

  // Create API keys for users
  const freeApiKey = generateApiKey("FREE");
  await prisma.apiKey.upsert({
    where: { keyHash: freeApiKey.keyHash },
    update: {},
    create: {
      prefix: freeApiKey.prefix,
      keyHash: freeApiKey.keyHash,
      name: "Development Key",
      userId: freeUser.id,
      tier: UserTier.FREE,
      rateLimit: 100,
      status: ApiKeyStatus.ACTIVE,
    },
  });

  const proApiKey = generateApiKey("PRO");
  await prisma.apiKey.upsert({
    where: { keyHash: proApiKey.keyHash },
    update: {},
    create: {
      prefix: proApiKey.prefix,
      keyHash: proApiKey.keyHash,
      name: "Production Key",
      userId: proUser.id,
      tier: UserTier.PRO,
      rateLimit: 1000,
      status: ApiKeyStatus.ACTIVE,
    },
  });

  const enterpriseApiKey = generateApiKey("ENTERPRISE");
  await prisma.apiKey.upsert({
    where: { keyHash: enterpriseApiKey.keyHash },
    update: {},
    create: {
      prefix: enterpriseApiKey.prefix,
      keyHash: enterpriseApiKey.keyHash,
      name: "Enterprise Key",
      userId: enterpriseUser.id,
      tier: UserTier.ENTERPRISE,
      rateLimit: 10000,
      status: ApiKeyStatus.ACTIVE,
    },
  });

  console.log("✅ Created API keys");
  console.log("");
  console.log("🔑 API Keys (for development):");
  console.log(`   Free:        ${freeApiKey.apiKey}`);
  console.log(`   Pro:         ${proApiKey.apiKey}`);
  console.log(`   Enterprise:  ${enterpriseApiKey.apiKey}`);
  console.log("");

  // Create sample libraries
  const libraries = [
    {
      id: "/vercel/next.js",
      name: "Next.js",
      description: "The React Framework for Production",
      codeSnippets: 150,
      sourceReputation: "high",
      benchmarkScore: 95,
      repositoryUrl: "https://github.com/vercel/next.js",
      homepageUrl: "https://nextjs.org",
      tags: ["react", "framework", "ssr", "fullstack", "typescript"],
      versions: {
        create: [
          { version: "v14.2.0", isLatest: true },
          { version: "v14.1.0", isLatest: false },
          { version: "v13.5.0", isLatest: false },
        ],
      },
    },
    {
      id: "/facebook/react",
      name: "React",
      description: "A JavaScript library for building user interfaces",
      codeSnippets: 200,
      sourceReputation: "high",
      benchmarkScore: 98,
      repositoryUrl: "https://github.com/facebook/react",
      homepageUrl: "https://react.dev",
      tags: ["react", "ui", "library", "frontend", "typescript"],
      versions: {
        create: [
          { version: "v18.3.0", isLatest: true },
          { version: "v18.2.0", isLatest: false },
          { version: "v17.0.0", isLatest: false },
        ],
      },
    },
    {
      id: "/tailwindlabs/tailwindcss",
      name: "Tailwind CSS",
      description: "A utility-first CSS framework",
      codeSnippets: 80,
      sourceReputation: "medium",
      benchmarkScore: 85,
      repositoryUrl: "https://github.com/tailwindlabs/tailwindcss",
      homepageUrl: "https://tailwindcss.com",
      tags: ["css", "framework", "utility", "styling"],
      versions: {
        create: [
          { version: "v3.4.0", isLatest: true },
        ],
      },
    },
    {
      id: "/prisma/prisma",
      name: "Prisma",
      description: "Next-generation ORM for Node.js and TypeScript",
      codeSnippets: 120,
      sourceReputation: "high",
      benchmarkScore: 92,
      repositoryUrl: "https://github.com/prisma/prisma",
      homepageUrl: "https://prisma.io",
      tags: ["orm", "database", "typescript", "nodejs"],
      versions: {
        create: [
          { version: "v5.10.0", isLatest: true },
          { version: "v5.9.0", isLatest: false },
        ],
      },
    },
    {
      id: "/trpc/trpc",
      name: "tRPC",
      description: "End-to-end typesafe APIs made easy",
      codeSnippets: 60,
      sourceReputation: "high",
      benchmarkScore: 90,
      repositoryUrl: "https://github.com/trpc/trpc",
      homepageUrl: "https://trpc.io",
      tags: ["api", "typescript", "rpc", "typesafe"],
      versions: {
        create: [
          { version: "v11.0.0", isLatest: true },
          { version: "v10.0.0", isLatest: false },
        ],
      },
    },
  ];

  for (const lib of libraries) {
    const { versions, ...libData } = lib;
    await prisma.library.upsert({
      where: { id: libData.id },
      update: libData,
      create: {
        ...libData,
        versions: versions,
      },
    });
  }

  console.log("✅ Created libraries");

  // Create sample code snippets
  const nextJsVersion = await prisma.libraryVersion.findFirst({
    where: { libraryId: "/vercel/next.js", isLatest: true },
  });

  if (nextJsVersion) {
    await prisma.codeSnippet.createMany({
      data: [
        {
          libraryId: "/vercel/next.js",
          versionId: nextJsVersion.id,
          title: "Next.js App Router Basic Page",
          description: "Basic page component in App Router",
          code: 'export default function Page() {\n  return <h1>Hello, Next.js!</h1>;\n}',
          language: "tsx",
          tags: ["app-router", "page", "basic"],
        },
        {
          libraryId: "/vercel/next.js",
          versionId: nextJsVersion.id,
          title: "Next.js Server Component with Data Fetching",
          description: "Fetching data in a Server Component",
          code: 'async function getData() {\n  const res = await fetch("https://api.example.com/data");\n  return res.json();\n}\n\nexport default async function Page() {\n  const data = await getData();\n  return <main>{data.title}</main>;\n}',
          language: "tsx",
          tags: ["app-router", "server-component", "data-fetching"],
        },
        {
          libraryId: "/vercel/next.js",
          versionId: nextJsVersion.id,
          title: "Next.js Server Action",
          description: "Server-side form handling with Server Actions",
          code: '"use server"\n\nexport async function submitForm(formData: FormData) {\n  const name = formData.get("name") as string;\n  await db.user.create({ data: { name } });\n  revalidatePath("/users");\n}',
          language: "ts",
          tags: ["server-actions", "forms", "mutations"],
        },
      ],
      skipDuplicates: true,
    });
  }

  const reactVersion = await prisma.libraryVersion.findFirst({
    where: { libraryId: "/facebook/react", isLatest: true },
  });

  if (reactVersion) {
    await prisma.codeSnippet.createMany({
      data: [
        {
          libraryId: "/facebook/react",
          versionId: reactVersion.id,
          title: "React useState Hook",
          description: "Basic state management with useState",
          code: "import { useState } from 'react';\n\nfunction Counter() {\n  const [count, setCount] = useState(0);\n  return (\n    <button onClick={() => setCount(count + 1)}>\n      Count: {count}\n    </button>\n  );\n}",
          language: "tsx",
          tags: ["hooks", "state", "useState"],
        },
        {
          libraryId: "/facebook/react",
          versionId: reactVersion.id,
          title: "React useEffect Hook",
          description: "Side effects with useEffect",
          code: "import { useEffect, useState } from 'react';\n\nfunction UserProfile({ userId }: { userId: string }) {\n  const [user, setUser] = useState(null);\n\n  useEffect(() => {\n    fetch(`/api/users/${userId}`)\n      .then(res => res.json())\n      .then(data => setUser(data));\n  }, [userId]);\n\n  return user ? <div>{user.name}</div> : <div>Loading...</div>;\n}",
          language: "tsx",
          tags: ["hooks", "effects", "useEffect", "data-fetching"],
        },
      ],
      skipDuplicates: true,
    });
  }

  // Create sample info snippets
  await prisma.infoSnippet.createMany({
    data: [
      {
        libraryId: "/vercel/next.js",
        versionId: nextJsVersion?.id,
        title: "Next.js 14 App Router Migration",
        content: "The App Router is a new paradigm for building Next.js applications. Key changes include: Server Components by default, nested layouts, streaming, and more. Migration from Pages Router involves restructuring your file system and updating data fetching patterns.",
        category: "migration",
      },
      {
        libraryId: "/vercel/next.js",
        versionId: nextJsVersion?.id,
        title: "Next.js Server Actions",
        content: "Server Actions allow you to define server-side functions that can be called directly from Client Components. They are defined with 'use server' directive and provide a secure way to mutate data without creating API routes.",
        category: "features",
      },
    ],
    skipDuplicates: true,
  });

  console.log("✅ Created code snippets and info snippets");
  console.log("");
  console.log("🎉 Database seeding completed!");
}

function generateApiKey(tier: string): { apiKey: string; prefix: string; keyHash: string } {
  const prefix = "ctx7sk";
  const randomPart = generateRandomString(32);
  const apiKey = `${prefix}_${randomPart}`;
  const keyHash = hashApiKey(apiKey);
  return { apiKey, prefix, keyHash };
}

function generateRandomString(length: number): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-";
  let result = "";
  const randomBytes = new Uint8Array(length);
  crypto.getRandomValues(randomBytes);
  for (let i = 0; i < length; i++) {
    result += chars[randomBytes[i] % chars.length];
  }
  return result;
}

main()
  .catch((e) => {
    console.error("❌ Seeding failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });