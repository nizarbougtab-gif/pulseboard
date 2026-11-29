import { describe, expect, it } from "vitest";
import { mayContainFullName } from "./privacyHints";

describe("pseudonymization hint", () => {
  it("flags a likely full patient name without blocking entry", () => {
    expect(mayContainFullName("Patient Awa Ndiaye, observation fictive")).toBe(true);
    expect(mayContainFullName("Mme Émilie Diop")).toBe(true);
  });

  it("does not flag ordinary clinical labels", () => {
    expect(mayContainFullName("Pneumopathie communautaire")).toBe(false);
    expect(mayContainFullName("Crise d’asthme, évolution favorable")).toBe(false);
  });
});
