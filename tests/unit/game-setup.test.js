import { describe, it, expect } from "vitest";
import {
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  PADDLE_WIDTH,
  PADDLE_HEIGHT,
  PADDLE_SPEED,
  BALL_RADIUS,
  BALL_SPEED_X,
  BALL_MAX_SPEED_Y,
  WINNING_SCORE,
  THEME,
  clamp,
  createInitialState,
} from "../helpers/game-helper.js";

describe("Game Setup - Test Infrastructure Verification", () => {
  it("should export game constants", () => {
    expect(CANVAS_WIDTH).toBe(800);
    expect(CANVAS_HEIGHT).toBe(600);
    expect(PADDLE_WIDTH).toBe(10);
    expect(PADDLE_HEIGHT).toBe(80);
    expect(PADDLE_SPEED).toBe(5);
    expect(BALL_RADIUS).toBe(8);
    expect(BALL_SPEED_X).toBe(4);
    expect(BALL_MAX_SPEED_Y).toBe(4);
    expect(WINNING_SCORE).toBe(5);
  });

  it("should export THEME object", () => {
    expect(THEME).toBeDefined();
    expect(THEME.playerPaddleColor).toBe("#00f5ff");
    expect(THEME.aiPaddleColor).toBe("#ff00e5");
    expect(THEME.ballColor).toBe("#ffdd00");
  });

  it("should export clamp function", () => {
    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(-1, 0, 10)).toBe(0);
    expect(clamp(15, 0, 10)).toBe(10);
  });

  it("should export createInitialState function", () => {
    const state = createInitialState();
    expect(state.status).toBe("start");
    expect(state.playerScore).toBe(0);
    expect(state.aiScore).toBe(0);
    expect(state.ball.x).toBe(CANVAS_WIDTH / 2);
    expect(state.ball.y).toBe(CANVAS_HEIGHT / 2);
    expect(state.playerPaddle.width).toBe(PADDLE_WIDTH);
    expect(state.playerPaddle.height).toBe(PADDLE_HEIGHT);
  });
});
