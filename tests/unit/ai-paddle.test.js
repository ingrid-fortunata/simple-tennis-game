import { describe, it, expect, beforeEach } from "vitest";
import {
  createInitialState,
  moveAIPaddle,
  CANVAS_HEIGHT,
  PADDLE_HEIGHT,
  AI_SPEED_FACTOR,
  AI_MIN_SPEED,
  AI_REACTION_ZONE,
} from "../helpers/game-helper.js";

describe("AI Paddle Movement", () => {
  let state;

  beforeEach(() => {
    state = createInitialState();
    state.status = "playing";
    // Set ball in reaction zone moving toward AI with no targeting error
    state.ball.dx = 4;
    state.ball.x = AI_REACTION_ZONE + 10;
    state.aiTargetOffset = 0;
  });

  it("should move AI paddle center toward ball y-position", () => {
    // Ball is below AI paddle center
    state.ball.y = 400;
    state.ball.dy = 4;
    state.aiPaddle.y = 100; // center = 100 + 40 = 140
    const initialDistance = Math.abs(
      state.ball.y - (state.aiPaddle.y + PADDLE_HEIGHT / 2),
    );

    moveAIPaddle(state);

    const newDistance = Math.abs(
      state.ball.y - (state.aiPaddle.y + PADDLE_HEIGHT / 2),
    );
    expect(newDistance).toBeLessThan(initialDistance);
  });

  it("should move AI paddle upward when ball is above", () => {
    state.ball.y = 100;
    state.ball.dy = -4;
    state.aiPaddle.y = 300; // center = 340
    const initialY = state.aiPaddle.y;

    moveAIPaddle(state);

    expect(state.aiPaddle.y).toBeLessThan(initialY);
  });

  it("should cap movement speed at max(AI_MIN_SPEED, AI_SPEED_FACTOR * |ball.dy|)", () => {
    // Ball is far below AI paddle, so uncapped movement would be large
    state.ball.y = 500;
    state.ball.dy = 2;
    state.aiPaddle.y = 100; // center = 140, diff = 360
    const initialY = state.aiPaddle.y;

    moveAIPaddle(state);

    const moved = Math.abs(state.aiPaddle.y - initialY);
    const expectedMax = Math.max(
      AI_MIN_SPEED,
      AI_SPEED_FACTOR * Math.abs(state.ball.dy),
    );
    expect(moved).toBeLessThanOrEqual(expectedMax);
  });

  it("should still move when ball.dy is 0 due to minimum speed", () => {
    state.ball.y = 500;
    state.ball.dy = 0;
    state.aiPaddle.y = 100; // center = 140, ball is far below
    const initialY = state.aiPaddle.y;

    moveAIPaddle(state);

    // AI should move toward ball using AI_MIN_SPEED
    expect(state.aiPaddle.y).toBeGreaterThan(initialY);
    const moved = state.aiPaddle.y - initialY;
    expect(moved).toBeLessThanOrEqual(AI_MIN_SPEED);
  });

  it("should clamp AI paddle to top boundary", () => {
    state.ball.y = 0;
    state.ball.dy = -4;
    state.aiPaddle.y = 0; // already at top

    moveAIPaddle(state);

    expect(state.aiPaddle.y).toBeGreaterThanOrEqual(0);
  });

  it("should clamp AI paddle to bottom boundary", () => {
    state.ball.y = CANVAS_HEIGHT;
    state.ball.dy = 4;
    state.aiPaddle.y = CANVAS_HEIGHT - PADDLE_HEIGHT; // already at bottom

    moveAIPaddle(state);

    expect(state.aiPaddle.y).toBeLessThanOrEqual(CANVAS_HEIGHT - PADDLE_HEIGHT);
  });

  it("should not overshoot when diff is smaller than maxMove", () => {
    // Ball is just slightly below AI center, moving toward AI and in reaction zone
    state.ball.dy = 4;
    state.ball.dx = 4;
    state.ball.x = AI_REACTION_ZONE + 10; // past reaction zone
    state.aiTargetOffset = 0; // no error for this test
    const aiCenter = state.aiPaddle.y + PADDLE_HEIGHT / 2;
    state.ball.y = aiCenter + 1; // only 1px difference

    moveAIPaddle(state);

    const newCenter = state.aiPaddle.y + PADDLE_HEIGHT / 2;
    // Should move exactly to ball position (diff=1 < maxMove)
    expect(newCenter).toBeCloseTo(state.ball.y, 5);
  });
});
