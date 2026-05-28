import { describe, it, expect } from "vitest";
import {
  checkCollisions,
  createInitialState,
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  BALL_RADIUS,
  PADDLE_WIDTH,
  PLAYER_PADDLE_X,
  AI_PADDLE_X,
} from "../helpers/game-helper.js";

describe("checkCollisions", () => {
  describe("Wall collisions", () => {
    it("reflects dy when ball touches top boundary", () => {
      const state = createInitialState();
      state.ball.x = 400;
      state.ball.y = BALL_RADIUS - 1; // touching top
      state.ball.dx = 4;
      state.ball.dy = -3;

      checkCollisions(state);

      expect(state.ball.dy).toBe(3); // reflected
      expect(state.ball.y).toBe(BALL_RADIUS); // clamped
    });

    it("reflects dy when ball touches bottom boundary", () => {
      const state = createInitialState();
      state.ball.x = 400;
      state.ball.y = CANVAS_HEIGHT - BALL_RADIUS + 1; // touching bottom
      state.ball.dx = 4;
      state.ball.dy = 3;

      checkCollisions(state);

      expect(state.ball.dy).toBe(-3); // reflected
      expect(state.ball.y).toBe(CANVAS_HEIGHT - BALL_RADIUS); // clamped
    });

    it("does not reflect dy when ball is in the middle", () => {
      const state = createInitialState();
      state.ball.x = 400;
      state.ball.y = 300;
      state.ball.dx = 4;
      state.ball.dy = 3;

      checkCollisions(state);

      expect(state.ball.dy).toBe(3); // unchanged
    });
  });

  describe("Paddle collisions", () => {
    it("reflects dx when ball overlaps player paddle (moving left)", () => {
      const state = createInitialState();
      // Position ball overlapping with player paddle
      state.playerPaddle.y = 250;
      state.ball.x = PLAYER_PADDLE_X + PADDLE_WIDTH + BALL_RADIUS - 1;
      state.ball.y = 290; // within paddle height
      state.ball.dx = -4;
      state.ball.dy = 2;

      checkCollisions(state);

      expect(state.ball.dx).toBe(4); // reflected
    });

    it("reflects dx when ball overlaps AI paddle (moving right)", () => {
      const state = createInitialState();
      // Position ball overlapping with AI paddle
      state.aiPaddle.y = 250;
      state.ball.x = AI_PADDLE_X - BALL_RADIUS + 1;
      state.ball.y = 290; // within paddle height
      state.ball.dx = 4;
      state.ball.dy = 2;

      checkCollisions(state);

      expect(state.ball.dx).toBe(-4); // reflected
    });

    it("does not reflect dx when ball misses player paddle vertically", () => {
      const state = createInitialState();
      state.playerPaddle.y = 250;
      state.ball.x = PLAYER_PADDLE_X + PADDLE_WIDTH + BALL_RADIUS - 1;
      state.ball.y = 100; // above paddle
      state.ball.dx = -4;
      state.ball.dy = 2;

      checkCollisions(state);

      expect(state.ball.dx).toBe(-4); // unchanged
    });

    it("does not reflect when ball moves away from player paddle", () => {
      const state = createInitialState();
      state.playerPaddle.y = 250;
      state.ball.x = PLAYER_PADDLE_X + PADDLE_WIDTH + BALL_RADIUS - 1;
      state.ball.y = 290;
      state.ball.dx = 4; // moving right (away from player paddle)
      state.ball.dy = 2;

      checkCollisions(state);

      expect(state.ball.dx).toBe(4); // unchanged
    });
  });

  describe("Scoring", () => {
    it("increments AI score when ball passes left boundary", () => {
      const state = createInitialState();
      state.ball.x = -BALL_RADIUS - 1; // past left boundary
      state.ball.y = 300;
      state.ball.dx = -4;
      state.ball.dy = 2;

      checkCollisions(state);

      expect(state.aiScore).toBe(1);
      // Ball should be reset to center
      expect(state.ball.x).toBe(CANVAS_WIDTH / 2);
      expect(state.ball.y).toBe(CANVAS_HEIGHT / 2);
    });

    it("increments player score when ball passes right boundary", () => {
      const state = createInitialState();
      state.ball.x = CANVAS_WIDTH + BALL_RADIUS + 1; // past right boundary
      state.ball.y = 300;
      state.ball.dx = 4;
      state.ball.dy = 2;

      checkCollisions(state);

      expect(state.playerScore).toBe(1);
      // Ball should be reset to center
      expect(state.ball.x).toBe(CANVAS_WIDTH / 2);
      expect(state.ball.y).toBe(CANVAS_HEIGHT / 2);
    });

    it("does not score when ball is within boundaries", () => {
      const state = createInitialState();
      state.ball.x = 400;
      state.ball.y = 300;
      state.ball.dx = 4;
      state.ball.dy = 2;

      checkCollisions(state);

      expect(state.playerScore).toBe(0);
      expect(state.aiScore).toBe(0);
    });
  });
});
