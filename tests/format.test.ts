import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { addDays, formatTimeRange, stockholmDate, stockholmParts } from "../lib/format";

describe("stockholmDate", () => {
  it("converts winter time (UTC+1)", () => {
    // 14:00 in Stockholm on 7 Dec = 13:00 UTC
    assert.equal(stockholmDate("2026-12-07", 14).toISOString(), "2026-12-07T13:00:00.000Z");
  });

  it("converts summer time (UTC+2)", () => {
    // 14:00 in Stockholm on 1 Jul = 12:00 UTC
    assert.equal(stockholmDate("2026-07-01", 14).toISOString(), "2026-07-01T12:00:00.000Z");
  });

  it("handles midnight at the end of the day", () => {
    assert.equal(stockholmDate("2026-12-07", 24).toISOString(), "2026-12-07T23:00:00.000Z");
  });
});

describe("stockholmParts", () => {
  it("gives the Swedish date even when UTC is still the day before", () => {
    // 23:30 UTC on 7 Dec is 00:30 on 8 Dec in Stockholm
    const parts = stockholmParts(new Date("2026-12-07T23:30:00Z"));
    assert.equal(parts.dateKey, "2026-12-08");
    assert.equal(parts.hours, 0.5);
  });
});

describe("addDays", () => {
  it("moves across month and year", () => {
    assert.equal(addDays("2026-12-30", 3), "2027-01-02");
  });
  it("goes backwards", () => {
    assert.equal(addDays("2026-03-01", -1), "2026-02-28");
  });
});

describe("formatTimeRange", () => {
  it("shows 24-hour Swedish time", () => {
    const start = stockholmDate("2026-12-07", 18);
    const end = stockholmDate("2026-12-07", 21);
    assert.equal(formatTimeRange(start, end), "18:00–21:00");
  });
});
