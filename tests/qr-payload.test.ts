import { describe, it, expect } from "vitest";
import { normalizeLink, wifiPayload, emailPayload, phonePayload, buildPayload, contrastRatio, QR_MAX_CHARS } from "@/lib/browser/qr-payload";

describe("qr payloads", () => {
  it("normalises domain-like links and keeps https", () => {
    expect(normalizeLink("example.com/menu")).toBe("https://example.com/menu");
    expect(normalizeLink("https://example.com")).toBe("https://example.com");
  });
  it("rejects unsafe schemes and junk", () => {
    expect(normalizeLink("javascript:alert(1)")).toBeNull();
    expect(normalizeLink("data:text/html,hi")).toBeNull();
    expect(normalizeLink("not a link")).toBeNull();
    expect(normalizeLink("")).toBeNull();
  });
  it("escapes wifi separators", () => {
    expect(wifiPayload("Cafe;5G", "p:a,s\\s", "WPA")).toBe("WIFI:T:WPA;S:Cafe\\;5G;P:p\\:a\\,s\\\\s;;");
    expect(wifiPayload("OpenNet", "", "nopass")).toBe("WIFI:T:nopass;S:OpenNet;;");
    expect(wifiPayload("", "x", "WPA")).toBeNull();
    expect(wifiPayload("Net", "", "WPA")).toBeNull();
  });
  it("builds mailto and tel payloads with validation", () => {
    expect(emailPayload("a@b.com", "Hi there")).toContain("mailto:a@b.com?subject=Hi+there");
    expect(emailPayload("nope")).toBeNull();
    expect(phonePayload("+977 98-12345678")).toBe("tel:+9779812345678");
    expect(phonePayload("abc")).toBeNull();
  });
  it("buildPayload reports friendly errors and caps length", () => {
    expect(buildPayload("link", { link: "example.com" })).toEqual({ payload: "https://example.com" });
    expect("error" in buildPayload("wifi", { ssid: "" })).toBe(true);
    expect("error" in buildPayload("text", { text: "x".repeat(QR_MAX_CHARS + 1) })).toBe(true);
  });
  it("contrast ratio: black on white is 21, same colour is 1", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 0);
    expect(contrastRatio("#123456", "#123456")).toBeCloseTo(1, 5);
    expect(contrastRatio("red", "#fff")).toBeNull();
  });
});
