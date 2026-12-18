import { describe, expect, it } from "vitest";
import { initialPhase, phaseForStatus } from "@/components/onboarding/step-server";

// Regression: a server whose provisioning failed (status "error") used to
// leave onboarding step 2 on "Health checks passing" with a spinner forever.
describe("onboarding server step phases", () => {
  it("moves to ready on running and to failed on error", () => {
    expect(phaseForStatus("running")).toBe("ready");
    expect(phaseForStatus("error")).toBe("failed");
  });

  it("keeps polling while the server is still coming up", () => {
    for (const status of ["provisioning", "pending", "starting"]) {
      expect(phaseForStatus(status), status).toBeNull();
    }
  });

  it("opens a failed existing server on the retry screen", () => {
    expect(initialPhase(null)).toBe("form");
    expect(initialPhase({ status: "error" })).toBe("failed");
    expect(initialPhase({ status: "running" })).toBe("ready");
    expect(initialPhase({ status: "provisioning" })).toBe("ready");
  });
});
