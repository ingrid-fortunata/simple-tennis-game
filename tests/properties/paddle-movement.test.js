import { describe, it, expect } from "vitest";
import * as fc from "fast-check";
import {
  createInitialState,
  movePlayerPaddle,
  clamp,
  CANVAS_HEIGHT,
  PADDLE_HEIGHT,
  PADDLE_SPEED,
} from "../helpers/game-helper.js";

/**
 * Property-based tests for paddle movement.
 * Feature: table-tennis-game
 *
 * Validates: Requirements 2.1, 2.2, 2.3, 2.4
 */
describe("Feature: table-tennis-game - Paddle Movement Properties", () => {
  describe("Property 1: Paddle movement speed", () => {
    /**
     * For any valid paddle y-position not at boundary, movement changes y by exactly 5px.
     * **Validates: Requirements 2.1, 2.2**
     */
    it("moving down changes y by exactly PADDLE_SPEED when not at bottom boundary", () => {
      fc.assert(
        fc.property(
          fc.integer({
            min: 0,
            max: CANVAS_HEIGHT - PADDLE_HEIGHT - PADDLE_SPEED - 1,
          }),
          (startY) => {
            const state = createInitialState();
            state.playerPaddle.y = startY;
            state.keys.ArrowDown = true;
            state.keys.ArrowUp = false;

            const yBefore = state.playerPaddle.y;
            movePlayerPaddle(state);

            expect(state.playerPaddle.y).toBe(yBefore + PADDLE_SPEED);
          },
        ),
        { numRuns: 100 },
      );
    });

    it("moving up changes y by exactly PADDLE_SPEED when not at top boundary", () => {
      fc.assert(
        fc.property(
          fc.integer({
            min: PADDLE_SPEED,
            max: CANVAS_HEIGHT - PADDLE_HEIGHT,
          }),
          (startY) => {
            const state = createInitialState();
            state.playerPaddle.y = startY;
            state.keys.ArrowUp = true;
            state.keys.ArrowDown = false;

            const yBefore = state.playerPaddle.y;
            movePlayerPaddle(state);

            expect(state.playerPaddle.y).toBe(yBefore - PADDLE_SPEED);
          },
        ),
        { numRuns: 100 },
      );
    });
  });

  describe("Property 2: Paddle boundary clamping", () => {
    /**
     * For any paddle after movement updates, 0 <= paddle.y and paddle.y + height <= CANVAS_HEIGHT.
     * **Validates: Requirements 2.3, 2.4**
     */
    it("paddle y stays within canvas bounds for any starting position and key combination", () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 0, max: CANVAS_HEIGHT }),
          fc.boolean(),
          fc.boolean(),
          (startY, arrowUp, arrowDown) => {
            const state = createInitialState();
            state.playerPaddle.y = startY;
            state.keys.ArrowUp = arrowUp;
            state.keys.ArrowDown = arrowDown;

            movePlayerPaddle(state);

            expect(state.playerPaddle.y).toBeGreaterThanOrEqual(0);
            expect(state.playerPaddle.y + PADDLE_HEIGHT).toBeLessThanOrEqual(
              CANVAS_HEIGHT,
            );
          },
        ),
        { numRuns: 100 },
      );
    });
  });
});
