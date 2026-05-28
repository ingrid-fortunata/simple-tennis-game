import { describe, it, expect } from "vitest";
import {
  createInitialState,
  renderStartScreen,
  renderGameOverScreen,
  renderBackground,
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
} from "../helpers/game-helper.js";

/**
 * Creates a mock canvas 2D context with all methods used by the rendering functions.
 * Methods are no-ops that track calls for verification.
 */
function createMockCtx() {
  const gradientMock = {
    addColorStop: () => {},
  };

  return {
    save: () => {},
    restore: () => {},
    fillRect: () => {},
    fillText: () => {},
    beginPath: () => {},
    arc: () => {},
    fill: () => {},
    createLinearGradient: () => gradientMock,
    createRadialGradient: () => gradientMock,
    fillStyle: "",
    font: "",
    textAlign: "",
    textBaseline: "",
    globalAlpha: 1,
    shadowColor: "",
    shadowBlur: 0,
    translate: () => {},
    scale: () => {},
  };
}

describe("renderBackground", () => {
  it("does not throw with valid state", () => {
    const ctx = createMockCtx();
    const state = createInitialState();

    expect(() => renderBackground(ctx, state)).not.toThrow();
  });
});

describe("renderStartScreen", () => {
  it("does not throw with valid state", () => {
    const ctx = createMockCtx();
    const state = createInitialState();
    state.status = "start";

    expect(() => renderStartScreen(ctx, state)).not.toThrow();
  });

  it("does not throw with different backgroundHue values", () => {
    const ctx = createMockCtx();
    const state = createInitialState();
    state.status = "start";
    state.effects.backgroundHue = 180;

    expect(() => renderStartScreen(ctx, state)).not.toThrow();
  });
});

describe("renderGameOverScreen", () => {
  it("does not throw when player wins", () => {
    const ctx = createMockCtx();
    const state = createInitialState();
    state.status = "gameover";
    state.winner = "player";
    state.playerScore = 5;
    state.aiScore = 3;

    expect(() => renderGameOverScreen(ctx, state)).not.toThrow();
  });

  it("does not throw when AI wins", () => {
    const ctx = createMockCtx();
    const state = createInitialState();
    state.status = "gameover";
    state.winner = "ai";
    state.playerScore = 2;
    state.aiScore = 5;

    expect(() => renderGameOverScreen(ctx, state)).not.toThrow();
  });

  it("does not throw with null winner (edge case)", () => {
    const ctx = createMockCtx();
    const state = createInitialState();
    state.status = "gameover";
    state.winner = null;

    expect(() => renderGameOverScreen(ctx, state)).not.toThrow();
  });
});
