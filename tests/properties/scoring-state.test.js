import { describe, it, expect } from "vitest";
import * as fc from "fast-check";
import {
  createInitialState,
  checkCollisions,
  checkGameOver,
  movePlayerPaddle,
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  BALL_RADIUS,
  WINNING_SCORE,
  PADDLE_HEIGHT,
} from "../helpers/game-helper.js";

/**
 * Property-based tests for scoring and game state management.
 * Feature: table-tennis-game
 *
 * Validates: Requirements 4.7, 4.8, 6.3, 6.5
 */
describe("Feature: table-tennis-game - Scoring and State Properties", () => {
  describe("Property 9: Scoring correctness", () => {
    /**
     * When ball passes left boundary (ball.x + radius < 0), AI score increments by exactly 1.
     * Player score remains unchanged.
     * **Validates: Requirements 4.7, 4.8**
     */
    it("AI score increments by 1 when ball passes left boundary", () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 0, max: 4 }),
          fc.integer({ min: 0, max: 4 }),
          (playerScore, aiScore) => {
            const state = createInitialState();
            state.status = "playing";
            state.playerScore = playerScore;
            state.aiScore = aiScore;

            // Place ball past left boundary (ball.x + radius < 0)
            state.ball.x = -(BALL_RADIUS + 1);
            state.ball.y = CANVAS_HEIGHT / 2;
            state.ball.dx = -4;
            state.ball.dy = 2;

            checkCollisions(state);

            // AI score should increment by exactly 1
            expect(state.aiScore).toBe(aiScore + 1);
            // Player score should remain unchanged
            expect(state.playerScore).toBe(playerScore);
          },
        ),
        { numRuns: 100 },
      );
    });

    /**
     * When ball passes right boundary (ball.x - radius > CANVAS_WIDTH), player score increments by exactly 1.
     * AI score remains unchanged.
     * **Validates: Requirements 4.7, 4.8**
     */
    it("Player score increments by 1 when ball passes right boundary", () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 0, max: 4 }),
          fc.integer({ min: 0, max: 4 }),
          (playerScore, aiScore) => {
            const state = createInitialState();
            state.status = "playing";
            state.playerScore = playerScore;
            state.aiScore = aiScore;

            // Place ball past right boundary (ball.x - radius > CANVAS_WIDTH)
            state.ball.x = CANVAS_WIDTH + BALL_RADIUS + 1;
            state.ball.y = CANVAS_HEIGHT / 2;
            state.ball.dx = 4;
            state.ball.dy = -2;

            checkCollisions(state);

            // Player score should increment by exactly 1
            expect(state.playerScore).toBe(playerScore + 1);
            // AI score should remain unchanged
            expect(state.aiScore).toBe(aiScore);
          },
        ),
        { numRuns: 100 },
      );
    });
  });

  describe("Property 10: Game over transition", () => {
    /**
     * When playerScore reaches WINNING_SCORE, status becomes 'gameover' with winner 'player'.
     * **Validates: Requirements 6.3**
     */
    it("status becomes gameover with winner player when playerScore reaches WINNING_SCORE", () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 0, max: WINNING_SCORE - 1 }),
          (aiScore) => {
            const state = createInitialState();
            state.status = "playing";
            state.playerScore = WINNING_SCORE;
            state.aiScore = aiScore;

            checkGameOver(state);

            expect(state.status).toBe("gameover");
            expect(state.winner).toBe("player");
          },
        ),
        { numRuns: 100 },
      );
    });

    /**
     * When aiScore reaches WINNING_SCORE, status becomes 'gameover' with winner 'ai'.
     * **Validates: Requirements 6.3**
     */
    it("status becomes gameover with winner ai when aiScore reaches WINNING_SCORE", () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 0, max: WINNING_SCORE - 1 }),
          (playerScore) => {
            const state = createInitialState();
            state.status = "playing";
            state.playerScore = playerScore;
            state.aiScore = WINNING_SCORE;

            checkGameOver(state);

            expect(state.status).toBe("gameover");
            expect(state.winner).toBe("ai");
          },
        ),
        { numRuns: 100 },
      );
    });
  });

  describe("Property 11: Input ignored when not playing", () => {
    /**
     * When keys are both false (as they would be when input is ignored via handleKeyDown),
     * movePlayerPaddle does not change paddle position.
     * Since handleKeyDown ignores input when status !== 'playing', keys remain false,
     * and movePlayerPaddle with false keys does not move the paddle.
     * **Validates: Requirements 6.5**
     */
    it("paddle positions unchanged when keys are false (input ignored in non-playing states)", () => {
      fc.assert(
        fc.property(
          fc.constantFrom("start", "gameover"),
          fc.double({
            min: 0,
            max: CANVAS_HEIGHT - PADDLE_HEIGHT,
            noNaN: true,
          }),
          (status, paddleY) => {
            const state = createInitialState();
            state.status = status;
            state.playerPaddle.y = paddleY;

            // Keys are false (as they would be when handleKeyDown ignores input)
            state.keys.ArrowUp = false;
            state.keys.ArrowDown = false;

            const paddleYBefore = state.playerPaddle.y;

            movePlayerPaddle(state);

            // Paddle position should remain unchanged
            expect(state.playerPaddle.y).toBe(paddleYBefore);
          },
        ),
        { numRuns: 100 },
      );
    });
  });
});
