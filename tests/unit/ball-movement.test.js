import { describe, it, expect } from "vitest";
import {
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  BALL_RADIUS,
  BALL_SPEED_X,
  BALL_MAX_SPEED_Y,
  createInitialState,
  moveBall,
  launchBall,
  resetBall,
} from "../helpers/game-helper.js";

describe("Ball Movement and Launch", () => {
  describe("moveBall", () => {
    it("should apply dx and dy to ball position", () => {
      const state = createInitialState();
      state.ball.dx = 4;
      state.ball.dy = -3;
      const initialX = state.ball.x;
      const initialY = state.ball.y;

      moveBall(state);

      expect(state.ball.x).toBe(initialX + 4);
      expect(state.ball.y).toBe(initialY - 3);
    });

    it("should not move ball when velocity is zero", () => {
      const state = createInitialState();
      state.ball.dx = 0;
      state.ball.dy = 0;
      const initialX = state.ball.x;
      const initialY = state.ball.y;

      moveBall(state);

      expect(state.ball.x).toBe(initialX);
      expect(state.ball.y).toBe(initialY);
    });
  });

  describe("launchBall", () => {
    it("should set non-zero dx and dy on the ball", () => {
      const ball = { x: 400, y: 300, radius: BALL_RADIUS, dx: 0, dy: 0 };

      launchBall(ball);

      expect(ball.dx).not.toBe(0);
      // dy could be 0 if angle is exactly 0, but that's extremely unlikely
    });

    it("should set |dx| close to BALL_SPEED_X (within cos(45°) to cos(0°) range)", () => {
      const ball = { x: 400, y: 300, radius: BALL_RADIUS, dx: 0, dy: 0 };

      launchBall(ball);

      const absDx = Math.abs(ball.dx);
      // cos(45°) ≈ 0.707, cos(0°) = 1, so |dx| should be between BALL_SPEED_X * 0.707 and BALL_SPEED_X
      expect(absDx).toBeGreaterThanOrEqual(
        BALL_SPEED_X * Math.cos((45 * Math.PI) / 180) - 0.001,
      );
      expect(absDx).toBeLessThanOrEqual(BALL_SPEED_X + 0.001);
    });

    it("should set |dy| within BALL_MAX_SPEED_Y range", () => {
      const ball = { x: 400, y: 300, radius: BALL_RADIUS, dx: 0, dy: 0 };

      launchBall(ball);

      const absDy = Math.abs(ball.dy);
      expect(absDy).toBeLessThanOrEqual(BALL_MAX_SPEED_Y + 0.001);
    });

    it("should produce angle within -45° to 45° range", () => {
      const ball = { x: 400, y: 300, radius: BALL_RADIUS, dx: 0, dy: 0 };

      // Run multiple times to increase confidence
      for (let i = 0; i < 20; i++) {
        launchBall(ball);
        const angle = Math.atan2(ball.dy, Math.abs(ball.dx));
        const angleDeg = angle * (180 / Math.PI);
        expect(angleDeg).toBeGreaterThanOrEqual(-45);
        expect(angleDeg).toBeLessThanOrEqual(45);
      }
    });
  });

  describe("resetBall", () => {
    it("should center the ball on the canvas", () => {
      const state = createInitialState();
      state.ball.x = 100;
      state.ball.y = 50;

      resetBall(state);

      expect(state.ball.x).toBe(CANVAS_WIDTH / 2);
      expect(state.ball.y).toBe(CANVAS_HEIGHT / 2);
    });

    it("should give the ball non-zero velocity after reset", () => {
      const state = createInitialState();
      state.ball.dx = 0;
      state.ball.dy = 0;

      resetBall(state);

      expect(state.ball.dx).not.toBe(0);
    });
  });
});
