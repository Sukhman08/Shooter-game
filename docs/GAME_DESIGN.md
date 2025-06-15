# Game Design Document

This document details the core game mechanics for the Top-Down 3D Endless Shooter.

## 1. Core Concept

A top-down 3D shooter where the player, positioned at the center of the camera, faces an endless onslaught of enemies on an infinitely generating map. The game features auto-firing, collectible abilities, and weapon upgrades, with difficulty escalating over time.

## 2. Player Character

*   **Perspective**: Top-down, with the player character typically in the center of the screen.
*   **Movement**:
    *   Standard 8-directional movement (WASD or arrow keys).
    *   Movement speed will be a tunable parameter.
*   **Weapon**:
    *   Starts with a basic, default weapon.
    *   Weapon characteristics (damage, fire rate, projectile speed, spread) can be upgraded.
*   **Auto-Firing**:
    *   The player's weapon fires automatically, targeting the nearest enemy or in the direction the player is aiming/facing (design choice to be finalized, nearest enemy is common for this genre).
    *   If aiming-based, mouse input will determine the firing direction.
*   **Health**:
    *   Player has a health pool.
    *   Receives damage from enemy attacks.
    *   Game over when health reaches zero.

## 3. Endless Map Generation

*   **Objective**: Create the illusion of an infinite playing area.
*   **Mechanism**:
    *   **Chosen Strategy (Long-Term)**: A **Chunk-based System** will be implemented. The map will be divided into discrete chunks or tiles.
    *   **Dynamic Loading/Unloading**: As the player moves, new chunks will be procedurally generated and loaded in the direction of movement, while chunks far from the player will be unloaded to manage performance and resources.
    *   **Procedural Content**: Content within chunks (e.g., minor obstacles, decorative elements, item spawn points, enemy spawn configurations) will be procedurally generated to ensure variety and endless replayability.
    *   **Seamless Transitions**: Efforts will be made to ensure smooth visual and logical transitions between adjacent chunks.
    *   **Phase 1 Implementation (Basic Map)**: For the initial prototyping phase (Phase 1), the game utilizes a single, large, fixed-size ground plane (e.g., 100x100 units) to serve as the playable area. This represents a very large "central chunk" and allows testing of core mechanics before implementing the full dynamic chunk system in Phase 2 (Advanced Map Generation). Boundary checks confine the player and entities to this area.
*   **Environment**:
    *   Initial theme can be simple (e.g., open ground, abstract patterns, or a single repeating texture on the ground plane).
    *   Can be expanded later with different biomes or visual styles for generated chunks.

## 4. Enemies

*   **Behavior**:
    *   **Aggression**: Enemies will always move towards the player character.
    *   **Pathfinding**: Basic pathfinding to navigate around simple obstacles (if any).
    *   **Attack**: Melee-based attacks only. Enemies will attempt to get close to the player to deal damage.
*   **Variations**:
    *   **Basic Enemy**: Standard speed, health, and damage.
    *   **Fast Enemy**: Moves quicker but may have less health or deal less damage.
    *   **Tank Enemy**: Slower, but with significantly more health and potentially higher damage.
    *   **Swarming Enemy**: Small, weak, but appears in larger numbers.
    *   *(Further variations can be added, e.g., enemies that split upon death, or have short-range area attacks upon reaching the player).*
*   **Weapons**:
    *   Enemies are restricted to hand/melee weapons (e.g., claws, fists, simple melee tools).
    *   Damage output will vary based on enemy type.
*   **Spawning**:
    *   Enemies spawn at the edges of the currently active map area or just outside the player's view.
    *   Spawn rates and compositions will be tied to the difficulty scaling system.

## 5. Abilities and Weapon Upgrades

*   **Collectibles**: Abilities and upgrades appear as collectible items scattered across the map.
    *   Items spawn randomly or at designated "points of interest" within map chunks.
    *   Player collects them by moving over them.
*   **Ability Types**:
    *   **Temporary Abilities (Power-ups)**:
        *   *Invincibility*: Player takes no damage for a short duration.
        *   *Speed Boost*: Increased player movement speed.
        *   *Damage Boost*: Player's attacks deal more damage.
        *   *Area of Effect (AoE) Attack*: A one-time or short-duration attack that damages multiple enemies (e.g., an explosion or energy wave).
        *   *Health Pack*: Instantly restores a portion of health.
    *   **Permanent Abilities (Minor Stat Increases/Utility)**:
        *   Slightly increased base movement speed.
        *   Slightly increased base health.
        *   Magnetism: Automatically collect nearby experience or minor pickups.
*   **Weapon Upgrades**:
    *   **Permanent Upgrades**: These enhance the player's primary weapon.
        *   *Increased Fire Rate*: Shoots more projectiles per second.
        *   *Increased Damage*: Each projectile deals more damage.
        *   *Additional Projectiles*: Shoots multiple projectiles at once (e.g., spread shot).
        *   *Projectile Speed*: Projectiles travel faster.
        *   *Piercing Shot*: Projectiles can hit multiple enemies.
    *   Upgrades could be incremental or tiered.
*   **Visual/Audio Feedback**: Clear visual and audio cues when an item is collected and when an ability is active or an upgrade is applied.

## 6. Difficulty Scaling

*   **Objective**: Provide an ever-increasing challenge to keep the player engaged.
*   **Mechanisms (Time-Based)**:
    *   **Increased Enemy Density**: More enemies spawn over time.
    *   **Faster Spawn Rates**: Enemies spawn more frequently.
    *   **Introduction of Tougher Enemies**: More powerful enemy variations appear as time progresses.
    *   **Increased Enemy Stats**:
        *   Enemies gain more health.
        *   Enemies deal more damage.
        *   Enemies might move slightly faster.
*   **Pacing**: The difficulty curve should be smooth enough to allow players to adapt but steep enough to remain challenging. Regular playtesting will be crucial to balance this.

## 7. Scoring

*   Players earn points for defeating enemies.
*   Different enemy types might award different point values.
*   A high score system will be implemented to encourage replayability.

This document provides a foundational game design. Specific values, balancing, and further details will be refined during the prototyping and development phases.
