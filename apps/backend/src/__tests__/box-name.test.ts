import { describe, expect, it } from "vitest";
import { boxNameFor } from "@/lib/upstash/box-name";

// Regression: boxes were named `twinmcp-<slug>`, so a slug reused after a
// database reset collided with a leftover box and provisioning failed with
// 'Box name "twinmcp-my-mcp" is already in use'.
describe("boxNameFor", () => {
  it("adds a piece of the server id to the slug", () => {
    expect(boxNameFor({ id: "736b55eb-dafd-4453-8cf6-cf3ea641dcad", slug: "my-mcp" })).toBe(
      "twinmcp-my-mcp-736b55eb"
    );
  });

  it("gives two servers with the same slug different names", () => {
    const a = boxNameFor({ id: "11111111-0000-0000-0000-000000000000", slug: "my-mcp" });
    const b = boxNameFor({ id: "22222222-0000-0000-0000-000000000000", slug: "my-mcp" });
    expect(a).not.toBe(b);
  });

  it("caps a long slug and never leaves a double dash", () => {
    const name = boxNameFor({ id: "abcdef12-0000", slug: `${"a".repeat(39)}-tail` });
    expect(name).toBe(`twinmcp-${"a".repeat(39)}-abcdef12`);
    expect(name.length).toBeLessThanOrEqual(57);
  });
});
