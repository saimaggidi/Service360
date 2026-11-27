import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { MEDIA_ACCEPT_ATTR, MEDIA_ENTITY_CONFIG } from "./media.config.ts";

describe("media.config", () => {
  it("exposes product media limits matching backend configuration", () => {
    const productConfig = MEDIA_ENTITY_CONFIG.product;
    assert.equal(productConfig.maxFiles, 8);
    assert.equal(productConfig.maxSizeMb, 10);
    assert.deepEqual(productConfig.mimeTypes, ["image/jpeg", "image/png", "image/webp"]);
    assert.equal(MEDIA_ACCEPT_ATTR, "image/jpeg,image/png,image/webp");
  });
});
