import { describe, it, expect, beforeEach } from "vitest";
import {
  handleKeyDown,
  handleKeyUp,
  setGameState,
  createInitialState,
} from "../helpers/game-helper.js";

describe("Keyboard Input Handling", () => {
  let state;

  beforeEach(() => {
    state = createInitialState();
    state.status = "playing";
    setGameState(state);
  });

  describe("handleKeyDown", () => {
    it("should set ArrowUp to true when ArrowUp key is pressed", () => {
      handleKeyDown({ key: "ArrowUp" });
      expect(state.keys.ArrowUp).toBe(true);
    });

    it("should set ArrowDown to true when ArrowDown key is pressed", () => {
      handleKeyDown({ key: "ArrowDown" });
      expect(state.keys.ArrowDown).toBe(true);
    });

    it("should ignore keys other than ArrowUp and ArrowDown", () => {
      handleKeyDown({ key: "ArrowLeft" });
      handleKeyDown({ key: "Space" });
      handleKeyDown({ key: "w" });
      expect(state.keys.ArrowUp).toBe(false);
      expect(state.keys.ArrowDown).toBe(false);
    });

    it("should ignore input when game status is 'start'", () => {
      state.status = "start";
      handleKeyDown({ key: "ArrowUp" });
      handleKeyDown({ key: "ArrowDown" });
      expect(state.keys.ArrowUp).toBe(false);
      expect(state.keys.ArrowDown).toBe(false);
    });

    it("should ignore input when game status is 'gameover'", () => {
      state.status = "gameover";
      handleKeyDown({ key: "ArrowUp" });
      handleKeyDown({ key: "ArrowDown" });
      expect(state.keys.ArrowUp).toBe(false);
      expect(state.keys.ArrowDown).toBe(false);
    });

    it("should not crash when state is null", () => {
      setGameState(null);
      expect(() => handleKeyDown({ key: "ArrowUp" })).not.toThrow();
    });
  });

  describe("handleKeyUp", () => {
    it("should set ArrowUp to false when ArrowUp key is released", () => {
      state.keys.ArrowUp = true;
      handleKeyUp({ key: "ArrowUp" });
      expect(state.keys.ArrowUp).toBe(false);
    });

    it("should set ArrowDown to false when ArrowDown key is released", () => {
      state.keys.ArrowDown = true;
      handleKeyUp({ key: "ArrowDown" });
      expect(state.keys.ArrowDown).toBe(false);
    });

    it("should ignore keys other than ArrowUp and ArrowDown", () => {
      state.keys.ArrowUp = true;
      state.keys.ArrowDown = true;
      handleKeyUp({ key: "ArrowLeft" });
      handleKeyUp({ key: "Space" });
      expect(state.keys.ArrowUp).toBe(true);
      expect(state.keys.ArrowDown).toBe(true);
    });

    it("should ignore input when game status is 'start'", () => {
      state.keys.ArrowUp = true;
      state.status = "start";
      handleKeyUp({ key: "ArrowUp" });
      expect(state.keys.ArrowUp).toBe(true);
    });

    it("should ignore input when game status is 'gameover'", () => {
      state.keys.ArrowDown = true;
      state.status = "gameover";
      handleKeyUp({ key: "ArrowDown" });
      expect(state.keys.ArrowDown).toBe(true);
    });

    it("should not crash when state is null", () => {
      setGameState(null);
      expect(() => handleKeyUp({ key: "ArrowUp" })).not.toThrow();
    });
  });

  describe("setGameState", () => {
    it("should allow setting state to a valid game state object", () => {
      const newState = createInitialState();
      newState.status = "playing";
      setGameState(newState);
      handleKeyDown({ key: "ArrowUp" });
      expect(newState.keys.ArrowUp).toBe(true);
    });

    it("should allow setting state to null", () => {
      setGameState(null);
      expect(() => handleKeyDown({ key: "ArrowUp" })).not.toThrow();
    });
  });
});
