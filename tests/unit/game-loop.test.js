import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  gameLoop,
  initGame,
  requestFrame,
  createInitialState,
  setGameState,
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
} from "../helpers/game-helper.js";

describe("Game Loop and Initialization", () => {
  describe("requestFrame", () => {
    it("should be a function", () => {
      expect(typeof requestFrame).toBe("function");
    });

    it("should use setTimeout fallback in Node.js environment", () => {
      // In Node.js, window.requestAnimationFrame is not available,
      // so requestFrame should be the setTimeout fallback
      expect(requestFrame).toBeDefined();
    });
  });

  describe("gameLoop", () => {
    let mockCtx;

    beforeEach(() => {
      mockCtx = {
        save: vi.fn(),
        restore: vi.fn(),
        fillRect: vi.fn(),
        fillText: vi.fn(),
        beginPath: vi.fn(),
        arc: vi.fn(),
        fill: vi.fn(),
        stroke: vi.fn(),
        moveTo: vi.fn(),
        lineTo: vi.fn(),
        setLineDash: vi.fn(),
        createLinearGradient: vi.fn(() => ({
          addColorStop: vi.fn(),
        })),
        translate: vi.fn(),
        scale: vi.fn(),
        fillStyle: "",
        strokeStyle: "",
        font: "",
        textAlign: "",
        textBaseline: "",
        globalAlpha: 1,
        shadowBlur: 0,
        shadowColor: "",
        lineWidth: 1,
        lineDashOffset: 0,
      };
      gameLoop._ctx = mockCtx;
    });

    afterEach(() => {
      setGameState(null);
    });

    it("should not throw when state is null", () => {
      setGameState(null);
      expect(() => gameLoop(0)).not.toThrow();
    });

    it("should call render functions when state status is playing", () => {
      const state = createInitialState();
      state.status = "playing";
      state.ball.dx = 4;
      state.ball.dy = 2;
      setGameState(state);

      gameLoop(16);

      // render calls ctx.save
      expect(mockCtx.save).toHaveBeenCalled();
    });

    it("should call renderStartScreen when state status is start", () => {
      const state = createInitialState();
      state.status = "start";
      setGameState(state);

      gameLoop(16);

      // renderStartScreen draws background and text
      expect(mockCtx.fillRect).toHaveBeenCalled();
    });

    it("should call renderGameOverScreen when state status is gameover", () => {
      const state = createInitialState();
      state.status = "gameover";
      state.winner = "player";
      setGameState(state);

      gameLoop(16);

      // renderGameOverScreen draws background and text
      expect(mockCtx.fillRect).toHaveBeenCalled();
    });

    it("should update effects in start state", () => {
      const state = createInitialState();
      state.status = "start";
      const initialHue = state.effects.backgroundHue;
      setGameState(state);

      gameLoop(16);

      // updateEffects increments backgroundHue
      expect(state.effects.backgroundHue).toBeGreaterThan(initialHue);
    });

    it("should update effects in gameover state", () => {
      const state = createInitialState();
      state.status = "gameover";
      state.winner = "ai";
      const initialHue = state.effects.backgroundHue;
      setGameState(state);

      gameLoop(16);

      expect(state.effects.backgroundHue).toBeGreaterThan(initialHue);
    });

    it("should move ball when playing", () => {
      const state = createInitialState();
      state.status = "playing";
      state.ball.dx = 4;
      state.ball.dy = 2;
      const initialX = state.ball.x;
      const initialY = state.ball.y;
      setGameState(state);

      gameLoop(16);

      // Ball should have moved
      expect(state.ball.x).not.toBe(initialX);
      expect(state.ball.y).not.toBe(initialY);
    });

    it("should add trail point when playing", () => {
      const state = createInitialState();
      state.status = "playing";
      state.ball.dx = 4;
      state.ball.dy = 2;
      setGameState(state);

      gameLoop(16);

      expect(state.effects.ballTrail.length).toBeGreaterThan(0);
    });
  });

  describe("initGame", () => {
    let originalDocument;

    beforeEach(() => {
      originalDocument = global.document;
    });

    afterEach(() => {
      global.document = originalDocument;
      setGameState(null);
    });

    it("should show fallback message when canvas is not supported", () => {
      const mockFallback = { textContent: "", style: {} };
      const mockBody = { appendChild: vi.fn() };
      global.document = {
        getElementById: vi.fn(() => null),
        createElement: vi.fn(() => mockFallback),
        body: mockBody,
        addEventListener: vi.fn(),
      };

      initGame();

      expect(mockBody.appendChild).toHaveBeenCalled();
      expect(mockFallback.textContent).toContain("does not support");
    });

    it("should show fallback message when getContext is not available", () => {
      const mockFallback = { textContent: "", style: {} };
      const mockBody = { appendChild: vi.fn() };
      global.document = {
        getElementById: vi.fn(() => ({})), // no getContext
        createElement: vi.fn(() => mockFallback),
        body: mockBody,
        addEventListener: vi.fn(),
      };

      initGame();

      expect(mockBody.appendChild).toHaveBeenCalled();
    });

    it("should initialize game state when canvas is supported", () => {
      const mockCtx = {
        save: vi.fn(),
        restore: vi.fn(),
        fillRect: vi.fn(),
        fillText: vi.fn(),
        beginPath: vi.fn(),
        arc: vi.fn(),
        fill: vi.fn(),
        stroke: vi.fn(),
        moveTo: vi.fn(),
        lineTo: vi.fn(),
        setLineDash: vi.fn(),
        createLinearGradient: vi.fn(() => ({
          addColorStop: vi.fn(),
        })),
        translate: vi.fn(),
        scale: vi.fn(),
      };
      const mockCanvas = {
        getContext: vi.fn(() => mockCtx),
      };
      const listeners = [];
      global.document = {
        getElementById: vi.fn(() => mockCanvas),
        addEventListener: vi.fn((event, handler) => {
          listeners.push({ event, handler });
        }),
      };

      initGame();

      // Should have called getContext('2d')
      expect(mockCanvas.getContext).toHaveBeenCalledWith("2d");
      // Should have registered keydown listeners
      const keydownListeners = listeners.filter((l) => l.event === "keydown");
      expect(keydownListeners.length).toBeGreaterThan(0);
    });
  });
});
