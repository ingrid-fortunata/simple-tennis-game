# Implementation Plan: Table Tennis Game

## Overview

A browser-based table tennis (Pong) game built with vanilla HTML, CSS, and JavaScript. The implementation follows an incremental approach: set up the project structure and constants, implement core game logic (paddles, ball, collisions), add scoring and state management, layer on visual effects, and wire everything together with the game loop and rendering pipeline. Property-based tests use fast-check to validate game physics invariants.

## Tasks

- [x] 1. Set up project structure and game constants
  - [x] 1.1 Create HTML file with canvas element and basic CSS
    - Create `index.html` with an 800x600 canvas element centered in the viewport
    - Add inline `<style>` for dark body background and canvas centering
    - Add `<script>` tag referencing `game.js`
    - _Requirements: 1.1, 1.3, 1.5, 7.1, 7.4_

  - [x] 1.2 Create game.js with constants and initial state factory
    - Define all game constants (CANVAS_WIDTH, CANVAS_HEIGHT, PADDLE_WIDTH, PADDLE_HEIGHT, PADDLE_SPEED, BALL_RADIUS, BALL_SPEED_X, BALL_MAX_SPEED_Y, PLAYER_PADDLE_X, AI_PADDLE_X, WINNING_SCORE, AI_SPEED_FACTOR)
    - Define visual effect constants (MAX_TRAIL_LENGTH, MAX_PARTICLES, SCREEN_SHAKE_DURATION, etc.)
    - Define THEME color object
    - Implement `createInitialState()` function returning the full GameState object with default positions and effects
    - Implement `clamp(value, min, max)` utility function
    - _Requirements: 1.1, 2.5, 2.6, 3.1, 5.5, 7.1, 7.2_

  - [x] 1.3 Set up test infrastructure with fast-check
    - Create `package.json` with fast-check and a test runner (vitest) as dev dependencies
    - Create test directory structure
    - Create a test helper that imports game logic functions for testing
    - _Requirements: 7.2_

- [x] 2. Implement paddle movement and input handling
  - [x] 2.1 Implement player paddle movement function
    - Write `movePlayerPaddle(state)` that moves paddle based on key state
    - Move up by PADDLE_SPEED when ArrowUp is true, down when ArrowDown is true
    - Clamp paddle y-position to stay within canvas bounds (0 to CANVAS_HEIGHT - PADDLE_HEIGHT)
    - _Requirements: 2.1, 2.2, 2.3, 2.4_

  - [x] 2.2 Implement keyboard input handling
    - Write `handleKeyDown(event)` and `handleKeyUp(event)` functions
    - Track only ArrowUp and ArrowDown keys in the keys state object
    - Ignore input when game status is not 'playing'
    - Register event listeners on document for keydown and keyup
    - _Requirements: 2.1, 2.2, 6.5_

  - [x] 2.3 Write property tests for paddle movement (Properties 1, 2)
    - **Property 1: Paddle movement speed** — For any valid paddle position not at boundary, movement changes y by exactly 5px
    - **Property 2: Paddle boundary clamping** — For any paddle after movement updates, 0 <= paddle.y and paddle.y + height <= CANVAS_HEIGHT
    - **Validates: Requirements 2.1, 2.2, 2.3, 2.4**

- [x] 3. Implement AI paddle behavior
  - [x] 3.1 Implement AI paddle movement function
    - Write `moveAIPaddle(state)` that moves AI paddle center toward ball y-position
    - Cap AI movement speed at 0.75 \* Math.abs(state.ball.dy)
    - Clamp AI paddle y-position to stay within canvas bounds
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5_

  - [x] 3.2 Write property tests for AI paddle (Properties 3, 4)
    - **Property 3: AI paddle tracks ball** — After update, distance between AI center and ball y is <= distance before update
    - **Property 4: AI speed limit** — AI paddle y-change per frame <= 0.75 \* |ball.dy|
    - **Validates: Requirements 3.2, 3.3, 3.4, 3.5**

- [x] 4. Implement ball movement and collision detection
  - [x] 4.1 Implement ball movement and launch functions
    - Write `moveBall(state)` that applies dx/dy velocity to ball position each frame
    - Write `launchBall(ball)` that sets ball velocity at random angle between -45° and 45°, directed randomly left or right
    - Write `resetBall(state)` that centers ball and calls launchBall
    - _Requirements: 4.1, 4.2_

  - [x] 4.2 Implement collision detection function
    - Write `checkCollisions(state)` handling:
    - Wall collisions: reflect dy when ball touches top/bottom boundaries
    - Paddle collisions: AABB overlap check, reflect dx when ball overlaps player or AI paddle
    - Scoring: detect ball passing left/right boundaries, increment appropriate score, reset ball
    - _Requirements: 4.3, 4.4, 4.5, 4.6, 4.7, 4.8_

  - [x] 4.3 Write property tests for ball physics (Properties 5, 6, 7, 8)
    - **Property 5: Ball launch angle constraint** — |atan2(dy, |dx|)| <= 45° for any launch
    - **Property 6: Ball speed invariant** — |dx| == BALL_SPEED_X and |dy| <= BALL_MAX_SPEED_Y during play
    - **Property 7: Wall collision reflection** — dy sign flips on wall contact
    - **Property 8: Paddle collision reflection** — dx sign flips on paddle overlap
    - **Validates: Requirements 4.1, 4.2, 4.3, 4.4, 4.5, 4.6**

- [x] 5. Checkpoint - Core game logic verification
  - Ensure all tests pass, ask the user if questions arise.

- [x] 6. Implement scoring and game state management
  - [x] 6.1 Implement score tracking and game state transitions
    - Update `checkCollisions` to increment playerScore or aiScore when ball passes boundaries
    - Implement game-over check: when either score reaches 5, set status to 'gameover' and winner field
    - Implement start screen → playing transition on key press (reset scores, center paddles, launch ball)
    - Implement game over → start screen transition on key press (reset all state)
    - _Requirements: 5.1, 5.2, 5.4, 5.5, 6.1, 6.2, 6.3, 6.4_

  - [x] 6.2 Write property tests for scoring and state (Properties 9, 10, 11)
    - **Property 9: Scoring correctness** — When ball passes boundary, opposing score increments by exactly 1
    - **Property 10: Game over transition** — When score reaches 5, status becomes 'gameover' with correct winner
    - **Property 11: Input ignored when not playing** — Paddle positions unchanged when status is 'start' or 'gameover'
    - **Validates: Requirements 4.7, 4.8, 6.3, 6.5**

- [x] 7. Implement visual effects system
  - [x] 7.1 Implement particle system and ball trail
    - Write `spawnParticles(x, y, color, count)` that creates particles with position, velocity, life, color, size
    - Write `addTrailPoint(state)` that pushes ball position to trail array, manages MAX_TRAIL_LENGTH cap
    - Write particle update logic: move particles, decay life, remove dead particles, cap at MAX_PARTICLES
    - _Requirements: 1.3_

  - [x] 7.2 Implement screen shake, score pop, paddle glow, and ball pulse
    - Write `triggerScreenShake(state)` that sets shake intensity and duration
    - Write `triggerScorePop(state, side)` that initiates score scale animation
    - Implement paddle glow decay logic (intensity decays by PADDLE_GLOW_DECAY per frame)
    - Implement ball pulse using sine wave (BALL_RADIUS + sin(ballPulse) \* 1.5)
    - Implement animated center line dash offset and background hue rotation
    - Write `updateEffects(state)` that updates all visual effect states each frame
    - _Requirements: 1.2, 1.3_

- [x] 8. Implement rendering pipeline
  - [x] 8.1 Implement main render function with all visual layers
    - Write `render(ctx, state)` following the rendering order:
    - Draw background gradient with rotating hue
    - Draw animated dashed center line with gradient coloring
    - Draw ball trail (fading circles)
    - Draw active particles
    - Draw paddles with neon glow (shadowBlur/shadowColor based on glow intensity)
    - Draw ball with pulse effect, glow, and bright core
    - Draw scores with pop animation and glow (48px+ font, positioned in upper portion of each half)
    - Apply screen shake offset via canvas translate
    - _Requirements: 1.2, 1.3, 1.4, 5.1, 5.2, 5.3_

  - [x] 8.2 Implement start screen and game over screen rendering
    - Render start screen: gradient background, pulsing instruction text ("Press any key to start")
    - Render game over screen: winner text with celebration effects, instruction to press key
    - Implement state transition animations (fade-in, flash effect, fade transition)
    - _Requirements: 6.1, 6.3_

- [x] 9. Wire up game loop and integrate all components
  - [x] 9.1 Implement main game loop and initialization
    - Write `gameLoop(timestamp)` using requestAnimationFrame
    - In playing state: call movePlayerPaddle, moveAIPaddle, moveBall, checkCollisions, updateEffects, render
    - In start/gameover state: render appropriate screen, listen for key press transitions
    - Write `initGame()` that gets canvas context, creates initial state, registers input handlers, starts loop
    - Call initGame on DOMContentLoaded
    - Add requestAnimationFrame fallback (setTimeout 16ms) for older browsers
    - Add canvas support check with fallback message
    - _Requirements: 1.4, 6.1, 6.2, 6.4, 6.5, 7.1, 7.2, 7.3, 7.4_

  - [x] 9.2 Write unit tests for game integration
    - Test initial state correctness from createInitialState()
    - Test state transitions (start → playing → gameover → start)
    - Test canvas dimensions are 800x600
    - Test that input is ignored in non-playing states
    - _Requirements: 1.1, 5.5, 6.1, 6.2, 6.3, 6.4, 6.5_

- [x] 10. Final checkpoint - Full game verification
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation
- Property tests validate universal correctness properties from the design document using fast-check
- Unit tests validate specific examples and edge cases
- The game uses vanilla JavaScript only — fast-check is a dev dependency for testing, not bundled with the game
- Visual effects are cosmetic and do not affect game physics or scoring logic

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2"] },
    { "id": 1, "tasks": ["1.3"] },
    { "id": 2, "tasks": ["2.1", "2.2", "3.1", "4.1"] },
    { "id": 3, "tasks": ["2.3", "3.2", "4.2"] },
    { "id": 4, "tasks": ["4.3", "6.1"] },
    { "id": 5, "tasks": ["6.2", "7.1", "7.2"] },
    { "id": 6, "tasks": ["8.1", "8.2"] },
    { "id": 7, "tasks": ["9.1"] },
    { "id": 8, "tasks": ["9.2"] }
  ]
}
```
