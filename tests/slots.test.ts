import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { computeMaxLength, type Slot } from "../lib/slots";

const day = (statuses: Slot["status"][]): Slot[] => statuses.map((status, i) => ({ hour: 10 + i, status }));

describe("computeMaxLength", () => {
  it("caps a booking at 3 hours", () => {
    const max = computeMaxLength(day(["free", "free", "free", "free", "free"]));
    assert.equal(max[10], 3);
  });

  it("stops at the next booking", () => {
    // 10 free, 11 free, 12 booked
    const max = computeMaxLength(day(["free", "free", "booked", "free"]));
    assert.equal(max[10], 2);
    assert.equal(max[11], 1);
    assert.equal(max[12], undefined);
  });

  it("stops at an event and at closing time", () => {
    const max = computeMaxLength(day(["free", "event", "free", "free"]));
    assert.equal(max[10], 1);
    assert.equal(max[12], 2); // last two hours of the day
  });

  it("never offers past hours", () => {
    const max = computeMaxLength(day(["past", "past", "free"]));
    assert.deepEqual(Object.keys(max), ["12"]);
  });
});
