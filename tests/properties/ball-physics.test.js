import { describe, it, expect } from "vitest";
import * as fc from "fast-check";
import {
  createInitialState,
  launchBall,
  checkCollisions,
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  BALL_RADIUS,
  BALL_SPEED_X,
  BALL_MAX_SPEED_Y,
  PADDLE_WIDTH,
  PADDLE_HEIGHT,
  PLAYER_PADDLE_X,
  AI_PADDLE_X,
} from "../helpers/game-helper.js";

/**
 * Property-based tests for ball physics.
 * Feature: table-tennis-game
 *
 * Validates: Requirements 4.1, 4.2, 4.3, 4.4, 4.5, 4.6
 */
describe("Feature: table-tennis-game - Ball Physics Properties", () => {
  describe("Property 5: Ball launch angle constraint", () => {
    /**
     * For any ball launch, |atan2(dy, |dx|)| <= 45° (π/4 radians).
     * **Validates: Requirements 4.1**
     */
    it("launch angle is within [-45, 45] degrees relative to horizontal", () => {
      fc.assert(
        fc.property(fc.integer({ min: 0, max: 999999 }), (_seed) => {
          const state = createInitialState();
          launchBall(state.ball);

          const angle = Math.atan2(state.ball.dy, Math.abs(state.ball.dx));
          const maxAngle = Math.PI / 4; // 45 degrees

          expect(Math.abs(angle)).toBeLessThanOrEqual(maxAngle + 1e-10);
        }),
        { numRuns: 100 },
      );
    });
  });

  describe("Property 6: Ball speed invariant", () => {
    /**
     * After launchBall, |ball.dx| >= BALL_SPEED_X * cos(45°) and |ball.dx| <= BALL_SPEED_X,
     * and |ball.dy| <= BALL_MAX_SPEED_Y.
     * **Validates: Requirements 4.2**
     */
    it("ball horizontal speed is within valid range and vertical speed does not exceed max", () => {
      fc.assert(
        fc.property(fc.integer({ min: 0, max: 999999 }), (_seed) => {
          const state = createInitialState();
          launchBall(state.ball);

          const absDx = Math.abs(state.ball.dx);
          const absDy = Math.abs(state.ball.dy);
          const minDx = BALL_SPEED_X * Math.cos(Math.PI / 4); // cos(45°)

          // |dx| should be between BALL_SPEED_X * cos(45°) and BALL_SPEED_X
          expect(absDx).toBeGreaterThanOrEqual(minDx - 1e-10);
          expect(absDx).toBeLessThanOrEqual(BALL_SPEED_X + 1e-10);

          // |dy| should not exceed BALL_MAX_SPEED_Y
          expect(absDy).toBeLessThanOrEqual(BALL_MAX_SPEED_Y + 1e-10);
        }),
        { numRuns: 100 },
      );
    });
  });

  describe("Property 7: Wall collision reflection", () => {
    /**
     * When ball contacts top or bottom wall, dy sign flips after checkCollisions.
     * **Validates: Requirements 4.3, 4.4**
     */
    it("dy sign flips when ball contacts top wall", () => {
      fc.assert(
        fc.property(
          fc.double({ min: 0.5, max: BALL_MAX_SPEED_Y, noNaN: true }),
          fc.double({
            min: PLAYER_PADDLE_X + PADDLE_WIDTH + BALL_RADIUS + 1,
            max: AI_PADDLE_X - BALL_RADIUS - 1,
            noNaN: true,
          }),
          (speed, ballX) => {
            const state = createInitialState();
            state.status = "playing";

            // Position ball at top wall contact (y - radius <= 0)
            state.ball.x = ballX;
            state.ball.y = BALL_RADIUS; // exactly at boundary
            state.ball.dy = -speed; // moving into the wall (upward)
            state.ball.dx = BALL_SPEED_X; // moving right, away from paddles

            const dyBefore = state.ball.dy;
            checkCollisions(state);

            // dy should have flipped sign
            expect(Math.sign(state.ball.dy)).toBe(-Math.sign(dyBefore));
          },
        ),
        { numRuns: 100 },
      );
    });

    it("dy sign flips when ball contacts bottom wall", () => {
      fc.assert(
        fc.property(
          fc.double({ min: 0.5, max: BALL_MAX_SPEED_Y, noNaN: true }),
          fc.double({
            min: PLAYER_PADDLE_X + PADDLE_WIDTH + BALL_RADIUS + 1,
            max: AI_PADDLE_X - BALL_RADIUS - 1,
            noNaN: true,
          }),
          (speed, ballX) => {
            const state = createInitialState();
            state.status = "playing";

            // Position ball at bottom wall contact (y + radius >= CANVAS_HEIGHT)
            state.ball.x = ballX;
            state.ball.y = CANVAS_HEIGHT - BALL_RADIUS; // exactly at boundary
            state.ball.dy = speed; // moving into the wall (downward)
            state.ball.dx = BALL_SPEED_X; // moving right, away from paddles

            const dyBefore = state.ball.dy;
            checkCollisions(state);

            // dy should have flipped sign
            expect(Math.sign(state.ball.dy)).toBe(-Math.sign(dyBefore));
          },
        ),
        { numRuns: 100 },
      );
    });
  });

  describe("Property 8: Paddle collision reflection", () => {
    /**
     * When ball's bounding box overlaps a paddle, dx sign flips after checkCollisions.
     * **Validates: Requirements 4.5, 4.6**
     */
    it("dx sign flips when ball overlaps player paddle (moving left)", () => {
      fc.assert(
        fc.property(
          fc.double({
            min: 0,
            max: PADDLE_HEIGHT - 2 * BALL_RADIUS,
            noNaN: true,
          }),
          (paddleOffset) => {
            const state = createInitialState();
            state.status = "playing";

            // Position player paddle
            const paddleY = state.playerPaddle.y;

            // Position ball overlapping with player paddle (ball moving left)
            const paddleRight = PLAYER_PADDLE_X + PADDLE_WIDTH;
            state.ball.x = paddleRight + BALL_RADIUS - 1; // overlapping
            state.ball.y = paddleY + BALL_RADIUS + paddleOffset; // within paddle height
            state.ball.dx = -BALL_SPEED_X; // moving left toward player paddle
            state.ball.dy = 2; // some vertical speed

            const dxBefore = state.ball.dx;
            checkCollisions(state);

            // dx should have flipped sign
            expect(Math.sign(state.ball.dx)).toBe(-Math.sign(dxBefore));
          },
        ),
        { numRuns: 100 },
      );
    });

    it("dx sign flips when ball overlaps AI paddle (moving right)", () => {
      fc.assert(
        fc.property(
          fc.double({
            min: 0,
            max: PADDLE_HEIGHT - 2 * BALL_RADIUS,
            noNaN: true,
          }),
          (paddleOffset) => {
            const state = createInitialState();
            state.status = "playing";

            // Position AI paddle
            const paddleY = state.aiPaddle.y;

            // Position ball overlapping with AI paddle (ball moving right)
            state.ball.x = AI_PADDLE_X - BALL_RADIUS + 1; // overlapping
            state.ball.y = paddleY + BALL_RADIUS + paddleOffset; // within paddle height
            state.ball.dx = BALL_SPEED_X; // moving right toward AI paddle
            state.ball.dy = -2; // some vertical speed

            const dxBefore = state.ball.dx;
            checkCollisions(state);

            // dx should have flipped sign
            expect(Math.sign(state.ball.dx)).toBe(-Math.sign(dxBefore));
          },
        ),
        { numRuns: 100 },
      );
    });
  });
});
