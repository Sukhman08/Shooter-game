# Technical Design Document

This document outlines the technical architecture and implementation details for the Top-Down 3D Endless Shooter, primarily using Three.js.

## 1. Core Technology Stack

*   **Rendering Engine**: Three.js (JavaScript 3D library)
*   **Language**: JavaScript (ES6+)
*   **Development Environment**: Node.js, npm/yarn for package management, a modern web browser with WebGL support.
*   **Code Editor**: VS Code or similar.
*   **Version Control**: Git and GitHub/GitLab.

## 2. Three.js Setup and Scene Management

*   **Scene Initialization**:
    *   Create a `THREE.Scene` object.
    *   Set up a `THREE.PerspectiveCamera` or `THREE.OrthographicCamera`. For a top-down view, an orthographic camera might be more suitable, but perspective can also work if tilted. The camera will follow the player.
    *   Renderer: `THREE.WebGLRenderer` with appropriate settings (antialias, shadow map type).
*   **Lighting**:
    *   `THREE.AmbientLight` for overall scene illumination.
    *   `THREE.DirectionalLight` for simulating sunlight and casting shadows (if performance allows). Consider optimizing shadows (e.g., baking, or only dynamic shadows for key elements).
*   **Game Loop**:
    *   Use `requestAnimationFrame` for the main game loop.
    *   Update game logic (player movement, enemy AI, physics, spawning).
    *   Render the scene.
*   **Object Management**:
    *   Player, enemies, projectiles, and collectibles will be represented as `THREE.Mesh` objects or `THREE.Group` objects (for complex entities).
    *   **Object Pooling**: Implement object pooling for frequently created/destroyed objects like projectiles and enemies to improve performance by reusing objects instead of constantly allocating/deallocating memory.

## 3. 3D Models and Animations

*   **Model Format**: glTF (.glb or .gltf) is recommended for its efficiency and features.
*   **Player Character**:
    *   A 3D model representing the player.
    *   Animations: Idle, Run, Attack (if applicable, though auto-fire might simplify this), Death.
*   **Enemy Characters**:
    *   Various 3D models for different enemy types.
    *   Animations: Run/Move, Attack (melee), Death.
*   **Weapons & Projectiles**:
    *   Models for player weapons (if visually distinct beyond projectiles).
    *   Models for projectiles.
*   **Collectibles/Power-ups**:
    *   Distinct 3D models for different abilities and upgrades.
*   **Environment**:
    *   Modular pieces for map chunks if using a tile-based approach.
    *   Props and decorative elements.
*   **Animation System**:
    *   Use Three.js's built-in animation system (`THREE.AnimationMixer`, `THREE.AnimationClip`, `THREE.AnimationAction`).

## 4. Physics and Collision Detection

*   **Collision Detection Strategy**:
    *   **Bounding Volumes**: Use simple bounding volumes (e.g., `THREE.Box3` for AABB - Axis-Aligned Bounding Boxes, or `THREE.Sphere`) for initial collision checks due to performance benefits.
    *   Player vs. Enemy
    *   Player Projectiles vs. Enemy
    *   Player vs. Collectibles
    *   (Optional) Player/Enemy vs. Environment Obstacles.
*   **Physics Engine (Optional but Recommended for Complexity)**:
    *   For more advanced physics (e.g., complex environment interactions, knockback effects), consider a lightweight 3D physics library like:
        *   **Cannon.js / Cannon-es**: Popular JavaScript physics engine.
        *   **Ammo.js** (Bullet via WebAssembly): More powerful but potentially heavier.
    *   If not using a full physics engine, custom logic will be needed for movement, response to collisions (e.g., stopping movement, applying damage).
*   **Movement Implementation**:
    *   Update object positions directly based on velocity and delta time.
    *   Collision responses will adjust positions or trigger game events (e.g., damage).

## 5. User Interface (UI) Design

*   **Technology**: HTML/CSS overlayed on the Three.js canvas is generally the most flexible and easiest way to create UI for web games.
    *   Use DOM elements for HUD (Health, Score, Ability Status), Menus (Main, Pause, Game Over).
*   **Communication**: Implement a clear way for the Three.js game logic to update the HTML UI (e.g., custom events, or a simple state management approach).
*   **Responsiveness**: Ensure the UI adapts to different screen sizes, though focus will be on desktop initially.

## 6. Sound Design

*   **Audio Engine**: Use the Web Audio API for sound playback and management.
    *   `AudioContext`, `AudioBufferSourceNode`, `GainNode`, etc.
*   **Sound Categories**:
    *   **Background Music (BGM)**: Looping tracks.
    *   **Sound Effects (SFX)**: Player shooting, enemy attacks, impacts, item pickups, UI feedback, explosions.
*   **Spatial Audio (Optional)**: For 3D sound effects, if desired, though likely overkill for a top-down shooter. Positional audio can still enhance immersion.
*   **Asset Management**: Load sound files (MP3, OGG, WAV) efficiently.

## 7. Endless Map Generation - Technical Details

*   **Chunk Management**:
    *   Maintain a grid or list of active map chunks.
    *   Player position triggers loading/unloading of chunks.
    *   Each chunk can be a `THREE.Group` containing its ground, obstacles, and potential spawn points.
*   **Procedural Generation Logic**:
    *   Algorithms for placing environmental details, obstacles, and item spawn points within chunks. This could use simple random placement, Perlin noise for more organic distributions, or other procedural techniques.
*   **Seaming**: Ensure visual and logical continuity between adjacent chunks. This might involve careful design of chunk edges or blending techniques.

## 8. State Management

*   **Game State**: Manage critical game data such as player health, score, current wave/difficulty level, active power-ups, game status (playing, paused, game over).
*   A simple JavaScript object or a more structured state management pattern (like a simplified Redux or a custom event emitter system) can be used.

## 9. Performance Considerations

*   **Draw Calls**: Minimize draw calls by merging geometries where possible (e.g., static parts of the environment).
*   **Texture Optimization**: Use appropriate texture sizes and compression.
*   **Level of Detail (LOD)**: For distant objects or complex environments (less critical for this specific game concept but good to be aware of).
*   **Code Optimization**: Profile JavaScript execution to identify bottlenecks.
*   **Garbage Collection**: Be mindful of object creation/destruction; object pooling helps here.

This technical design provides a roadmap for the engineering efforts. Specific library choices and implementation details may evolve during development.
