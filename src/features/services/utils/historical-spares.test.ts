import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { parseHistoricalSparesFromNotes } from "./historical-spares.ts";

describe("parseHistoricalSparesFromNotes", () => {
  it("parses IMP-HIS-26041312029-68 exact Spares string", () => {
    const notes =
      "Job: AMC SERVICE | Status: Completed | Tech Note: completed | Orig_Status=AMC SERVICE | Spares: RO Membrane x1 (amc); Flow Restrictor 450(FR 450) x1 (amc); Pipe Roll x1 (amc) | IN: 2026-04-13 13:30:52 | OUT: 2026-04-13 13:31:00";
    const result = parseHistoricalSparesFromNotes(notes);
    assert.equal(result.length, 3);

    assert.equal(result[0].name, "RO Membrane");
    assert.equal(result[0].quantity, 1);
    assert.equal(result[0].remark, "amc");

    assert.equal(result[1].name, "Flow Restrictor 450(FR 450)");
    assert.equal(result[1].quantity, 1);
    assert.equal(result[1].remark, "amc");

    assert.equal(result[2].name, "Pipe Roll");
    assert.equal(result[2].quantity, 1);
    assert.equal(result[2].remark, "amc");
  });

  it("handles missing or empty notes gracefully", () => {
    assert.deepEqual(parseHistoricalSparesFromNotes(null), []);
    assert.deepEqual(parseHistoricalSparesFromNotes(""), []);
    assert.deepEqual(parseHistoricalSparesFromNotes("Job: AMC SERVICE | Tech Note: ok"), []);
  });

  it("supports decimal quantities and items without remark or qty suffix", () => {
    const notes = "Spares: Descaler Chemical x2.5 (paid); Carbon Filter";
    const result = parseHistoricalSparesFromNotes(notes);
    assert.equal(result.length, 2);
    assert.equal(result[0].name, "Descaler Chemical");
    assert.equal(result[0].quantity, 2.5);
    assert.equal(result[0].remark, "paid");
    assert.equal(result[1].name, "Carbon Filter");
    assert.equal(result[1].quantity, 1);
    assert.equal(result[1].remark, undefined);
  });
});
