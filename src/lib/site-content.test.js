import { describe, expect, test } from "bun:test";
import { countdown, safeContentLink } from "./site-content";
describe("editable content", () => {
  test("counts down to November 9, 2026", () => {
    expect(countdown("2026-11-09T00:00:00Z", Date.parse("2026-11-08T00:00:00Z"))).toEqual({ days: 1, hours: 0, minutes: 0, seconds: 0 });
  });
  test("rejects executable links", () => {
    expect(safeContentLink("javascript:alert(1)", "/")).toBe("/");
    expect(safeContentLink("https://www.twitch.tv/enc_en")).toBe("https://www.twitch.tv/enc_en");
  });
});