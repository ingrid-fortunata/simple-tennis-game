import { describe, it, expect } from "vitest";
import * as fc from "fast-check";
import {
  createInitialState,
  moveAIPaddle,
  CANVAS_HEIGHT,
  PADDLE_HEIGHT,
  AI_SPEED_FACTOR,
  AI_MIN_SPEED,
  AI_REACTION_ZONE,
} from "../helpers/game-helper.js";

describe("Feature: table-tennis-game", () => {
  /**
   * Property 3: AI paddle tracks ball
   * After update, distance between AI center and ball y is <= distance before update.
   * (When ball is in reaction zone, moving toward AI, with no targeting error)
   *
   * **Validates: Requirements 3.2, 3.3, 3.4, 3.5**
   */
  describe("Property 3: AI paddle tracks ball", () => {
    it("after moveAIPaddle, distance between AI center and ball y is <= distance before", () => {
      fc.assert(
        fc.property(
          fc.double({
            min: 0,
            max: CANVAS_HEIGHT - PADDLE_HEIGHT,
            noNaN: true,
          }),
          fc.double({ min: 0, max: CANVAS_HEIGHT, noNaN: true }),
          fc.double({ min: -4, max: 4, noNaN: true }).filter((dy) => dy !== 0),
          (aiPaddleY, ballY, ballDy) => {
            const state = createInitialState();
            state.status = "playing";
            state.aiPaddle.y = aiPaddleY;
            state.ball.y = ballY;
            state.ball.dy = ballDy;
            // Ensure ball is in reaction zone, moving toward AI, with no error
            state.ball.dx = 4;
            state.ball.x = AI_REACTION_ZONE + 10;
            state.aiTargetOffset = 0;

            // Compute distance before
            const aiCenterBefore = state.aiPaddle.y + PADDLE_HEIGHT / 2;
            const distanceBefore = Math.abs(aiCenterBefore - ballY);

            // Call moveAIPaddle
            moveAIPaddle(state);

            // Compute distance after
            const aiCenterAfter = state.aiPaddle.y + PADDLE_HEIGHT / 2;
            const distanceAfter = Math.abs(aiCenterAfter - ballY);

            expect(distanceAfter).toBeLessThanOrEqual(distanceBefore + 1e-10);
          },
        ),
        { numRuns: 100 },
      );
    });
  });

  /**
   * Property 4: AI speed limit
   * AI paddle y-change per frame <= max(AI_MIN_SPEED, AI_SPEED_FACTOR * |ball.dy|).
   *
   * **Validates: Requirements 3.2, 3.3, 3.4, 3.5**
   */
  describe("Property 4: AI speed limit", () => {
    it("AI paddle y-change per frame <= max(AI_MIN_SPEED, AI_SPEED_FACTOR * |ball.dy|)", () => {
      fc.assert(
        fc.property(
          fc.double({
            min: 0,
            max: CANVAS_HEIGHT - PADDLE_HEIGHT,
            noNaN: true,
          }),
          fc.double({ min: 0, max: CANVAS_HEIGHT, noNaN: true }),
          fc.double({ min: -4, max: 4, noNaN: true }).filter((dy) => dy !== 0),
          (aiPaddleY, ballY, ballDy) => {
            const state = createInitialState();
            state.status = "playing";
            state.aiPaddle.y = aiPaddleY;
            state.ball.y = ballY;
            state.ball.dy = ballDy;
            // Ensure ball is in reaction zone, moving toward AI
            state.ball.dx = 4;
            state.ball.x = AI_REACTION_ZONE + 10;
            state.aiTargetOffset = 0;

            // Record y before
            const yBefore = state.aiPaddle.y;

            // Call moveAIPaddle
            moveAIPaddle(state);

            // Compute absolute change
            const change = Math.abs(state.aiPaddle.y - yBefore);

            // Assert change is within speed limit (now includes minimum speed)
            const maxAllowed = Math.max(
              AI_MIN_SPEED,
              AI_SPEED_FACTOR * Math.abs(ballDy),
            );
            expect(change).toBeLessThanOrEqual(maxAllowed + 1e-10);
          },
        ),
        { numRuns: 100 },
      );
    });
  });
});
