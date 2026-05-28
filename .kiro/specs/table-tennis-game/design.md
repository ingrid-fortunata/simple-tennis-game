# Design Document

## Overview

This design describes a browser-based table tennis (Pong) game rendered on an HTML5 Canvas element. The game uses a single-file or minimal-file architecture with vanilla JavaScript, CSS, and HTML — no frameworks, build tools, or external dependencies. The core game loop uses `requestAnimationFrame` to drive updates at ~60fps, managing paddle movement, ball physics, collision detection, AI behavior, score tracking, and visual effects.

The game features a **colorful modern theme** with gradient backgrounds, neon-glowing paddles and ball, particle trail effects, screen shake on scoring, and smooth animated transitions between game states. The visual layer is decoupled from the game logic — all enhancements are purely cosmetic and do not affect physics, collision detection, or scoring.

The architecture follows a straightforward game loop pattern: capture input → update state → update visual effects → render frame. All game state is held in plain JavaScript objects, and rendering is performed via the Canvas 2D API with additional use of `shadowBlur`, gradients, and alpha compositing for visual effects.

## Architecture

```mermaid
graph TD
    A[HTML Page Load] --> B[Initialize Canvas & Game State]
    B --> C[Start Screen]
    C -->|Key Press| D[Playing State]
    D --> E[Game Loop]
    E --> F[Process Input]
    F --> G[Update Game State]
    G --> H[Move Ball]
    G --> I[Move Player Paddle]
    G --> J[Move AI Paddle]
    H --> K[Detect Collisions]
    K --> L{Ball out of bounds?}
    L -->|Yes| M[Update Score]
    M --> M2[Trigger Score Animation & Screen Shake]
    M2 --> N{Score == 5?}
    N -->|Yes| O[Game Over Screen]
    N -->|No| P[Reset Ball - New Rally]
    P --> E
    L -->|No| Q[Update Visual Effects]
    Q --> Q2[Update Particles & Trails]
    Q2 --> Q3[Update Glow & Pulse]
    Q3 --> R[Render Frame]
    R --> R2[Draw Background Gradient]
    R2 --> R3[Draw Animated Center Line]
    R3 --> R4[Draw Ball Trail & Particles]
    R4 --> R5[Draw Glowing Paddles & Ball]
    R5 --> R6[Draw Score with Pop Animation]
    R6 --> E
    O -->|Key Press| C
```

The game operates as a finite state machine with three states:

- **Start Screen**: Displays animated instructions with pulsing text, gradient background
- **Playing**: Active game loop processing input, physics, visual effects, and rendering
- **Game Over**: Displays winner with celebration effects, waits for key press to return to start

### File Structure

```
index.html    — Canvas element, minimal CSS (dark body background), script tag
game.js       — All game logic (state, loop, rendering, input, visual effects)
```

Alternatively, everything can live in a single `index.html` file with inline `<style>` and `<script>` blocks to satisfy the "open from file system" requirement.

## Components and Interfaces

### GameState

Central object holding all mutable game data. Passed to update and render functions.

```typescript
interface GameState {
  status: "start" | "playing" | "gameover";
  winner: "player" | "ai" | null;
  playerScore: number;
  aiScore: number;
  ball: Ball;
  playerPaddle: Paddle;
  aiPaddle: Paddle;
  keys: KeyState;
  effects: VisualEffects;
}
```

### Ball

```typescript
interface Ball {
  x: number; // center x
  y: number; // center y
  radius: number; // 8px
  dx: number; // horizontal velocity (pixels/frame)
  dy: number; // vertical velocity (pixels/frame)
}
```

### Paddle

```typescript
interface Paddle {
  x: number; // left edge x
  y: number; // top edge y
  width: number; // 10px
  height: number; // 80px
  speed: number; // pixels per frame
}
```

### KeyState

```typescript
interface KeyState {
  ArrowUp: boolean;
  ArrowDown: boolean;
}
```

### VisualEffects

```typescript
interface VisualEffects {
  particles: Particle[];
  ballTrail: TrailPoint[];
  screenShake: { intensity: number; duration: number; elapsed: number };
  scorePopAnimation: {
    side: "left" | "right" | null;
    scale: number;
    elapsed: number;
  };
  paddleGlow: { player: number; ai: number }; // glow intensity 0-1
  ballPulse: number; // pulse phase (0 to 2π)
  centerLineDash: number; // animated dash offset
  backgroundHue: number; // slowly rotating hue for gradient
}

interface Particle {
  x: number;
  y: number;
  dx: number;
  dy: number;
  life: number; // 0-1, decreases each frame
  color: string;
  size: number;
}

interface TrailPoint {
  x: number;
  y: number;
  alpha: number; // fades over time
}
```

### Core Functions

| Function                       | Responsibility                                                  |
| ------------------------------ | --------------------------------------------------------------- |
| `initGame()`                   | Creates initial GameState with default positions and effects    |
| `gameLoop(timestamp)`          | Called by requestAnimationFrame; delegates to update and render |
| `update(state)`                | Moves paddles, moves ball, checks collisions, updates score     |
| `updateEffects(state)`         | Updates particles, trails, shake, glow, pulse animations        |
| `render(ctx, state)`           | Draws background, effects, paddles, ball, center line, scores   |
| `handleKeyDown(event)`         | Sets key state to true                                          |
| `handleKeyUp(event)`           | Sets key state to false                                         |
| `moveBall(state)`              | Applies velocity to ball position                               |
| `movePlayerPaddle(state)`      | Moves paddle based on key state, clamps to bounds               |
| `moveAIPaddle(state)`          | Moves AI paddle toward ball, limited by max speed               |
| `checkCollisions(state)`       | Wall bounce, paddle bounce, scoring                             |
| `resetBall(state)`             | Centers ball, assigns random launch angle                       |
| `clamp(value, min, max)`       | Utility to constrain a value within bounds                      |
| `spawnParticles(x, y, color)`  | Creates burst of particles at a position                        |
| `addTrailPoint(state)`         | Adds current ball position to trail array                       |
| `triggerScreenShake(state)`    | Initiates screen shake effect on score                          |
| `triggerScorePop(state, side)` | Initiates score pop-up animation                                |

### Input Handling

- `keydown` and `keyup` event listeners on `document`
- Only `ArrowUp` and `ArrowDown` are tracked
- Input is ignored when `state.status !== 'playing'`

### AI Logic

Each frame, the AI paddle moves its center toward the ball's y-position. The AI speed is capped at `0.75 * Math.abs(state.ball.dy)`, ensuring the AI cannot perfectly track fast vertical ball movement.

### Collision Detection

Axis-Aligned Bounding Box (AABB) overlap check between the ball's bounding box and each paddle's bounding box:

- Ball bounding box: `(x - radius, y - radius)` to `(x + radius, y + radius)`
- Paddle bounding box: `(x, y)` to `(x + width, y + height)`

Wall collisions are simple boundary checks on ball y-position against 0 and canvas height.

**Visual feedback on collision**: When the ball hits a paddle, the paddle glow intensity spikes to 1.0 and particles are spawned at the collision point. When the ball hits a wall, a smaller particle burst is emitted.

## Data Models

All data is held in memory as plain JavaScript objects. There is no persistence layer — the game resets fully on page reload.

### Constants

```javascript
const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 600;
const PADDLE_WIDTH = 10;
const PADDLE_HEIGHT = 80;
const PADDLE_SPEED = 5; // player paddle speed (px/frame)
const BALL_RADIUS = 8;
const BALL_SPEED_X = 4; // horizontal speed (px/frame)
const BALL_MAX_SPEED_Y = 4; // max vertical speed (px/frame)
const PLAYER_PADDLE_X = 20; // left edge offset
const AI_PADDLE_X = CANVAS_WIDTH - 20 - PADDLE_WIDTH; // right edge offset
const WINNING_SCORE = 5;
const AI_SPEED_FACTOR = 0.75; // fraction of ball dy

// Visual Effect Constants
const MAX_TRAIL_LENGTH = 12; // number of trail points
const MAX_PARTICLES = 50; // particle pool size
const SCREEN_SHAKE_DURATION = 15; // frames
const SCREEN_SHAKE_INTENSITY = 6; // max pixel offset
const SCORE_POP_DURATION = 30; // frames
const PADDLE_GLOW_DECAY = 0.05; // per frame
const BALL_PULSE_SPEED = 0.1; // radians per frame
const CENTER_LINE_SPEED = 1; // dash offset pixels per frame
const BACKGROUND_HUE_SPEED = 0.1; // degrees per frame
```

### Color Theme

```javascript
const THEME = {
  // Background: deep dark gradient with subtle hue rotation
  bgGradientStart: "hsl(240, 30%, 8%)", // deep navy
  bgGradientEnd: "hsl(280, 30%, 12%)", // deep purple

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
```

### Initial State

```javascript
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
      speed: 0, // dynamically computed each frame
    },
    keys: {
      ArrowUp: false,
      ArrowDown: false,
    },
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
```

### Ball Launch Logic

```javascript
function launchBall(ball) {
  const angle = (Math.random() * 90 - 45) * (Math.PI / 180); // -45° to +45°
  const direction = Math.random() < 0.5 ? -1 : 1; // left or right
  ball.dx = direction * BALL_SPEED_X * Math.cos(angle);
  ball.dy = BALL_MAX_SPEED_Y * Math.sin(angle);
}
```

### Visual Effects Logic

#### Ball Trail

Each frame during play, the ball's current position is pushed to the `ballTrail` array. Older entries have their alpha reduced. When alpha reaches 0 or the array exceeds `MAX_TRAIL_LENGTH`, entries are removed. The trail is rendered as a series of circles with decreasing size and opacity, creating a comet-like effect.

#### Particle System

Particles are spawned on:

- **Paddle hit**: 8-12 particles burst from the collision point in the ball's reflected direction, colored with the paddle's theme color
- **Wall bounce**: 4-6 smaller particles along the wall edge
- **Score event**: 15-20 particles explode from the scoring side

Each particle has position, velocity, life (0→1 decreasing), color, and size. Particles are updated each frame (position += velocity, life -= decay) and removed when life <= 0.

#### Paddle Glow

When the ball collides with a paddle, that paddle's glow intensity is set to 1.0. Each frame, glow decays by `PADDLE_GLOW_DECAY`. The glow is rendered using `ctx.shadowBlur` and `ctx.shadowColor` proportional to the intensity.

#### Ball Pulse

The ball has a continuous subtle size pulse using a sine wave: `renderRadius = BALL_RADIUS + sin(ballPulse) * 1.5`. The `ballPulse` phase increments by `BALL_PULSE_SPEED` each frame.

#### Screen Shake

On score, `screenShake.intensity` is set and `elapsed` resets to 0. Each frame during shake, a random offset `(±intensity * (1 - elapsed/duration))` is applied to the canvas translation before rendering. The shake decays linearly over `SCREEN_SHAKE_DURATION` frames.

#### Score Pop Animation

When a point is scored, the corresponding score number scales up to 1.5x then eases back to 1.0x over `SCORE_POP_DURATION` frames using an ease-out curve.

#### Animated Center Line

The center line uses a dashed pattern with an offset that increments by `CENTER_LINE_SPEED` each frame, creating a flowing/scrolling effect. The line is rendered with low opacity and a subtle gradient from the player color to the AI color.

#### Background Gradient

The background is a radial gradient from `bgGradientStart` to `bgGradientEnd`. The hue rotates very slowly (`BACKGROUND_HUE_SPEED` degrees/frame) to create a subtle living background that shifts between deep navy and deep purple tones.

### Rendering Order

1. **Background gradient** (full canvas fill)
2. **Animated center line** (dashed, low opacity, gradient colored)
3. **Ball trail** (fading circles behind ball)
4. **Particles** (all active particles)
5. **Paddles** (with neon glow based on glow intensity)
6. **Ball** (with pulse, glow, and bright core)
7. **Scores** (with pop animation and subtle glow)
8. **Screen shake offset** (applied as canvas translate before all drawing)

### State Transition Animations

- **Start → Playing**: Brief fade-in of game elements over 10 frames
- **Score event**: Screen shake + score pop + particle burst
- **Playing → Game Over**: Flash effect (white overlay fading out) + winner text fade-in
- **Game Over → Start**: Smooth fade transition

## Correctness Properties

_A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees._

### Property 1: Paddle movement speed

_For any_ valid paddle y-position not at a boundary, and any single directional key held (Up or Down), calling the paddle movement function should change the paddle's y-position by exactly 5 pixels in the corresponding direction.

**Validates: Requirements 2.1, 2.2**

### Property 2: Paddle boundary clamping

_For any_ paddle (player or AI) after any sequence of movement updates, the paddle's y-position shall satisfy `0 <= paddle.y` and `paddle.y + paddle.height <= CANVAS_HEIGHT`.

**Validates: Requirements 2.3, 2.4, 3.4, 3.5**

### Property 3: AI paddle tracks ball

_For any_ ball y-position and AI paddle y-position where the AI paddle center differs from the ball y, after one frame update the absolute distance between the AI paddle center and the ball y should be less than or equal to the distance before the update.

**Validates: Requirements 3.2**

### Property 4: AI speed limit

_For any_ ball vertical speed `dy` and any AI paddle position, the absolute change in the AI paddle's y-position per frame shall be less than or equal to `0.75 * |ball.dy|`.

**Validates: Requirements 3.3**

### Property 5: Ball launch angle constraint

_For any_ ball launch (new rally), the resulting velocity vector's angle relative to the horizontal axis shall be within the range [-45, 45] degrees, i.e., `|atan2(dy, |dx|)| <= 45°`.

**Validates: Requirements 4.1**

### Property 6: Ball speed invariant

_For any_ ball state during active play (after launch), the horizontal speed `|ball.dx|` shall equal `BALL_SPEED_X` (4 pixels/frame) and the vertical speed `|ball.dy|` shall be less than or equal to `BALL_MAX_SPEED_Y` (4 pixels/frame).

**Validates: Requirements 4.2**

### Property 7: Wall collision reflection

_For any_ ball that contacts a horizontal wall (top: `ball.y - radius <= 0`, bottom: `ball.y + radius >= CANVAS_HEIGHT`), after collision handling the ball's vertical velocity `dy` shall have the opposite sign compared to before the collision.

**Validates: Requirements 4.3, 4.4**

### Property 8: Paddle collision reflection

_For any_ ball whose bounding box overlaps with any paddle's bounding box, after collision handling the ball's horizontal velocity `dx` shall have the opposite sign compared to before the collision (ball moves away from the paddle).

**Validates: Requirements 4.5, 4.6**

### Property 9: Scoring correctness

_For any_ game state where the ball passes a vertical boundary (left: `ball.x + radius < 0`, right: `ball.x - radius > CANVAS_WIDTH`), the opposing player's score shall increment by exactly 1 and no other score shall change.

**Validates: Requirements 4.7, 4.8**

### Property 10: Game over transition

_For any_ game state where either `playerScore` or `aiScore` reaches the value 5 after a point is scored, the game status shall transition to `'gameover'` and the `winner` field shall correctly identify the player with score 5.

**Validates: Requirements 6.3**

### Property 11: Input ignored when not playing

_For any_ game state where `status` is `'start'` or `'gameover'`, and for any combination of key inputs, the paddle positions shall remain unchanged after an update cycle.

**Validates: Requirements 6.5**

## Error Handling

Since this is a self-contained browser game with no network calls, persistence, or user-generated data, error handling is minimal:

| Scenario                          | Handling                                                                    |
| --------------------------------- | --------------------------------------------------------------------------- |
| Canvas not supported              | Display a fallback message and check for canvas support before initializing |
| requestAnimationFrame unavailable | Fallback to `setTimeout(gameLoop, 16)` for older browsers                   |
| Key events on non-game keys       | Ignored — only ArrowUp and ArrowDown are tracked                            |
| NaN in ball position              | Guard with initial state reset if position becomes NaN (defensive)          |
| Window resize                     | Canvas remains fixed at 800x600; no responsive resizing needed              |
| Particle pool overflow            | Cap particles at MAX_PARTICLES; oldest particles removed first              |
| Trail array overflow              | Cap trail at MAX_TRAIL_LENGTH; oldest points removed via shift              |

No exceptions are expected during normal gameplay. The game loop is designed to be resilient — if any frame produces unexpected state, the next frame will overwrite it with valid computed values. Visual effects degrade gracefully (particles simply disappear, glow fades to zero).

## Testing Strategy

### Unit Tests (Example-Based)

Unit tests verify specific scenarios and initial conditions:

- **Initial state correctness**: Verify `createInitialState()` returns correct positions, dimensions, scores, and default effects state
- **Start screen rendering**: Verify render draws instruction text with gradient background when `status === 'start'`
- **Game over rendering**: Verify render draws winner text with celebration effects when `status === 'gameover'`
- **State transitions**: Verify key press on start screen transitions to playing; key press on game over returns to start
- **Score display positioning**: Verify player score renders in left half, AI score in right half
- **Canvas dimensions**: Verify canvas is 800x600
- **Particle spawning**: Verify `spawnParticles()` creates particles with valid position, velocity, and life values
- **Trail management**: Verify trail does not exceed `MAX_TRAIL_LENGTH` entries
- **Screen shake decay**: Verify shake intensity reaches 0 after `SCREEN_SHAKE_DURATION` frames
- **Score pop animation**: Verify scale returns to 1.0 after `SCORE_POP_DURATION` frames
- **Color theme contrast**: Verify neon colors against dark background meet minimum visibility (not WCAG ratio since this is a game, but ensure readability)

### Property-Based Tests

Property-based tests verify universal invariants using the [fast-check](https://github.com/dubzzz/fast-check) library (development dependency only — not bundled with the game):

- **Minimum 100 iterations** per property test
- Each test tagged with: `Feature: table-tennis-game, Property {N}: {description}`
- Generators produce random paddle positions, ball positions/velocities, and game states
- Tests exercise pure logic functions (`movePlayerPaddle`, `moveAIPaddle`, `moveBall`, `checkCollisions`, `launchBall`)
- Visual effects are excluded from property tests (they are cosmetic and do not affect game correctness)

Properties to test:

1. Paddle movement speed (Property 1)
2. Paddle boundary clamping (Property 2)
3. AI tracks ball (Property 3)
4. AI speed limit (Property 4)
5. Ball launch angle (Property 5)
6. Ball speed invariant (Property 6)
7. Wall collision reflection (Property 7)
8. Paddle collision reflection (Property 8)
9. Scoring correctness (Property 9)
10. Game over transition (Property 10)
11. Input ignored when not playing (Property 11)

### Integration / Manual Tests

- Cross-browser testing in Chrome, Firefox, Safari, Edge (current and previous major versions)
- Verify game opens from local file system (no server required)
- Verify no external network requests are made
- Visual verification of neon glow effects, gradient background, and particle animations
- Verify animations run smoothly at 60fps without frame drops (performance check)
- Verify color theme provides sufficient contrast for gameplay visibility
- Verify screen shake does not cause disorientation (subtle, short duration)
