import { describe, it, expect, beforeEach } from "vitest";
import {
  createInitialState,
  spawnParticles,
  addTrailPoint,
  updateParticles,
  MAX_TRAIL_LENGTH,
  MAX_PARTICLES,
} from "../helpers/game-helper.js";

describe("Particle System", () => {
  let state;

  beforeEach(() => {
    state = createInitialState();
  });

  describe("spawnParticles", () => {
    it("creates the specified number of particles", () => {
      spawnParticles(state, 100, 200, "#ff0000", 5);
      expect(state.effects.particles.length).toBe(5);
    });

    it("creates particles at the given position", () => {
      spawnParticles(state, 150, 250, "#00ff00", 3);
      for (const p of state.effects.particles) {
        expect(p.x).toBe(150);
        expect(p.y).toBe(250);
      }
    });

    it("creates particles with the given color", () => {
      spawnParticles(state, 100, 200, "#0000ff", 4);
      for (const p of state.effects.particles) {
        expect(p.color).toBe("#0000ff");
      }
    });

    it("creates particles with valid properties", () => {
      spawnParticles(state, 100, 200, "#ff0000", 10);
      for (const p of state.effects.particles) {
        expect(p.life).toBe(1.0);
        expect(p.dx).toBeGreaterThanOrEqual(-3);
        expect(p.dx).toBeLessThanOrEqual(3);
        expect(p.dy).toBeGreaterThanOrEqual(-3);
        expect(p.dy).toBeLessThanOrEqual(3);
        expect(p.size).toBeGreaterThanOrEqual(2);
        expect(p.size).toBeLessThanOrEqual(6);
      }
    });

    it("caps total particles at MAX_PARTICLES", () => {
      spawnParticles(state, 100, 200, "#ff0000", 60);
      expect(state.effects.particles.length).toBe(MAX_PARTICLES);
    });

    it("removes oldest particles when exceeding MAX_PARTICLES", () => {
      // Spawn initial batch
      spawnParticles(state, 10, 10, "#aaaaaa", 40);
      // Spawn more to exceed limit
      spawnParticles(state, 500, 500, "#bbbbbb", 20);
      expect(state.effects.particles.length).toBe(MAX_PARTICLES);
      // The newest particles (at 500,500) should still be present
      const lastParticle =
        state.effects.particles[state.effects.particles.length - 1];
      expect(lastParticle.x).toBe(500);
      expect(lastParticle.y).toBe(500);
    });
  });

  describe("addTrailPoint", () => {
    it("adds the ball position to the trail", () => {
      state.ball.x = 300;
      state.ball.y = 400;
      addTrailPoint(state);
      expect(state.effects.ballTrail.length).toBe(1);
      expect(state.effects.ballTrail[0]).toEqual({
        x: 300,
        y: 400,
        alpha: 1.0,
      });
    });

    it("caps trail length at MAX_TRAIL_LENGTH", () => {
      for (let i = 0; i < MAX_TRAIL_LENGTH + 5; i++) {
        state.ball.x = i;
        state.ball.y = i * 2;
        addTrailPoint(state);
      }
      expect(state.effects.ballTrail.length).toBe(MAX_TRAIL_LENGTH);
    });

    it("removes oldest trail point when exceeding MAX_TRAIL_LENGTH", () => {
      for (let i = 0; i < MAX_TRAIL_LENGTH + 1; i++) {
        state.ball.x = i * 10;
        state.ball.y = i * 20;
        addTrailPoint(state);
      }
      // The first point (x=0, y=0) should have been removed
      expect(state.effects.ballTrail[0].x).toBe(10);
      expect(state.effects.ballTrail[0].y).toBe(20);
    });
  });

  describe("updateParticles", () => {
    it("moves particles by their velocity", () => {
      state.effects.particles.push({
        x: 100,
        y: 200,
        dx: 2,
        dy: -1,
        life: 1.0,
        color: "#ff0000",
        size: 4,
      });
      updateParticles(state);
      expect(state.effects.particles[0].x).toBe(102);
      expect(state.effects.particles[0].y).toBe(199);
    });

    it("decays particle life by 0.03 per frame", () => {
      state.effects.particles.push({
        x: 100,
        y: 200,
        dx: 0,
        dy: 0,
        life: 1.0,
        color: "#ff0000",
        size: 4,
      });
      updateParticles(state);
      expect(state.effects.particles[0].life).toBeCloseTo(0.97);
    });

    it("removes dead particles (life <= 0)", () => {
      state.effects.particles.push({
        x: 100,
        y: 200,
        dx: 0,
        dy: 0,
        life: 0.02,
        color: "#ff0000",
        size: 4,
      });
      updateParticles(state);
      expect(state.effects.particles.length).toBe(0);
    });

    it("decays trail point alphas", () => {
      state.effects.ballTrail.push({ x: 100, y: 200, alpha: 1.0 });
      updateParticles(state);
      expect(state.effects.ballTrail[0].alpha).toBeCloseTo(0.92);
    });

    it("removes trail points with alpha <= 0", () => {
      state.effects.ballTrail.push({ x: 100, y: 200, alpha: 0.05 });
      updateParticles(state);
      expect(state.effects.ballTrail.length).toBe(0);
    });
  });
});
