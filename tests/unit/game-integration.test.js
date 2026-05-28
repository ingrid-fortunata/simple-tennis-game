import { describe, it, expect, beforeEach } from "vitest";
import {
  createInitialState,
  startGame,
  handleGameTransition,
  checkGameOver,
  handleKeyDown,
  setGameState,
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  PADDLE_WIDTH,
  PADDLE_HEIGHT,
  BALL_RADIUS,
  WINNING_SCORE,
} from "../helpers/game-helper.js";

describe("Game Integration", () => {
  describe("Initial state correctness", () => {
    it("should return status 'start', winner null, and scores 0", () => {
      const state = createInitialState();
      expect(state.status).toBe("start");
      expect(state.winner).toBeNull();
      expect(state.playerScore).toBe(0);
      expect(state.aiScore).toBe(0);
    });

    it("should have ball centered at (400, 300) with 0 velocity", () => {
      const state = createInitialState();
      expect(state.ball.x).toBe(CANVAS_WIDTH / 2);
      expect(state.ball.y).toBe(CANVAS_HEIGHT / 2);
      expect(state.ball.x).toBe(400);
      expect(state.ball.y).toBe(300);
      expect(state.ball.dx).toBe(0);
      expect(state.ball.dy).toBe(0);
    });

    it("should have player paddle at x=20, vertically centered", () => {
      const state = createInitialState();
      expect(state.playerPaddle.x).toBe(20);
      expect(state.playerPaddle.y).toBe((CANVAS_HEIGHT - PADDLE_HEIGHT) / 2);
    });

    it("should have AI paddle at x=770, vertically centered", () => {
      const state = createInitialState();
      expect(state.aiPaddle.x).toBe(CANVAS_WIDTH - 20 - PADDLE_WIDTH);
      expect(state.aiPaddle.x).toBe(770);
      expect(state.aiPaddle.y).toBe((CANVAS_HEIGHT - PADDLE_HEIGHT) / 2);
    });

    it("should have keys both set to false", () => {
      const state = createInitialState();
      expect(state.keys.ArrowUp).toBe(false);
      expect(state.keys.ArrowDown).toBe(false);
    });

    it("should have effects initialized to defaults", () => {
      const state = createInitialState();
      expect(state.effects.particles).toEqual([]);
      expect(state.effects.ballTrail).toEqual([]);
      expect(state.effects.screenShake.intensity).toBe(0);
      expect(state.effects.screenShake.duration).toBe(0);
      expect(state.effects.screenShake.elapsed).toBe(0);
      expect(state.effects.scorePopAnimation.side).toBeNull();
      expect(state.effects.scorePopAnimation.scale).toBe(1);
      expect(state.effects.scorePopAnimation.elapsed).toBe(0);
      expect(state.effects.paddleGlow.player).toBe(0);
      expect(state.effects.paddleGlow.ai).toBe(0);
      expect(state.effects.ballPulse).toBe(0);
      expect(state.effects.centerLineDash).toBe(0);
      expect(state.effects.backgroundHue).toBe(240);
    });
  });

  describe("State transitions", () => {
    it("should transition from start to playing via handleGameTransition", () => {
      const state = createInitialState();
      expect(state.status).toBe("start");
      handleGameTransition(state, { key: "Enter" });
      expect(state.status).toBe("playing");
    });

    it("should transition from playing to gameover via checkGameOver when score reaches 5", () => {
      const state = createInitialState();
      state.status = "playing";
      state.playerScore = WINNING_SCORE;
      checkGameOver(state);
      expect(state.status).toBe("gameover");
      expect(state.winner).toBe("player");
    });

    it("should transition from gameover to start via handleGameTransition", () => {
      const state = createInitialState();
      state.status = "gameover";
      state.winner = "ai";
      handleGameTransition(state, { key: " " });
      expect(state.status).toBe("start");
      expect(state.winner).toBeNull();
    });

    it("should complete a full cycle: start → playing → gameover → start", () => {
      const state = createInitialState();

      // start → playing
      expect(state.status).toBe("start");
      handleGameTransition(state, { key: "Enter" });
      expect(state.status).toBe("playing");

      // playing → gameover
      state.aiScore = WINNING_SCORE;
      checkGameOver(state);
      expect(state.status).toBe("gameover");
      expect(state.winner).toBe("ai");

      // gameover → start (need to simulate time passing for the 2s delay)
      state.gameOverTime = Date.now() - 3000; // pretend game ended 3s ago
      handleGameTransition(state, { key: " " });
      expect(state.status).toBe("start");
      expect(state.winner).toBeNull();
      expect(state.playerScore).toBe(0);
      expect(state.aiScore).toBe(0);
    });
  });

  describe("Canvas dimensions", () => {
    it("should have CANVAS_WIDTH of 800", () => {
      expect(CANVAS_WIDTH).toBe(800);
    });

    it("should have CANVAS_HEIGHT of 600", () => {
      expect(CANVAS_HEIGHT).toBe(600);
    });
  });

  describe("Input ignored in non-playing states", () => {
    let state;

    beforeEach(() => {
      state = createInitialState();
      setGameState(state);
    });

    it("should ignore ArrowUp input when status is 'start'", () => {
      state.status = "start";
      handleKeyDown({ key: "ArrowUp" });
      expect(state.keys.ArrowUp).toBe(false);
    });

    it("should ignore ArrowDown input when status is 'gameover'", () => {
      state.status = "gameover";
      handleKeyDown({ key: "ArrowDown" });
      expect(state.keys.ArrowDown).toBe(false);
    });

    it("should accept ArrowUp input when status is 'playing'", () => {
      state.status = "playing";
      handleKeyDown({ key: "ArrowUp" });
      expect(state.keys.ArrowUp).toBe(true);
    });
  });
});
