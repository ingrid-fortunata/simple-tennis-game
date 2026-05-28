import { describe, it, expect } from "vitest";
import {
  createInitialState,
  checkGameOver,
  startGame,
  handleGameTransition,
  checkCollisions,
  WINNING_SCORE,
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  PADDLE_HEIGHT,
  BALL_RADIUS,
} from "../helpers/game-helper.js";

describe("checkGameOver", () => {
  it("should set status to gameover and winner to player when playerScore reaches WINNING_SCORE", () => {
    const state = createInitialState();
    state.status = "playing";
    state.playerScore = WINNING_SCORE;
    checkGameOver(state);
    expect(state.status).toBe("gameover");
    expect(state.winner).toBe("player");
  });

  it("should set status to gameover and winner to ai when aiScore reaches WINNING_SCORE", () => {
    const state = createInitialState();
    state.status = "playing";
    state.aiScore = WINNING_SCORE;
    checkGameOver(state);
    expect(state.status).toBe("gameover");
    expect(state.winner).toBe("ai");
  });

  it("should not change status when neither score reaches WINNING_SCORE", () => {
    const state = createInitialState();
    state.status = "playing";
    state.playerScore = 3;
    state.aiScore = 4;
    checkGameOver(state);
    expect(state.status).toBe("playing");
    expect(state.winner).toBeNull();
  });

  it("should handle scores above WINNING_SCORE", () => {
    const state = createInitialState();
    state.status = "playing";
    state.playerScore = WINNING_SCORE + 1;
    checkGameOver(state);
    expect(state.status).toBe("gameover");
    expect(state.winner).toBe("player");
  });
});

describe("startGame", () => {
  it("should transition status from start to playing", () => {
    const state = createInitialState();
    startGame(state);
    expect(state.status).toBe("playing");
  });

  it("should reset scores to 0", () => {
    const state = createInitialState();
    state.playerScore = 3;
    state.aiScore = 2;
    startGame(state);
    expect(state.playerScore).toBe(0);
    expect(state.aiScore).toBe(0);
  });

  it("should center both paddles", () => {
    const state = createInitialState();
    state.playerPaddle.y = 100;
    state.aiPaddle.y = 400;
    startGame(state);
    const centerY = (CANVAS_HEIGHT - PADDLE_HEIGHT) / 2;
    expect(state.playerPaddle.y).toBe(centerY);
    expect(state.aiPaddle.y).toBe(centerY);
  });

  it("should reset keys", () => {
    const state = createInitialState();
    state.keys.ArrowUp = true;
    state.keys.ArrowDown = true;
    startGame(state);
    expect(state.keys.ArrowUp).toBe(false);
    expect(state.keys.ArrowDown).toBe(false);
  });

  it("should launch the ball (non-zero velocity)", () => {
    const state = createInitialState();
    startGame(state);
    expect(state.ball.dx !== 0 || state.ball.dy !== 0).toBe(true);
  });

  it("should center the ball", () => {
    const state = createInitialState();
    state.ball.x = 100;
    state.ball.y = 50;
    startGame(state);
    expect(state.ball.x).toBe(CANVAS_WIDTH / 2);
    expect(state.ball.y).toBe(CANVAS_HEIGHT / 2);
  });

  it("should clear winner", () => {
    const state = createInitialState();
    state.winner = "ai";
    startGame(state);
    expect(state.winner).toBeNull();
  });
});

describe("handleGameTransition", () => {
  it("should start the game when status is start and key is pressed", () => {
    const state = createInitialState();
    const event = { key: "Enter" };
    handleGameTransition(state, event);
    expect(state.status).toBe("playing");
    expect(state.playerScore).toBe(0);
    expect(state.aiScore).toBe(0);
  });

  it("should return to start screen when status is gameover and key is pressed", () => {
    const state = createInitialState();
    state.status = "gameover";
    state.winner = "player";
    state.playerScore = 5;
    state.aiScore = 3;
    const event = { key: " " };
    handleGameTransition(state, event);
    expect(state.status).toBe("start");
    expect(state.winner).toBeNull();
    expect(state.playerScore).toBe(0);
    expect(state.aiScore).toBe(0);
  });

  it("should stop ball movement when transitioning from gameover to start", () => {
    const state = createInitialState();
    state.status = "gameover";
    state.ball.dx = 4;
    state.ball.dy = 2;
    handleGameTransition(state, { key: "a" });
    expect(state.ball.dx).toBe(0);
    expect(state.ball.dy).toBe(0);
  });

  it("should center paddles when transitioning from gameover to start", () => {
    const state = createInitialState();
    state.status = "gameover";
    state.playerPaddle.y = 50;
    state.aiPaddle.y = 500;
    handleGameTransition(state, { key: "a" });
    const centerY = (CANVAS_HEIGHT - PADDLE_HEIGHT) / 2;
    expect(state.playerPaddle.y).toBe(centerY);
    expect(state.aiPaddle.y).toBe(centerY);
  });

  it("should do nothing when status is playing", () => {
    const state = createInitialState();
    state.status = "playing";
    state.playerScore = 3;
    handleGameTransition(state, { key: "a" });
    expect(state.status).toBe("playing");
    expect(state.playerScore).toBe(3);
  });
});

describe("checkCollisions triggers game over", () => {
  it("should trigger game over when AI scores the winning point", () => {
    const state = createInitialState();
    state.status = "playing";
    state.aiScore = WINNING_SCORE - 1;
    // Place ball past left boundary (AI scores)
    state.ball.x = -(BALL_RADIUS + 1);
    state.ball.dx = -4;
    state.ball.dy = 0;
    checkCollisions(state);
    expect(state.aiScore).toBe(WINNING_SCORE);
    expect(state.status).toBe("gameover");
    expect(state.winner).toBe("ai");
  });

  it("should trigger game over when player scores the winning point", () => {
    const state = createInitialState();
    state.status = "playing";
    state.playerScore = WINNING_SCORE - 1;
    // Place ball past right boundary (player scores)
    state.ball.x = CANVAS_WIDTH + BALL_RADIUS + 1;
    state.ball.dx = 4;
    state.ball.dy = 0;
    checkCollisions(state);
    expect(state.playerScore).toBe(WINNING_SCORE);
    expect(state.status).toBe("gameover");
    expect(state.winner).toBe("player");
  });

  it("should not trigger game over when score is below WINNING_SCORE after scoring", () => {
    const state = createInitialState();
    state.status = "playing";
    state.playerScore = 2;
    // Place ball past right boundary (player scores)
    state.ball.x = CANVAS_WIDTH + BALL_RADIUS + 1;
    state.ball.dx = 4;
    state.ball.dy = 0;
    checkCollisions(state);
    expect(state.playerScore).toBe(3);
    expect(state.status).toBe("playing");
    expect(state.winner).toBeNull();
  });
});
