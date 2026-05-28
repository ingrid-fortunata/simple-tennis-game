/**
 * Test helper that imports game logic functions for testing.
 *
 * Since game.js is designed to run in the browser via a script tag,
 * we use conditional module.exports at the bottom of game.js to make
 * functions available in Node.js for testing purposes.
 *
 * We use createRequire to load the CJS module from an ESM context.
 */

import { createRequire } from "module";
const require = createRequire(import.meta.url);

const game = require("../../game.js");

export const {
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  PADDLE_WIDTH,
  PADDLE_HEIGHT,
  PADDLE_SPEED,
  BALL_RADIUS,
  BALL_SPEED_X,
  BALL_MAX_SPEED_Y,
  PLAYER_PADDLE_X,
  AI_PADDLE_X,
  WINNING_SCORE,
  AI_SPEED_FACTOR,
  AI_MIN_SPEED,
  AI_REACTION_ZONE,
  AI_ERROR_MARGIN,
  MAX_TRAIL_LENGTH,
  MAX_PARTICLES,
  SCREEN_SHAKE_DURATION,
  SCREEN_SHAKE_INTENSITY,
  SCORE_POP_DURATION,
  PADDLE_GLOW_DECAY,
  BALL_PULSE_SPEED,
  CENTER_LINE_SPEED,
  BACKGROUND_HUE_SPEED,
  THEME,
  clamp,
  createInitialState,
  handleKeyDown,
  handleKeyUp,
  setGameState,
  registerInputHandlers,
  moveAIPaddle,
  movePlayerPaddle,
  moveBall,
  launchBall,
  resetBall,
  checkCollisions,
  checkGameOver,
  startGame,
  handleGameTransition,
  spawnParticles,
  addTrailPoint,
  updateParticles,
  triggerScreenShake,
  triggerScorePop,
  updateEffects,
  render,
  renderBackground,
  renderStartScreen,
  renderGameOverScreen,
  gameLoop,
  initGame,
  requestFrame,
} = game;

export default game;
