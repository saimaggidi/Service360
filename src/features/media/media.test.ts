import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  CUSTOMER_DOCUMENT_ACCEPT_ATTR,
  MEDIA_ACCEPT_ATTR,
  MEDIA_ENTITY_CONFIG,
} from "./media.config.ts";

describe("media.config", () => {
  it("exposes product media limits matching backend configuration", () => {
    const productConfig = MEDIA_ENTITY_CONFIG.product;
    assert.equal(productConfig.maxFiles, 8);
    assert.equal(productConfig.maxSizeMb, 10);
    assert.deepEqual(productConfig.mimeTypes, ["image/jpeg", "image/png", "image/webp"]);
    assert.equal(MEDIA_ACCEPT_ATTR, "image/jpeg,image/png,image/webp");
  });

  it("exposes customer_document media limits supporting images and PDFs", () => {
    const docConfig = MEDIA_ENTITY_CONFIG.customer_document;
    assert.equal(docConfig.maxFiles, 10);
    assert.equal(docConfig.maxSizeMb, 10);
    assert.deepEqual(docConfig.mimeTypes, [
      "image/jpeg",
      "image/png",
      "image/webp",
      "application/pdf",
    ]);
    assert.equal(
      CUSTOMER_DOCUMENT_ACCEPT_ATTR,
      "image/jpeg,image/png,image/webp,application/pdf",
    );
  });
});
