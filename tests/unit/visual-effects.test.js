import { describe, it, expect } from "vitest";
import {
  createInitialState,
  triggerScreenShake,
  triggerScorePop,
  updateEffects,
  SCREEN_SHAKE_DURATION,
  SCREEN_SHAKE_INTENSITY,
  SCORE_POP_DURATION,
  PADDLE_GLOW_DECAY,
  BALL_PULSE_SPEED,
  CENTER_LINE_SPEED,
  BACKGROUND_HUE_SPEED,
} from "../helpers/game-helper.js";

describe("triggerScreenShake", () => {
  it("sets screen shake with correct intensity, duration, and elapsed", () => {
    const state = createInitialState();
    triggerScreenShake(state);

    expect(state.effects.screenShake.intensity).toBe(SCREEN_SHAKE_INTENSITY);
    expect(state.effects.screenShake.duration).toBe(SCREEN_SHAKE_DURATION);
    expect(state.effects.screenShake.elapsed).toBe(0);
  });

  it("resets elapsed to 0 when triggered again", () => {
    const state = createInitialState();
    triggerScreenShake(state);
    state.effects.screenShake.elapsed = 5;
    triggerScreenShake(state);

    expect(state.effects.screenShake.elapsed).toBe(0);
  });
});

describe("triggerScorePop", () => {
  it("sets score pop animation for left side", () => {
    const state = createInitialState();
    triggerScorePop(state, "left");

    expect(state.effects.scorePopAnimation.side).toBe("left");
    expect(state.effects.scorePopAnimation.scale).toBe(1.5);
    expect(state.effects.scorePopAnimation.elapsed).toBe(0);
  });

  it("sets score pop animation for right side", () => {
    const state = createInitialState();
    triggerScorePop(state, "right");

    expect(state.effects.scorePopAnimation.side).toBe("right");
    expect(state.effects.scorePopAnimation.scale).toBe(1.5);
    expect(state.effects.scorePopAnimation.elapsed).toBe(0);
  });
});

describe("updateEffects", () => {
  describe("screen shake", () => {
    it("increments elapsed and decays intensity linearly", () => {
      const state = createInitialState();
      triggerScreenShake(state);
      updateEffects(state);

      expect(state.effects.screenShake.elapsed).toBe(1);
      const expectedIntensity =
        SCREEN_SHAKE_INTENSITY * (1 - 1 / SCREEN_SHAKE_DURATION);
      expect(state.effects.screenShake.intensity).toBeCloseTo(
        expectedIntensity,
      );
    });

    it("intensity reaches 0 after SCREEN_SHAKE_DURATION frames", () => {
      const state = createInitialState();
      triggerScreenShake(state);

      for (let i = 0; i < SCREEN_SHAKE_DURATION; i++) {
        updateEffects(state);
      }

      expect(state.effects.screenShake.intensity).toBe(0);
      expect(state.effects.screenShake.elapsed).toBe(SCREEN_SHAKE_DURATION);
    });

    it("does not update when elapsed >= duration", () => {
      const state = createInitialState();
      // No shake triggered, elapsed=0, duration=0
      updateEffects(state);
      expect(state.effects.screenShake.intensity).toBe(0);
    });
  });

  describe("score pop animation", () => {
    it("increments elapsed and eases scale toward 1.0", () => {
      const state = createInitialState();
      triggerScorePop(state, "left");
      updateEffects(state);

      expect(state.effects.scorePopAnimation.elapsed).toBe(1);
      const expectedScale = 1 + 0.5 * (1 - 1 / SCORE_POP_DURATION);
      expect(state.effects.scorePopAnimation.scale).toBeCloseTo(expectedScale);
    });

    it("scale returns to 1.0 after SCORE_POP_DURATION frames", () => {
      const state = createInitialState();
      triggerScorePop(state, "right");

      for (let i = 0; i < SCORE_POP_DURATION; i++) {
        updateEffects(state);
      }

      expect(state.effects.scorePopAnimation.scale).toBe(1);
      expect(state.effects.scorePopAnimation.side).toBe(null);
    });
  });

  describe("paddle glow decay", () => {
    it("decays player glow by PADDLE_GLOW_DECAY per frame", () => {
      const state = createInitialState();
      state.effects.paddleGlow.player = 1.0;
      updateEffects(state);

      expect(state.effects.paddleGlow.player).toBeCloseTo(
        1.0 - PADDLE_GLOW_DECAY,
      );
    });

    it("decays ai glow by PADDLE_GLOW_DECAY per frame", () => {
      const state = createInitialState();
      state.effects.paddleGlow.ai = 0.5;
      updateEffects(state);

      expect(state.effects.paddleGlow.ai).toBeCloseTo(0.5 - PADDLE_GLOW_DECAY);
    });

    it("clamps glow to 0 (does not go negative)", () => {
      const state = createInitialState();
      state.effects.paddleGlow.player = 0.02;
      updateEffects(state);

      expect(state.effects.paddleGlow.player).toBe(0);
    });
  });

  describe("ball pulse", () => {
    it("increments ballPulse by BALL_PULSE_SPEED", () => {
      const state = createInitialState();
      updateEffects(state);

      expect(state.effects.ballPulse).toBeCloseTo(BALL_PULSE_SPEED);
    });

    it("wraps at 2*PI", () => {
      const state = createInitialState();
      state.effects.ballPulse = 2 * Math.PI - 0.05;
      updateEffects(state);

      // Should wrap: (2*PI - 0.05 + 0.1) - 2*PI = 0.05
      expect(state.effects.ballPulse).toBeCloseTo(0.05);
    });
  });

  describe("center line dash", () => {
    it("increments centerLineDash by CENTER_LINE_SPEED", () => {
      const state = createInitialState();
      updateEffects(state);

      expect(state.effects.centerLineDash).toBe(CENTER_LINE_SPEED);
    });
  });

  describe("background hue", () => {
    it("increments backgroundHue by BACKGROUND_HUE_SPEED", () => {
      const state = createInitialState();
      updateEffects(state);

      expect(state.effects.backgroundHue).toBeCloseTo(
        240 + BACKGROUND_HUE_SPEED,
      );
    });

    it("wraps at 360", () => {
      const state = createInitialState();
      state.effects.backgroundHue = 359.95;
      updateEffects(state);

      // Should wrap: (359.95 + 0.1) - 360 = 0.05
      expect(state.effects.backgroundHue).toBeCloseTo(0.05);
    });
  });

  describe("particle integration", () => {
    it("calls updateParticles to decay particle life", () => {
      const state = createInitialState();
      state.effects.particles.push({
        x: 100,
        y: 100,
        dx: 1,
        dy: 1,
        life: 1.0,
        color: "#fff",
        size: 3,
      });
      updateEffects(state);

      expect(state.effects.particles[0].life).toBeLessThan(1.0);
      expect(state.effects.particles[0].x).toBe(101);
      expect(state.effects.particles[0].y).toBe(101);
    });
  });
});
