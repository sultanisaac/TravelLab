import { describe, it, expect } from "vitest";
import { buildLocalizedUrl } from "@/i18n/url-builder";

describe("localized URL builder", () => {
  it("maps dynamic package detail route between ID and EN (both resolved and template pathname)", () => {
    expect(buildLocalizedUrl("/packages/umroh-plus-turki-12-hari", "en")).toBe(
      "/en/packages/umroh-plus-turki-12-hari",
    );
    expect(buildLocalizedUrl("/packages/umroh-plus-turki-12-hari", "id")).toBe(
      "/id/paket/umroh-plus-turki-12-hari",
    );
    expect(
      buildLocalizedUrl("/packages/[slug]", "en", undefined, "/id/paket/umroh-plus-turki-12-hari"),
    ).toBe("/en/packages/umroh-plus-turki-12-hari");
  });

  it("preserves query parameters on compare page toggle", () => {
    const params = new URLSearchParams("p=a,b,c");
    expect(buildLocalizedUrl("/compare", "en", params)).toBe("/en/compare?p=a%2Cb%2Cc");
    expect(buildLocalizedUrl("/compare", "id", params)).toBe("/id/bandingkan?p=a%2Cb%2Cc");
  });

  it("maps static category routes and home properly", () => {
    expect(buildLocalizedUrl("/packages/umrah", "id")).toBe("/id/paket/umroh");
    expect(buildLocalizedUrl("/packages/umrah", "en")).toBe("/en/packages/umrah");
    expect(buildLocalizedUrl("/", "id")).toBe("/id");
    expect(buildLocalizedUrl("/", "en")).toBe("/en");
  });
});
