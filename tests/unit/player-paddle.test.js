import { describe, it, expect } from "vitest";
import {
  CANVAS_HEIGHT,
  PADDLE_HEIGHT,
  PADDLE_SPEED,
  createInitialState,
  movePlayerPaddle,
} from "../helpers/game-helper.js";

describe("Player Paddle Movement", () => {
  it("should move paddle up by PADDLE_SPEED when ArrowUp is pressed", () => {
    const state = createInitialState();
    const initialY = state.playerPaddle.y;
    state.keys.ArrowUp = true;

    movePlayerPaddle(state);

    expect(state.playerPaddle.y).toBe(initialY - PADDLE_SPEED);
  });

  it("should move paddle down by PADDLE_SPEED when ArrowDown is pressed", () => {
    const state = createInitialState();
    const initialY = state.playerPaddle.y;
    state.keys.ArrowDown = true;

    movePlayerPaddle(state);

    expect(state.playerPaddle.y).toBe(initialY + PADDLE_SPEED);
  });

  it("should not move paddle when no keys are pressed", () => {
    const state = createInitialState();
    const initialY = state.playerPaddle.y;

    movePlayerPaddle(state);

    expect(state.playerPaddle.y).toBe(initialY);
  });

  it("should clamp paddle at top boundary (y = 0)", () => {
    const state = createInitialState();
    state.playerPaddle.y = 2; // close to top
    state.keys.ArrowUp = true;

    movePlayerPaddle(state);

    expect(state.playerPaddle.y).toBe(0);
  });

  it("should clamp paddle at bottom boundary (y = CANVAS_HEIGHT - PADDLE_HEIGHT)", () => {
    const state = createInitialState();
    state.playerPaddle.y = CANVAS_HEIGHT - PADDLE_HEIGHT - 2; // close to bottom
    state.keys.ArrowDown = true;

    movePlayerPaddle(state);

    expect(state.playerPaddle.y).toBe(CANVAS_HEIGHT - PADDLE_HEIGHT);
  });

  it("should cancel out movement when both keys are pressed (net zero before clamp)", () => {
    const state = createInitialState();
    const initialY = state.playerPaddle.y;
    state.keys.ArrowUp = true;
    state.keys.ArrowDown = true;

    movePlayerPaddle(state);

    // Both keys pressed: -5 + 5 = 0 net movement
    expect(state.playerPaddle.y).toBe(initialY);
  });
});
