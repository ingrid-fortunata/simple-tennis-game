import { describe, it, expect } from "vitest";
import * as fc from "fast-check";
import { clamp, CANVAS_WIDTH, CANVAS_HEIGHT } from "../helpers/game-helper.js";

describe("Property Test Infrastructure - Smoke Test", () => {
  it("clamp always returns a value within bounds", () => {
    fc.assert(
      fc.property(
        fc.double({ min: -1000, max: 1000, noNaN: true }),
        fc.double({ min: -500, max: 500, noNaN: true }),
        fc.double({ min: -500, max: 500, noNaN: true }),
        (value, a, b) => {
          const min = Math.min(a, b);
          const max = Math.max(a, b);
          const result = clamp(value, min, max);
          return result >= min && result <= max;
        },
      ),
      { numRuns: 100 },
    );
  });
});
