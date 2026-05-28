// =============================================================================
// Game Constants
// =============================================================================

const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 600;
const PADDLE_WIDTH = 10;
const PADDLE_HEIGHT = 80;
const PADDLE_SPEED = 5;
const BALL_RADIUS = 8;
const BALL_SPEED_X = 4;
const BALL_MAX_SPEED_Y = 4;
const PLAYER_PADDLE_X = 20;
const AI_PADDLE_X = CANVAS_WIDTH - 20 - PADDLE_WIDTH;
const WINNING_SCORE = 5;
const AI_SPEED_FACTOR = 0.85;
const AI_MIN_SPEED = 2.0;
const AI_REACTION_ZONE = CANVAS_WIDTH * 0.6; // AI only reacts when ball is past 60% of canvas width
const AI_ERROR_MARGIN = 30; // max pixels of random offset in AI targeting

// Visual Effect Constants
const MAX_TRAIL_LENGTH = 12;
const MAX_PARTICLES = 50;
const SCREEN_SHAKE_DURATION = 15;
const SCREEN_SHAKE_INTENSITY = 6;
const SCORE_POP_DURATION = 30;
const PADDLE_GLOW_DECAY = 0.05;
const BALL_PULSE_SPEED = 0.1;
const CENTER_LINE_SPEED = 1;
const BACKGROUND_HUE_SPEED = 0.1;

// =============================================================================
// Color Theme
// =============================================================================

const THEME = {
  // Background: deep dark gradient with subtle hue rotation
  bgGradientStart: "hsl(240, 30%, 8%)",
  bgGradientEnd: "hsl(280, 30%, 12%)",

  // Player paddle: cyan/electric blue neon
  playerPaddleColor: "#00f5ff",
  playerGlowColor: "rgba(0, 245, 255, 0.8)",

  // AI paddle: magenta/hot pink neon
  aiPaddleColor: "#ff00e5",
  aiGlowColor: "rgba(255, 0, 229, 0.8)",

  // Ball: bright yellow/gold with white core
  ballColor: "#ffdd00",
  ballGlowColor: "rgba(255, 221, 0, 0.6)",
  ballCoreColor: "#ffffff",

  // Center line: subtle gradient between player and AI colors
  centerLineColor: "rgba(255, 255, 255, 0.3)",

  // Score text: white with glow
  scoreColor: "#ffffff",
  scoreGlow: "rgba(255, 255, 255, 0.5)",

  // Particles: mix of player/AI/ball colors
  particleColors: ["#00f5ff", "#ff00e5", "#ffdd00", "#ff6b35", "#7b2ff7"],

  // UI text
  titleColor: "#ffffff",
  subtitleColor: "rgba(255, 255, 255, 0.7)",
};

// =============================================================================
// Utility Functions
// =============================================================================

/**
 * Clamps a value between a minimum and maximum.
 * @param {number} value - The value to clamp
 * @param {number} min - The minimum bound
 * @param {number} max - The maximum bound
 * @returns {number} The clamped value
 */
function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

// =============================================================================
// Initial State Factory
// =============================================================================

/**
 * Creates the initial game state with default positions and effects.
 * @returns {object} The full GameState object
 */
function createInitialState() {
  return {
    status: "start",
    winner: null,
    playerScore: 0,
    aiScore: 0,
    ball: {
      x: CANVAS_WIDTH / 2,
      y: CANVAS_HEIGHT / 2,
      radius: BALL_RADIUS,
      dx: 0,
      dy: 0,
    },
    playerPaddle: {
      x: PLAYER_PADDLE_X,
      y: (CANVAS_HEIGHT - PADDLE_HEIGHT) / 2,
      width: PADDLE_WIDTH,
      height: PADDLE_HEIGHT,
      speed: PADDLE_SPEED,
    },
    aiPaddle: {
      x: AI_PADDLE_X,
      y: (CANVAS_HEIGHT - PADDLE_HEIGHT) / 2,
      width: PADDLE_WIDTH,
      height: PADDLE_HEIGHT,
      speed: 0,
    },
    keys: {
      ArrowUp: false,
      ArrowDown: false,
    },
    gameOverTime: 0,
    aiTargetOffset: 0, // random offset that makes AI imperfect
    effects: {
      particles: [],
      ballTrail: [],
      screenShake: { intensity: 0, duration: 0, elapsed: 0 },
      scorePopAnimation: { side: null, scale: 1, elapsed: 0 },
      paddleGlow: { player: 0, ai: 0 },
      ballPulse: 0,
      centerLineDash: 0,
      backgroundHue: 240,
    },
  };
}

// =============================================================================
// Player Paddle Movement
// =============================================================================

/**
 * Moves the player paddle based on the current key state.
 * Moves up by PADDLE_SPEED when ArrowUp is held, down when ArrowDown is held.
 * Clamps the paddle y-position to stay within canvas bounds.
 * @param {object} state - The game state object
 */
function movePlayerPaddle(state) {
  if (state.keys.ArrowUp) {
    state.playerPaddle.y -= PADDLE_SPEED;
  }
  if (state.keys.ArrowDown) {
    state.playerPaddle.y += PADDLE_SPEED;
  }
  state.playerPaddle.y = clamp(
    state.playerPaddle.y,
    0,
    CANVAS_HEIGHT - PADDLE_HEIGHT,
  );
}

// =============================================================================
// AI Paddle Movement
// =============================================================================

/**
 * Moves the AI paddle toward the ball's y-position with imperfect tracking.
 * The AI only actively tracks when the ball is heading toward it and past the
 * reaction zone. It also has a random offset that makes it occasionally miss.
 * @param {object} state - The game state object
 */
function moveAIPaddle(state) {
  const aiCenter = state.aiPaddle.y + PADDLE_HEIGHT / 2;

  // AI only actively tracks when ball is moving toward it (dx > 0) and past reaction zone
  let targetY;
  if (state.ball.dx > 0 && state.ball.x >= AI_REACTION_ZONE) {
    // Active tracking with imperfect aim
    targetY = state.ball.y + state.aiTargetOffset;
  } else if (state.ball.dx > 0) {
    // Ball heading toward AI but still far — drift toward center
    targetY = CANVAS_HEIGHT / 2;
  } else {
    // Ball heading away — slowly return to center
    targetY = CANVAS_HEIGHT / 2;
  }

  const diff = targetY - aiCenter;

  // AI speed scales with ball vertical speed but has a guaranteed minimum
  const maxMove = Math.max(
    AI_MIN_SPEED,
    AI_SPEED_FACTOR * Math.abs(state.ball.dy),
  );

  // Move toward target, limited by maxMove
  let move = 0;
  if (diff > 0) {
    move = Math.min(diff, maxMove);
  } else if (diff < 0) {
    move = Math.max(diff, -maxMove);
  }

  state.aiPaddle.y += move;

  // Clamp to canvas bounds
  state.aiPaddle.y = clamp(state.aiPaddle.y, 0, CANVAS_HEIGHT - PADDLE_HEIGHT);
}

// =============================================================================
// Ball Movement and Launch
// =============================================================================

/**
 * Moves the ball by applying its velocity (dx/dy) to its position each frame.
 * @param {object} state - The game state object
 */
function moveBall(state) {
  state.ball.x += state.ball.dx;
  state.ball.y += state.ball.dy;
}

/**
 * Launches the ball at a random angle between -45° and 45°, directed randomly left or right.
 * Sets ball.dx and ball.dy based on the computed angle and direction.
 * @param {object} ball - The ball object with dx and dy properties
 */
function launchBall(ball) {
  const angle = (Math.random() * 90 - 45) * (Math.PI / 180); // -45° to +45° in radians
  const direction = Math.random() < 0.5 ? -1 : 1; // left or right
  ball.dx = direction * BALL_SPEED_X * Math.cos(angle);
  ball.dy = BALL_MAX_SPEED_Y * Math.sin(angle);
}

/**
 * Resets the ball to the center of the canvas and launches it in a random direction.
 * Also randomizes the AI's targeting offset for the new rally.
 * @param {object} state - The game state object
 */
function resetBall(state) {
  state.ball.x = CANVAS_WIDTH / 2;
  state.ball.y = CANVAS_HEIGHT / 2;
  // Give AI a new random aiming error for this rally
  state.aiTargetOffset = (Math.random() - 0.5) * 2 * AI_ERROR_MARGIN;
  launchBall(state.ball);
}

// =============================================================================
// Collision Detection
// =============================================================================

/**
 * Checks and handles all collisions: wall bounces, paddle bounces, and scoring.
 * Mutates state directly.
 * @param {object} state - The game state object
 */
function checkCollisions(state) {
  const ball = state.ball;

  // --- Wall collisions (top/bottom boundaries) ---
  if (ball.y - ball.radius <= 0) {
    ball.dy = -ball.dy;
    ball.y = ball.radius; // clamp to stay in bounds
  } else if (ball.y + ball.radius >= CANVAS_HEIGHT) {
    ball.dy = -ball.dy;
    ball.y = CANVAS_HEIGHT - ball.radius; // clamp to stay in bounds
  }

  // --- Paddle collisions (AABB overlap) ---
  // Ball bounding box
  const ballLeft = ball.x - ball.radius;
  const ballRight = ball.x + ball.radius;
  const ballTop = ball.y - ball.radius;
  const ballBottom = ball.y + ball.radius;

  // Player paddle collision (ball moving left, dx < 0)
  if (ball.dx < 0) {
    const paddle = state.playerPaddle;
    const paddleRight = paddle.x + paddle.width;
    const paddleBottom = paddle.y + paddle.height;

    if (
      ballLeft <= paddleRight &&
      ballRight >= paddle.x &&
      ballTop <= paddleBottom &&
      ballBottom >= paddle.y
    ) {
      ball.dx = -ball.dx;
      ball.x = paddleRight + ball.radius; // push ball out of paddle
    }
  }

  // AI paddle collision (ball moving right, dx > 0)
  if (ball.dx > 0) {
    const paddle = state.aiPaddle;
    const paddleRight = paddle.x + paddle.width;
    const paddleBottom = paddle.y + paddle.height;

    if (
      ballLeft <= paddleRight &&
      ballRight >= paddle.x &&
      ballTop <= paddleBottom &&
      ballBottom >= paddle.y
    ) {
      ball.dx = -ball.dx;
      ball.x = paddle.x - ball.radius; // push ball out of paddle
    }
  }

  // --- Scoring ---
  if (ball.x + ball.radius < 0) {
    // Ball passed left boundary — AI scores
    state.aiScore++;
    resetBall(state);
    checkGameOver(state);
  } else if (ball.x - ball.radius > CANVAS_WIDTH) {
    // Ball passed right boundary — Player scores
    state.playerScore++;
    resetBall(state);
    checkGameOver(state);
  }
}

// =============================================================================
// Game State Transitions
// =============================================================================

/**
 * Checks if either player has reached the winning score.
 * If so, transitions the game to 'gameover' state and sets the winner.
 * @param {object} state - The game state object
 */
function checkGameOver(state) {
  if (state.playerScore >= WINNING_SCORE) {
    state.status = "gameover";
    state.winner = "player";
    state.gameOverTime = Date.now();
  } else if (state.aiScore >= WINNING_SCORE) {
    state.status = "gameover";
    state.winner = "ai";
    state.gameOverTime = Date.now();
  }
}

/**
 * Transitions from 'start' to 'playing' state.
 * Resets scores to 0, centers both paddles, resets keys, and launches the ball.
 * @param {object} state - The game state object
 */
function startGame(state) {
  state.status = "playing";
  state.winner = null;
  state.playerScore = 0;
  state.aiScore = 0;
  state.playerPaddle.y = (CANVAS_HEIGHT - PADDLE_HEIGHT) / 2;
  state.aiPaddle.y = (CANVAS_HEIGHT - PADDLE_HEIGHT) / 2;
  state.keys.ArrowUp = false;
  state.keys.ArrowDown = false;
  state.ball.x = CANVAS_WIDTH / 2;
  state.ball.y = CANVAS_HEIGHT / 2;
  state.aiTargetOffset = (Math.random() - 0.5) * 2 * AI_ERROR_MARGIN;
  launchBall(state.ball);
}

/**
 * Handles game state transitions based on key press events.
 * - Start screen + any key → start playing
 * - Game over screen + any key → return to start screen
 * @param {object} state - The game state object
 * @param {KeyboardEvent} event - The keyboard event
 */
function handleGameTransition(state, event) {
  if (state.status === "start") {
    startGame(state);
  } else if (state.status === "gameover") {
    // Require at least 2 seconds on the game over screen before accepting input
    const elapsed = Date.now() - (state.gameOverTime || 0);
    if (elapsed < 2000) return;

    state.status = "start";
    state.winner = null;
    state.playerScore = 0;
    state.aiScore = 0;
    state.playerPaddle.y = (CANVAS_HEIGHT - PADDLE_HEIGHT) / 2;
    state.aiPaddle.y = (CANVAS_HEIGHT - PADDLE_HEIGHT) / 2;
    state.keys.ArrowUp = false;
    state.keys.ArrowDown = false;
    state.ball.x = CANVAS_WIDTH / 2;
    state.ball.y = CANVAS_HEIGHT / 2;
    state.ball.dx = 0;
    state.ball.dy = 0;
  }
}

// =============================================================================
// Particle System and Ball Trail
// =============================================================================

/**
 * Spawns particles at a given position with random velocities and sizes.
 * Pushes new particles to state.effects.particles. Caps total at MAX_PARTICLES
 * by removing oldest particles if the limit is exceeded.
 * @param {object} state - The game state object
 * @param {number} x - The x-position to spawn particles at
 * @param {number} y - The y-position to spawn particles at
 * @param {string} color - The color for the particles
 * @param {number} count - The number of particles to create
 */
function spawnParticles(state, x, y, color, count) {
  for (let i = 0; i < count; i++) {
    state.effects.particles.push({
      x: x,
      y: y,
      dx: (Math.random() - 0.5) * 6, // random velocity -3 to 3
      dy: (Math.random() - 0.5) * 6, // random velocity -3 to 3
      life: 1.0,
      color: color,
      size: Math.random() * 4 + 2, // random size 2 to 6
    });
  }
  // Cap at MAX_PARTICLES by removing oldest
  while (state.effects.particles.length > MAX_PARTICLES) {
    state.effects.particles.shift();
  }
}

/**
 * Adds the current ball position to the ball trail array.
 * Manages the MAX_TRAIL_LENGTH cap by removing the oldest entry when exceeded.
 * @param {object} state - The game state object
 */
function addTrailPoint(state) {
  state.effects.ballTrail.push({
    x: state.ball.x,
    y: state.ball.y,
    alpha: 1.0,
  });
  if (state.effects.ballTrail.length > MAX_TRAIL_LENGTH) {
    state.effects.ballTrail.shift();
  }
}

/**
 * Updates all particles: moves them by their velocity, decays life,
 * and removes dead particles. Also decays trail point alphas and removes dead ones.
 * @param {object} state - The game state object
 */
function updateParticles(state) {
  // Update particles
  for (let i = state.effects.particles.length - 1; i >= 0; i--) {
    const p = state.effects.particles[i];
    p.x += p.dx;
    p.y += p.dy;
    p.life -= 0.03;
    if (p.life <= 0) {
      state.effects.particles.splice(i, 1);
    }
  }

  // Decay trail point alphas and remove dead ones
  for (let i = state.effects.ballTrail.length - 1; i >= 0; i--) {
    state.effects.ballTrail[i].alpha -= 0.08;
    if (state.effects.ballTrail[i].alpha <= 0) {
      state.effects.ballTrail.splice(i, 1);
    }
  }
}

// =============================================================================
// Screen Shake, Score Pop, Paddle Glow, Ball Pulse, and Effects Update
// =============================================================================

/**
 * Triggers screen shake effect by setting intensity and duration.
 * Called when a point is scored.
 * @param {object} state - The game state object
 */
function triggerScreenShake(state) {
  state.effects.screenShake = {
    intensity: SCREEN_SHAKE_INTENSITY,
    duration: SCREEN_SHAKE_DURATION,
    elapsed: 0,
  };
}

/**
 * Triggers score pop animation for the specified side.
 * The score scales up to 1.5x and eases back to 1.0x.
 * @param {object} state - The game state object
 * @param {string} side - 'left' or 'right' indicating which score to animate
 */
function triggerScorePop(state, side) {
  state.effects.scorePopAnimation = {
    side: side,
    scale: 1.5,
    elapsed: 0,
  };
}

/**
 * Updates all visual effect states each frame.
 * - Screen shake: increments elapsed, decays intensity linearly
 * - Score pop: increments elapsed, eases scale back toward 1.0
 * - Paddle glow: decays both player and ai by PADDLE_GLOW_DECAY, clamped to 0
 * - Ball pulse: increments ballPulse by BALL_PULSE_SPEED, wraps at 2*PI
 * - Center line: increments centerLineDash by CENTER_LINE_SPEED
 * - Background hue: increments backgroundHue by BACKGROUND_HUE_SPEED, wraps at 360
 * - Calls updateParticles(state) to update particles and trail
 * @param {object} state - The game state object
 */
function updateEffects(state) {
  // Screen shake: if elapsed < duration, increment elapsed
  if (state.effects.screenShake.elapsed < state.effects.screenShake.duration) {
    state.effects.screenShake.elapsed++;
    // Intensity decays linearly
    state.effects.screenShake.intensity =
      SCREEN_SHAKE_INTENSITY *
      (1 -
        state.effects.screenShake.elapsed / state.effects.screenShake.duration);
  } else {
    state.effects.screenShake.intensity = 0;
  }

  // Score pop: if elapsed < SCORE_POP_DURATION, increment elapsed, ease scale back toward 1.0
  if (state.effects.scorePopAnimation.elapsed < SCORE_POP_DURATION) {
    state.effects.scorePopAnimation.elapsed++;
    state.effects.scorePopAnimation.scale =
      1 +
      0.5 * (1 - state.effects.scorePopAnimation.elapsed / SCORE_POP_DURATION);
    // When animation completes, reset side
    if (state.effects.scorePopAnimation.elapsed >= SCORE_POP_DURATION) {
      state.effects.scorePopAnimation.side = null;
    }
  } else {
    state.effects.scorePopAnimation.scale = 1;
    state.effects.scorePopAnimation.side = null;
  }

  // Paddle glow: decay both player and ai by PADDLE_GLOW_DECAY, clamp to 0
  state.effects.paddleGlow.player = Math.max(
    0,
    state.effects.paddleGlow.player - PADDLE_GLOW_DECAY,
  );
  state.effects.paddleGlow.ai = Math.max(
    0,
    state.effects.paddleGlow.ai - PADDLE_GLOW_DECAY,
  );

  // Ball pulse: increment by BALL_PULSE_SPEED, wrap at 2*PI
  state.effects.ballPulse += BALL_PULSE_SPEED;
  if (state.effects.ballPulse >= 2 * Math.PI) {
    state.effects.ballPulse -= 2 * Math.PI;
  }

  // Center line: increment dash offset by CENTER_LINE_SPEED
  state.effects.centerLineDash += CENTER_LINE_SPEED;

  // Background hue: increment by BACKGROUND_HUE_SPEED, wrap at 360
  state.effects.backgroundHue += BACKGROUND_HUE_SPEED;
  if (state.effects.backgroundHue >= 360) {
    state.effects.backgroundHue -= 360;
  }

  // Update particles and trail
  updateParticles(state);
}

// =============================================================================
// Module-level State Reference
// =============================================================================

let state = null;

/**
 * Sets the module-level game state reference.
 * Used by initGame() at runtime and by tests to inject state.
 * @param {object} s - The game state object
 */
function setGameState(s) {
  state = s;
}

// =============================================================================
// Input Handling
// =============================================================================

/**
 * Handles keydown events. Sets the corresponding key to true in state.keys.
 * Only tracks ArrowUp and ArrowDown. Ignores input when not playing.
 * @param {KeyboardEvent} event
 */
function handleKeyDown(event) {
  if (!state || state.status !== "playing") return;
  if (event.key === "ArrowUp" || event.key === "ArrowDown") {
    state.keys[event.key] = true;
  }
}

/**
 * Handles keyup events. Sets the corresponding key to false in state.keys.
 * Only tracks ArrowUp and ArrowDown. Ignores input when not playing.
 * @param {KeyboardEvent} event
 */
function handleKeyUp(event) {
  if (!state || state.status !== "playing") return;
  if (event.key === "ArrowUp" || event.key === "ArrowDown") {
    state.keys[event.key] = false;
  }
}

/**
 * Registers keyboard event listeners on the document.
 */
function registerInputHandlers() {
  document.addEventListener("keydown", handleKeyDown);
  document.addEventListener("keyup", handleKeyUp);
}

// =============================================================================
// Rendering Pipeline
// =============================================================================

/**
 * Main render function. Draws all visual layers in the correct order:
 * 1. Background gradient with rotating hue
 * 2. Animated dashed center line with gradient coloring
 * 3. Ball trail (fading circles)
 * 4. Active particles
 * 5. Paddles with neon glow
 * 6. Ball with pulse effect, glow, and bright core
 * 7. Scores with pop animation and glow
 * Screen shake offset is applied via canvas translate before drawing.
 *
 * @param {CanvasRenderingContext2D} ctx - The canvas 2D rendering context
 * @param {object} state - The game state object
 */
function render(ctx, state) {
  ctx.save();

  // --- Apply screen shake offset ---
  const shake = state.effects.screenShake;
  if (shake.intensity > 0) {
    const offsetX = (Math.random() - 0.5) * 2 * shake.intensity;
    const offsetY = (Math.random() - 0.5) * 2 * shake.intensity;
    ctx.translate(offsetX, offsetY);
  }

  // --- 1. Background gradient with rotating hue ---
  const hue = state.effects.backgroundHue;
  const bgGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  bgGrad.addColorStop(0, `hsl(${hue}, 30%, 8%)`);
  bgGrad.addColorStop(1, `hsl(${hue + 40}, 30%, 12%)`);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // --- 2. Animated dashed center line with gradient coloring ---
  ctx.save();
  ctx.setLineDash([10, 10]);
  ctx.lineDashOffset = -state.effects.centerLineDash;
  const lineGrad = ctx.createLinearGradient(
    CANVAS_WIDTH / 2,
    0,
    CANVAS_WIDTH / 2,
    CANVAS_HEIGHT,
  );
  lineGrad.addColorStop(0, THEME.playerGlowColor);
  lineGrad.addColorStop(0.5, THEME.centerLineColor);
  lineGrad.addColorStop(1, THEME.aiGlowColor);
  ctx.strokeStyle = lineGrad;
  ctx.lineWidth = 2;
  ctx.globalAlpha = 0.4;
  ctx.beginPath();
  ctx.moveTo(CANVAS_WIDTH / 2, 0);
  ctx.lineTo(CANVAS_WIDTH / 2, CANVAS_HEIGHT);
  ctx.stroke();
  ctx.restore();

  // --- 3. Ball trail (fading circles) ---
  for (let i = 0; i < state.effects.ballTrail.length; i++) {
    const point = state.effects.ballTrail[i];
    if (point.alpha <= 0) continue;
    ctx.save();
    ctx.globalAlpha = point.alpha * 0.5;
    ctx.fillStyle = THEME.ballColor;
    ctx.beginPath();
    const trailRadius = BALL_RADIUS * point.alpha;
    ctx.arc(point.x, point.y, trailRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // --- 4. Active particles ---
  for (let i = 0; i < state.effects.particles.length; i++) {
    const p = state.effects.particles[i];
    if (p.life <= 0) continue;
    ctx.save();
    ctx.globalAlpha = p.life;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // --- 5. Paddles with neon glow ---
  // Player paddle
  ctx.save();
  const playerGlowIntensity = state.effects.paddleGlow.player;
  ctx.shadowBlur = 10 + 20 * playerGlowIntensity;
  ctx.shadowColor = THEME.playerGlowColor;
  ctx.fillStyle = THEME.playerPaddleColor;
  ctx.fillRect(
    state.playerPaddle.x,
    state.playerPaddle.y,
    state.playerPaddle.width,
    state.playerPaddle.height,
  );
  ctx.restore();

  // AI paddle
  ctx.save();
  const aiGlowIntensity = state.effects.paddleGlow.ai;
  ctx.shadowBlur = 10 + 20 * aiGlowIntensity;
  ctx.shadowColor = THEME.aiGlowColor;
  ctx.fillStyle = THEME.aiPaddleColor;
  ctx.fillRect(
    state.aiPaddle.x,
    state.aiPaddle.y,
    state.aiPaddle.width,
    state.aiPaddle.height,
  );
  ctx.restore();

  // --- 6. Ball with pulse effect, glow, and bright core ---
  const ballPulseRadius = BALL_RADIUS + Math.sin(state.effects.ballPulse) * 1.5;

  // Outer glow
  ctx.save();
  ctx.shadowBlur = 20;
  ctx.shadowColor = THEME.ballGlowColor;
  ctx.fillStyle = THEME.ballColor;
  ctx.beginPath();
  ctx.arc(state.ball.x, state.ball.y, ballPulseRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Bright core
  ctx.save();
  ctx.fillStyle = THEME.ballCoreColor;
  ctx.beginPath();
  ctx.arc(state.ball.x, state.ball.y, ballPulseRadius * 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // --- 7. Scores with pop animation and glow ---
  ctx.save();
  ctx.fillStyle = THEME.scoreColor;
  ctx.shadowColor = THEME.scoreGlow;
  ctx.shadowBlur = 10;
  ctx.font = "48px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "top";

  // Player score (left half)
  const playerScoreX = CANVAS_WIDTH / 4;
  const scoreY = 40;
  ctx.save();
  if (
    state.effects.scorePopAnimation.side === "left" &&
    state.effects.scorePopAnimation.scale !== 1
  ) {
    ctx.translate(playerScoreX, scoreY + 24);
    ctx.scale(
      state.effects.scorePopAnimation.scale,
      state.effects.scorePopAnimation.scale,
    );
    ctx.translate(-playerScoreX, -(scoreY + 24));
  }
  ctx.fillText(String(state.playerScore), playerScoreX, scoreY);
  ctx.restore();

  // AI score (right half)
  const aiScoreX = (CANVAS_WIDTH * 3) / 4;
  ctx.save();
  if (
    state.effects.scorePopAnimation.side === "right" &&
    state.effects.scorePopAnimation.scale !== 1
  ) {
    ctx.translate(aiScoreX, scoreY + 24);
    ctx.scale(
      state.effects.scorePopAnimation.scale,
      state.effects.scorePopAnimation.scale,
    );
    ctx.translate(-aiScoreX, -(scoreY + 24));
  }
  ctx.fillText(String(state.aiScore), aiScoreX, scoreY);
  ctx.restore();

  ctx.restore();

  // Restore from screen shake
  ctx.restore();
}

// =============================================================================
// Screen Rendering
// =============================================================================

/**
 * Draws the background gradient with rotating hue.
 * Shared by start screen, game over screen, and main game render.
 * @param {CanvasRenderingContext2D} ctx - The canvas 2D context
 * @param {object} state - The game state
 */
function renderBackground(ctx, state) {
  const hue = state.effects.backgroundHue;
  const gradient = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  gradient.addColorStop(0, `hsl(${hue}, 30%, 8%)`);
  gradient.addColorStop(1, `hsl(${hue + 40}, 30%, 12%)`);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
}

/**
 * Renders the start screen with gradient background, title, and pulsing instruction text.
 * @param {CanvasRenderingContext2D} ctx - The canvas 2D context
 * @param {object} state - The game state
 */
function renderStartScreen(ctx, state) {
  // Draw background gradient
  renderBackground(ctx, state);

  // Title text "TABLE TENNIS" with glow effect
  ctx.save();
  ctx.font = "bold 64px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  // Glow effect
  ctx.shadowColor = THEME.playerPaddleColor;
  ctx.shadowBlur = 20;
  ctx.fillStyle = THEME.titleColor;
  ctx.fillText("TABLE TENNIS", CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 80);

  // Draw title again for stronger glow
  ctx.shadowBlur = 40;
  ctx.fillText("TABLE TENNIS", CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 80);
  ctx.restore();

  // Subtitle with neon styling
  ctx.save();
  ctx.font = "20px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = THEME.aiPaddleColor;
  ctx.shadowBlur = 10;
  ctx.fillStyle = THEME.subtitleColor;
  ctx.fillText(
    "A Neon Pong Experience",
    CANVAS_WIDTH / 2,
    CANVAS_HEIGHT / 2 - 20,
  );
  ctx.restore();

  // Pulsing instruction text using sine wave
  const pulse = Math.sin(Date.now() * 0.004) * 0.5 + 0.5; // 0 to 1
  ctx.save();
  ctx.font = "24px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.globalAlpha = 0.3 + pulse * 0.7; // fades between 0.3 and 1.0
  ctx.shadowColor = THEME.playerPaddleColor;
  ctx.shadowBlur = 8 + pulse * 12;
  ctx.fillStyle = THEME.titleColor;
  ctx.fillText(
    "Press any key to start",
    CANVAS_WIDTH / 2,
    CANVAS_HEIGHT / 2 + 60,
  );
  ctx.restore();
}

/**
 * Renders the game over screen with winner text, score display, and pulsing instruction.
 * @param {CanvasRenderingContext2D} ctx - The canvas 2D context
 * @param {object} state - The game state
 */
function renderGameOverScreen(ctx, state) {
  // Draw background gradient
  renderBackground(ctx, state);

  // Flash/overlay effect (white overlay that fades out based on time)
  const flashAlpha = Math.max(0, 0.3 - ((Date.now() % 2000) / 2000) * 0.3);
  if (flashAlpha > 0) {
    ctx.save();
    ctx.globalAlpha = flashAlpha;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.restore();
  }

  // Winner text with appropriate color
  const isPlayerWinner = state.winner === "player";
  const winnerText = isPlayerWinner ? "YOU WIN!" : "AI WINS!";
  const winnerColor = isPlayerWinner
    ? THEME.playerPaddleColor
    : THEME.aiPaddleColor;
  const winnerGlow = isPlayerWinner ? THEME.playerGlowColor : THEME.aiGlowColor;

  ctx.save();
  ctx.font = "bold 72px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = winnerColor;
  ctx.shadowBlur = 30;
  ctx.fillStyle = winnerColor;
  ctx.fillText(winnerText, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 80);

  // Draw again for stronger glow
  ctx.shadowBlur = 60;
  ctx.fillText(winnerText, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 80);
  ctx.restore();

  // Score display
  ctx.save();
  ctx.font = "36px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = THEME.scoreGlow;
  ctx.shadowBlur = 10;
  ctx.fillStyle = THEME.scoreColor;
  ctx.fillText(
    `${state.playerScore} - ${state.aiScore}`,
    CANVAS_WIDTH / 2,
    CANVAS_HEIGHT / 2,
  );
  ctx.restore();

  // Celebration particles (decorative dots around winner text)
  ctx.save();
  const time = Date.now() * 0.002;
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2 + time;
    const radius = 120 + Math.sin(time * 2 + i) * 20;
    const px = CANVAS_WIDTH / 2 + Math.cos(angle) * radius;
    const py = CANVAS_HEIGHT / 2 - 80 + Math.sin(angle) * radius * 0.5;
    ctx.beginPath();
    ctx.arc(px, py, 3 + Math.sin(time + i) * 2, 0, Math.PI * 2);
    ctx.fillStyle = THEME.particleColors[i % THEME.particleColors.length];
    ctx.globalAlpha = 0.5 + Math.sin(time + i) * 0.3;
    ctx.fill();
  }
  ctx.restore();

  // Pulsing instruction text (only show after 2 seconds)
  const gameOverElapsed = Date.now() - (state.gameOverTime || 0);
  if (gameOverElapsed >= 2000) {
    const pulse = Math.sin(Date.now() * 0.004) * 0.5 + 0.5;
    ctx.save();
    ctx.font = "22px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.globalAlpha = 0.3 + pulse * 0.7;
    ctx.shadowColor = winnerColor;
    ctx.shadowBlur = 8 + pulse * 12;
    ctx.fillStyle = THEME.titleColor;
    ctx.fillText(
      "Press any key to continue",
      CANVAS_WIDTH / 2,
      CANVAS_HEIGHT / 2 + 80,
    );
    ctx.restore();
  }
}

// =============================================================================
// Game Loop and Initialization
// =============================================================================

// requestAnimationFrame fallback for older browsers
const requestFrame =
  (typeof window !== "undefined" && window.requestAnimationFrame) ||
  function (cb) {
    setTimeout(cb, 16);
  };

/**
 * Main game loop. Called each frame via requestAnimationFrame.
 * Dispatches to the appropriate update/render logic based on game status.
 * @param {DOMHighResTimeStamp} timestamp - The current frame timestamp
 */
function gameLoop(timestamp) {
  requestFrame(gameLoop);

  if (!state) return;

  if (state.status === "playing") {
    movePlayerPaddle(state);
    moveAIPaddle(state);
    moveBall(state);
    checkCollisions(state);
    addTrailPoint(state);
    updateEffects(state);
    render(gameLoop._ctx, state);
  } else if (state.status === "start") {
    updateEffects(state);
    renderStartScreen(gameLoop._ctx, state);
  } else if (state.status === "gameover") {
    updateEffects(state);
    renderGameOverScreen(gameLoop._ctx, state);
  }
}

/**
 * Initializes the game: gets canvas context, creates state, registers handlers,
 * and starts the game loop. Shows a fallback message if canvas is not supported.
 */
function initGame() {
  var canvas = document.getElementById("gameCanvas");

  // Canvas support check with fallback message
  if (!canvas || !canvas.getContext) {
    var fallback = document.createElement("p");
    fallback.textContent =
      "Your browser does not support the canvas element. Please use a modern browser to play this game.";
    fallback.style.color = "#fff";
    fallback.style.textAlign = "center";
    fallback.style.marginTop = "40px";
    fallback.style.fontFamily = "sans-serif";
    document.body.appendChild(fallback);
    return;
  }

  var ctx = canvas.getContext("2d");

  // Create initial state and set module-level reference
  var initialState = createInitialState();
  setGameState(initialState);

  // Register game input handlers (ArrowUp/ArrowDown)
  registerInputHandlers();

  // Register transition keydown listener for start/gameover screens
  document.addEventListener("keydown", function (event) {
    if (state && (state.status === "start" || state.status === "gameover")) {
      handleGameTransition(state, event);
    }
  });

  // Store ctx on gameLoop for access inside the loop
  gameLoop._ctx = ctx;

  // Start the game loop
  requestFrame(gameLoop);
}

// Start the game when the DOM is ready (runs in browser, not in Node.js tests)
if (typeof document !== "undefined") {
  document.addEventListener("DOMContentLoaded", initGame);
}

// =============================================================================
// Module Exports (Node.js testing only — ignored in browser)
// =============================================================================

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    // Constants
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
    // Theme
    THEME,
    // Functions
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
  };
}
