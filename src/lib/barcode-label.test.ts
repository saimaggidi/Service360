import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { clampLabelDimensions, encodeCode128B } from "./barcode-label.ts";

describe("Code 128B Barcode Encoder & Label Dimensions", () => {
  it("encodes ASCII input with Code 128B start (104), mod-103 checksum, and stop (2331112)", () => {
    const result = encodeCode128B("A");
    // Start B = 211214 (6 segments), 'A' = code 33 = 111323 (6 segments),
    // checksum = (104 + 33 * 1) % 103 = 34 = 131123 (6 segments), Stop = 2331112 (7 segments)
    assert.equal(result.segments.length, 6 + 6 + 6 + 7);
    assert.equal(
      result.segments.slice(0, 6).map((s) => s.width).join(""),
      "211214",
    );
    assert.equal(
      result.segments.slice(6, 12).map((s) => s.width).join(""),
      "111323",
    );
    assert.equal(
      result.segments.slice(12, 18).map((s) => s.width).join(""),
      "131123",
    );
    assert.equal(
      result.segments.slice(18).map((s) => s.width).join(""),
      "2331112",
    );
    assert.equal(result.totalModules, 11 * 3 + 13);
  });

  it("strips non-ASCII characters and falls back cleanly on empty input", () => {
    const empty = encodeCode128B("");
    const fallback = encodeCode128B("000000");
    assert.deepEqual(empty, fallback);

    const withUnicode = encodeCode128B("BC₹123");
    const clean = encodeCode128B("BC123");
    assert.deepEqual(withUnicode, clean);
  });

  it("clamps label dimensions to valid physical bounds", () => {
    assert.deepEqual(clampLabelDimensions(10, 5), { widthMm: 30, heightMm: 15 });
    assert.deepEqual(clampLabelDimensions(300, 250), { widthMm: 150, heightMm: 150 });
    assert.deepEqual(clampLabelDimensions(Number.NaN, 0), { widthMm: 50, heightMm: 30 });
    assert.deepEqual(clampLabelDimensions(50, 30), { widthMm: 50, heightMm: 30 });
  });
});
