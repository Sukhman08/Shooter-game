import * as THREE from 'three';

// Scene & core objects
let scene, camera, renderer, player, groundPlane, directionalLight;
let lastFrameTime = performance.now();
let rafId = null;

// Simulation constants
const PLAYER_MOVEMENT_SPEED = 7.5;
const GRAVITY = 20;
const PLAYER_SIZE = 2;
const PLAYER_RADIUS = PLAYER_SIZE / 2;
const cameraOffset = new THREE.Vector3(0, 14, 10);
const lightOffset = new THREE.Vector3(14, 26, 10);

// Player Health & Damage Feedback
const MAX_PLAYER_HEALTH = 100;
let playerHealth = MAX_PLAYER_HEALTH;
let playerHitFlashTimer = 0;
const PLAYER_HIT_FLASH_DURATION = 0.16;

// Projectile Constants and Pooling
const PROJECTILE_SPEED = 24;
const PROJECTILE_RADIUS = 0.22;
const PROJECTILE_COLOR = 0xffdf3b;
const PLAYER_PROJECTILE_DAMAGE = 10;
const MAX_PROJECTILES = 30;
const PLAYER_FIRE_RATE = 0.25; // Seconds between shots

let projectiles = [];
let projectilePool = [];
let projectileGeometry, projectileMaterial;
let playerLastShotTime = 0;

// Enemy Constants & State
let enemies = [];
const ENEMY_SIZE = 2;
const ENEMY_RADIUS = ENEMY_SIZE / 2;
const ENEMY_SPEED = 2.8;
const ENEMY_BASE_HP = 20;
const ENEMY_HP_SCALE_INTERVAL = 2;
const ENEMY_HP_SCALE_STEP = 10;
const ENEMY_MELEE_RANGE = 2.6;
const ENEMY_MELEE_DAMAGE = 10;
const ENEMY_ATTACK_COOLDOWN = 1.2;
const ENEMY_HIT_FLASH_DURATION = 0.12;
const MIN_ENEMY_SEPARATION_DISTANCE = 2.2;
const ENEMY_SEPARATION_FORCE_STRENGTH = 0.7;
const ENEMY_COLOR = 0xe14d4d;
let enemyGeometry;

// Scoring & Wave System
const SCORE_PER_ENEMY = 100;
const SCORE_WAVE_BONUS = 10;
const INITIAL_ENEMIES_PER_WAVE = 3;
const TIME_BETWEEN_WAVES = 3.0;
const SPAWN_RADIUS_MIN = 18;
const SPAWN_RADIUS_MAX = 28;
const MIN_SPAWN_DISTANCE_FROM_PLAYER = 12;

let score = 0;
let enemiesDefeated = 0;
let enemiesPerWave = INITIAL_ENEMIES_PER_WAVE;
let currentWaveNumber = 0;
let timeSinceLastWaveEnd = 0;
let waveInProgress = false;

// Game State Flags
let isPaused = false;
let isGameOver = false;

// Playable Area Configuration
const PLAY_AREA_HALF_X = 50;
const PLAY_AREA_HALF_Z = 50;
const CONTROLS_HINT_FADE_MS = 7000;

// Cached UI Elements
const ui = {
    healthText: document.getElementById('health-text'),
    healthBar: document.getElementById('health-bar'),
    healthBarFill: document.getElementById('health-bar-fill'),
    waveDisplay: document.getElementById('wave-display'),
    waveSub: document.getElementById('wave-sub'),
    scoreDisplay: document.getElementById('score-display'),
    pauseButton: document.getElementById('pause-button'),
    controlsHint: document.getElementById('controls-hint'),
    damageFlash: document.getElementById('damage-flash'),
    pauseOverlay: document.getElementById('pause-overlay'),
    resumeButton: document.getElementById('resume-button'),
    pauseRestartButton: document.getElementById('pause-restart-button'),
    gameOverOverlay: document.getElementById('gameover-overlay'),
    finalScore: document.getElementById('final-score'),
    finalWave: document.getElementById('final-wave'),
    finalDefeated: document.getElementById('final-defeated'),
    restartButton: document.getElementById('restart-button')
};

const lastHudState = {
    health: -1,
    wave: -1,
    waveSub: '',
    score: -1
};

let controlsHintTimer = null;

// Input Handler (keyboard and analog joystick kept strictly separate)
class InputHandler {
    constructor() {
        this.keys = Object.create(null);
        this.joystick = {
            active: false,
            x: 0,
            z: 0
        };

        window.addEventListener('keydown', (e) => this.onKeyDown(e));
        window.addEventListener('keyup', (e) => this.onKeyUp(e));
        window.addEventListener('blur', () => this.clear());
    }

    onKeyDown(event) {
        const key = (event.key || '').toLowerCase();

        if (key === 'arrowup' || key === 'arrowdown' || key === 'arrowleft' || key === 'arrowright') {
            if (typeof event.preventDefault === 'function') {
                event.preventDefault();
            }
        }

        if (!event.repeat) {
            if (key === 'p' || key === 'escape') {
                if (!isGameOver) {
                    togglePause();
                }
                return;
            }
            if (isGameOver && (key === 'r' || key === 'enter')) {
                resetGame();
                return;
            }
        }

        this.keys[key] = true;
    }

    onKeyUp(event) {
        const key = (event.key || '').toLowerCase();
        this.keys[key] = false;
    }

    isKeyPressed(key) {
        return Boolean(this.keys[key.toLowerCase()]);
    }

    updateJoystick(isActive, data) {
        if (!isActive || !data) {
            this.joystick.active = false;
            this.joystick.x = 0;
            this.joystick.z = 0;
            return;
        }

        if (data.angle && typeof data.angle.radian === 'number' && Number.isFinite(data.angle.radian)) {
            const rawForce = typeof data.force === 'number' && Number.isFinite(data.force) ? data.force : 1;
            const force = Math.max(0, Math.min(rawForce, 1));
            this.joystick.x = Math.cos(data.angle.radian) * force;
            this.joystick.z = -Math.sin(data.angle.radian) * force;
            this.joystick.active = force > 0.01;
            return;
        }

        if (data.direction) {
            let dirX = 0;
            let dirZ = 0;
            if (data.direction.x === 'left') dirX = -1;
            else if (data.direction.x === 'right') dirX = 1;
            if (data.direction.y === 'up') dirZ = -1;
            else if (data.direction.y === 'down') dirZ = 1;

            const len = Math.hypot(dirX, dirZ);
            if (len > 0) {
                this.joystick.x = dirX / len;
                this.joystick.z = dirZ / len;
                this.joystick.active = true;
                return;
            }
        }

        this.joystick.active = false;
        this.joystick.x = 0;
        this.joystick.z = 0;
    }

    getMoveVector() {
        let kbX = 0;
        let kbZ = 0;
        if (this.isKeyPressed('w') || this.isKeyPressed('arrowup')) kbZ -= 1;
        if (this.isKeyPressed('s') || this.isKeyPressed('arrowdown')) kbZ += 1;
        if (this.isKeyPressed('a') || this.isKeyPressed('arrowleft')) kbX -= 1;
        if (this.isKeyPressed('d') || this.isKeyPressed('arrowright')) kbX += 1;

        const kbLen = Math.hypot(kbX, kbZ);
        if (kbLen > 0) {
            kbX /= kbLen;
            kbZ /= kbLen;
        }

        let moveX = kbX + (this.joystick.active ? this.joystick.x : 0);
        let moveZ = kbZ + (this.joystick.active ? this.joystick.z : 0);

        const totalLen = Math.hypot(moveX, moveZ);
        if (totalLen > 1) {
            moveX /= totalLen;
            moveZ /= totalLen;
        }

        return { x: moveX, z: moveZ };
    }

    clear() {
        this.keys = Object.create(null);
        this.joystick.active = false;
        this.joystick.x = 0;
        this.joystick.z = 0;
    }
}

const inputHandler = new InputHandler();

// Procedural Arena Floor Texture (no external PNG fetch)
function createArenaTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext && canvas.getContext('2d');

    if (ctx) {
        // Base slate tile
        ctx.fillStyle = '#262e39';
        ctx.fillRect(0, 0, 256, 256);

        // Subtle inner panel for depth
        ctx.fillStyle = '#2b3440';
        ctx.fillRect(6, 6, 244, 244);

        // Faint sub-grid
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(128, 0);
        ctx.lineTo(128, 256);
        ctx.moveTo(0, 128);
        ctx.lineTo(256, 128);
        ctx.stroke();

        // Main tile border
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.24)';
        ctx.lineWidth = 4;
        ctx.strokeRect(2, 2, 252, 252);

        // Corner ticks
        ctx.fillStyle = 'rgba(226, 232, 240, 0.16)';
        const tick = 10;
        ctx.fillRect(0, 0, tick, tick);
        ctx.fillRect(256 - tick, 0, tick, tick);
        ctx.fillRect(0, 256 - tick, tick, tick);
        ctx.fillRect(256 - tick, 256 - tick, tick, tick);
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(25, 25);
    if ('SRGBColorSpace' in THREE) {
        texture.colorSpace = THREE.SRGBColorSpace;
    }
    if (renderer && renderer.capabilities && typeof renderer.capabilities.getMaxAnisotropy === 'function') {
        texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    }
    return texture;
}

function addArenaBoundaries() {
    const wallHeight = 1.2;
    const wallThickness = 1.0;
    const arenaWidth = PLAY_AREA_HALF_X * 2;
    const arenaDepth = PLAY_AREA_HALF_Z * 2;
    const wallMat = new THREE.MeshStandardMaterial({
        color: 0x475569,
        roughness: 0.7,
        metalness: 0.2
    });

    const northSouthGeo = new THREE.BoxGeometry(arenaWidth + wallThickness * 2, wallHeight, wallThickness);
    const eastWestGeo = new THREE.BoxGeometry(wallThickness, wallHeight, arenaDepth);

    const northWall = new THREE.Mesh(northSouthGeo, wallMat);
    northWall.position.set(0, wallHeight / 2, -PLAY_AREA_HALF_Z - wallThickness / 2);
    northWall.receiveShadow = true;
    scene.add(northWall);

    const southWall = new THREE.Mesh(northSouthGeo, wallMat);
    southWall.position.set(0, wallHeight / 2, PLAY_AREA_HALF_Z + wallThickness / 2);
    southWall.receiveShadow = true;
    scene.add(southWall);

    const westWall = new THREE.Mesh(eastWestGeo, wallMat);
    westWall.position.set(-PLAY_AREA_HALF_X - wallThickness / 2, wallHeight / 2, 0);
    westWall.receiveShadow = true;
    scene.add(westWall);

    const eastWall = new THREE.Mesh(eastWestGeo, wallMat);
    eastWall.position.set(PLAY_AREA_HALF_X + wallThickness / 2, wallHeight / 2, 0);
    eastWall.receiveShadow = true;
    scene.add(eastWall);
}

// UI Helpers
function updateHud() {
    const roundedHealth = Math.max(0, Math.round(playerHealth));
    if (lastHudState.health !== roundedHealth) {
        lastHudState.health = roundedHealth;
        const pct = Math.max(0, Math.min(100, (roundedHealth / MAX_PLAYER_HEALTH) * 100));
        if (ui.healthText) ui.healthText.textContent = `${roundedHealth} / ${MAX_PLAYER_HEALTH}`;
        if (ui.healthBar) ui.healthBar.setAttribute('aria-valuenow', String(roundedHealth));
        if (ui.healthBarFill) {
            ui.healthBarFill.style.width = `${pct}%`;
            if (pct > 55) ui.healthBarFill.style.backgroundColor = '#22c55e';
            else if (pct > 25) ui.healthBarFill.style.backgroundColor = '#f59e0b';
            else ui.healthBarFill.style.backgroundColor = '#ef4444';
        }
    }

    if (lastHudState.wave !== currentWaveNumber) {
        lastHudState.wave = currentWaveNumber;
        if (ui.waveDisplay) ui.waveDisplay.textContent = `Wave ${Math.max(1, currentWaveNumber)}`;
    }

    const waveSubText = waveInProgress
        ? `${enemies.length} remaining`
        : `Next wave in ${Math.max(1, Math.ceil(TIME_BETWEEN_WAVES - timeSinceLastWaveEnd))}s`;

    if (lastHudState.waveSub !== waveSubText) {
        lastHudState.waveSub = waveSubText;
        if (ui.waveSub) ui.waveSub.textContent = waveSubText;
    }

    if (lastHudState.score !== score) {
        lastHudState.score = score;
        if (ui.scoreDisplay) ui.scoreDisplay.textContent = String(score);
    }
}

function setDamageFlash(active) {
    if (ui.damageFlash && ui.damageFlash.classList) {
        ui.damageFlash.classList.toggle('is-active', active);
    }
}

function updateOverlays() {
    if (ui.pauseOverlay) {
        ui.pauseOverlay.hidden = !(isPaused && !isGameOver);
    }
    if (ui.gameOverOverlay) {
        ui.gameOverOverlay.hidden = !isGameOver;
    }
    if (isGameOver) {
        if (ui.finalScore) ui.finalScore.textContent = String(score);
        if (ui.finalWave) ui.finalWave.textContent = String(Math.max(1, currentWaveNumber));
        if (ui.finalDefeated) ui.finalDefeated.textContent = String(enemiesDefeated);
    }
}

function scheduleControlsHintFade() {
    if (!ui.controlsHint || !ui.controlsHint.classList) return;
    ui.controlsHint.classList.remove('is-faded');
    if (controlsHintTimer !== null) {
        clearTimeout(controlsHintTimer);
    }
    controlsHintTimer = setTimeout(() => {
        if (ui.controlsHint && ui.controlsHint.classList) {
            ui.controlsHint.classList.add('is-faded');
        }
        controlsHintTimer = null;
    }, CONTROLS_HINT_FADE_MS);
}

// Game State Actions
function togglePause(forceState) {
    if (isGameOver) return;
    isPaused = typeof forceState === 'boolean' ? forceState : !isPaused;
    if (isPaused) {
        inputHandler.clear();
    } else {
        lastFrameTime = performance.now();
    }
    updateOverlays();
}

function triggerGameOver() {
    if (isGameOver) return;
    isGameOver = true;
    isPaused = false;
    playerHealth = 0;
    inputHandler.clear();
    setDamageFlash(true);
    updateHud();
    updateOverlays();
}

function resetGame() {
    // Clean up active enemies (dispose per-enemy materials, keep shared geometry)
    for (let i = enemies.length - 1; i >= 0; i--) {
        removeEnemy(i, false);
    }

    // Return all active projectiles to pool
    for (let i = projectiles.length - 1; i >= 0; i--) {
        returnProjectile(projectiles[i]);
    }

    // Reset player state
    playerHealth = MAX_PLAYER_HEALTH;
    playerHitFlashTimer = 0;
    playerLastShotTime = 0;
    if (player) {
        player.position.set(0, PLAYER_RADIUS, 0);
        player.rotation.y = 0;
        player.velocityY = 0;
    }

    // Reset progression & flags
    score = 0;
    enemiesDefeated = 0;
    enemiesPerWave = INITIAL_ENEMIES_PER_WAVE;
    currentWaveNumber = 0;
    timeSinceLastWaveEnd = 0;
    waveInProgress = false;
    isPaused = false;
    isGameOver = false;

    inputHandler.clear();
    setDamageFlash(false);

    // Force fresh HUD sync
    lastHudState.health = -1;
    lastHudState.wave = -1;
    lastHudState.waveSub = '';
    lastHudState.score = -1;

    startNewWave();
    updateHud();
    updateOverlays();
    scheduleControlsHintFade();
    lastFrameTime = performance.now();
}

// Projectile Pooling
function getProjectile() {
    let projectile;
    if (projectilePool.length > 0) {
        projectile = projectilePool.pop();
        projectile.visible = true;
    } else {
        if (!projectileGeometry || !projectileMaterial) {
            return null;
        }
        projectile = new THREE.Mesh(projectileGeometry, projectileMaterial);
    }
    return projectile;
}

function returnProjectile(projectile) {
    if (!projectile) return;
    projectile.visible = false;
    projectile.velocity = null;
    if (projectile.parent && scene) {
        scene.remove(projectile);
    }

    const index = projectiles.indexOf(projectile);
    if (index > -1) {
        projectiles.splice(index, 1);
    }

    // Keep shared projectile geometry and material alive; only pool up to MAX_PROJECTILES
    if (projectilePool.length < MAX_PROJECTILES && !projectilePool.includes(projectile)) {
        projectilePool.push(projectile);
    }
}

function findNearestEnemy() {
    if (!player || enemies.length === 0) return null;

    let nearestEnemy = null;
    let minDistanceSq = Infinity;

    for (const enemy of enemies) {
        if (!enemy || !enemy.position) continue;
        const dx = enemy.position.x - player.position.x;
        const dz = enemy.position.z - player.position.z;
        const distanceSq = dx * dx + dz * dz;
        if (distanceSq < minDistanceSq) {
            minDistanceSq = distanceSq;
            nearestEnemy = enemy;
        }
    }

    return nearestEnemy;
}

// Auto-aim projectile firing (only fires when an enemy exists)
function fireProjectile() {
    if (!player || enemies.length === 0) return;

    const nearestEnemy = findNearestEnemy();
    if (!nearestEnemy) return;

    const targetDirection = new THREE.Vector3(
        nearestEnemy.position.x - player.position.x,
        0,
        nearestEnemy.position.z - player.position.z
    );

    const lenSq = targetDirection.lengthSq();
    if (lenSq > 0.0001) {
        targetDirection.divideScalar(Math.sqrt(lenSq));
    } else {
        targetDirection.set(0, 0, -1);
    }

    const projectile = getProjectile();
    if (!projectile) return;

    player.rotation.y = Math.atan2(targetDirection.x, targetDirection.z);

    projectile.position.set(
        player.position.x + targetDirection.x * (PLAYER_RADIUS * 0.9),
        PLAYER_SIZE * 0.55,
        player.position.z + targetDirection.z * (PLAYER_RADIUS * 0.9)
    );
    projectile.velocity = targetDirection.multiplyScalar(PROJECTILE_SPEED);

    scene.add(projectile);
    projectiles.push(projectile);
}

// Enemy helpers
function getEnemyMaxHp(waveNumber) {
    const safeWave = Math.max(1, waveNumber);
    return ENEMY_BASE_HP + Math.floor((safeWave - 1) / ENEMY_HP_SCALE_INTERVAL) * ENEMY_HP_SCALE_STEP;
}

function findSafeSpawnPosition(playerPosition) {
    const minX = -PLAY_AREA_HALF_X + ENEMY_RADIUS;
    const maxX = PLAY_AREA_HALF_X - ENEMY_RADIUS;
    const minZ = -PLAY_AREA_HALF_Z + ENEMY_RADIUS;
    const maxZ = PLAY_AREA_HALF_Z - ENEMY_RADIUS;
    const minDistSq = MIN_SPAWN_DISTANCE_FROM_PLAYER * MIN_SPAWN_DISTANCE_FROM_PLAYER;

    let bestX = minX;
    let bestZ = minZ;
    let bestDistSq = -1;

    for (let attempt = 0; attempt < 24; attempt++) {
        const angle = Math.random() * Math.PI * 2;
        const radius = SPAWN_RADIUS_MIN + Math.random() * (SPAWN_RADIUS_MAX - SPAWN_RADIUS_MIN);
        const candidateX = Math.max(minX, Math.min(maxX, playerPosition.x + radius * Math.cos(angle)));
        const candidateZ = Math.max(minZ, Math.min(maxZ, playerPosition.z + radius * Math.sin(angle)));
        const dx = candidateX - playerPosition.x;
        const dz = candidateZ - playerPosition.z;
        const distSq = dx * dx + dz * dz;

        if (distSq >= minDistSq) {
            return { x: candidateX, z: candidateZ };
        }
        if (distSq > bestDistSq) {
            bestDistSq = distSq;
            bestX = candidateX;
            bestZ = candidateZ;
        }
    }

    return { x: bestX, z: bestZ };
}

function spawnEnemy() {
    if (!player || !enemyGeometry) return;

    const material = new THREE.MeshStandardMaterial({
        color: ENEMY_COLOR,
        roughness: 0.45,
        metalness: 0.1
    });

    const enemy = new THREE.Mesh(enemyGeometry, material);
    enemy.castShadow = true;
    enemy.receiveShadow = true;

    const pos = findSafeSpawnPosition(player.position);
    enemy.position.set(pos.x, ENEMY_RADIUS, pos.z);

    const maxHp = getEnemyMaxHp(currentWaveNumber);
    enemy.maxHp = maxHp;
    enemy.hp = maxHp;
    enemy.hitFlashTimer = 0;
    enemy.boundingBox = new THREE.Box3().setFromObject(enemy);
    enemy.lastAttackTime = ENEMY_ATTACK_COOLDOWN;

    scene.add(enemy);
    enemies.push(enemy);
}

function removeEnemy(index, awardScore) {
    const enemy = enemies[index];
    if (!enemy) return;

    if (enemy.parent && scene) {
        scene.remove(enemy);
    }
    if (enemy.material && typeof enemy.material.dispose === 'function') {
        enemy.material.dispose();
    }

    enemies.splice(index, 1);

    if (awardScore) {
        enemiesDefeated++;
        score += SCORE_PER_ENEMY + Math.max(0, currentWaveNumber - 1) * SCORE_WAVE_BONUS;
    }
}

function startNewWave() {
    currentWaveNumber++;
    waveInProgress = true;

    for (let i = 0; i < enemiesPerWave; i++) {
        spawnEnemy();
    }
}

// Initialize Virtual Joystick (guarded if script fails to load)
function initJoystick() {
    const joystickContainer = document.getElementById('joystick-container');
    if (!joystickContainer) return;

    const isTouchDevice = ('ontouchstart' in window) ||
        (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0);
    if (isTouchDevice && joystickContainer.classList) {
        joystickContainer.classList.add('touch-active');
    }

    if (!window.nipplejs || typeof window.nipplejs.create !== 'function') {
        joystickContainer.style.display = 'none';
        return;
    }

    const joystickManager = window.nipplejs.create({
        zone: joystickContainer,
        mode: 'static',
        position: { left: '50%', top: '50%' },
        color: '#f8fafc',
        size: 112,
        threshold: 0.1,
        fadeTime: 200
    });

    joystickManager.on('start move dir plain', (_evt, data) => {
        inputHandler.updateJoystick(true, data);
    });
    joystickManager.on('end', () => {
        inputHandler.updateJoystick(false, null);
    });
}

// Bind UI buttons & visibility handlers
function initUIControls() {
    if (ui.pauseButton) {
        ui.pauseButton.addEventListener('click', () => {
            togglePause();
            if (typeof ui.pauseButton.blur === 'function') ui.pauseButton.blur();
        });
    }
    if (ui.resumeButton) {
        ui.resumeButton.addEventListener('click', () => {
            togglePause(false);
            if (typeof ui.resumeButton.blur === 'function') ui.resumeButton.blur();
        });
    }
    if (ui.pauseRestartButton) {
        ui.pauseRestartButton.addEventListener('click', () => {
            resetGame();
            if (typeof ui.pauseRestartButton.blur === 'function') ui.pauseRestartButton.blur();
        });
    }
    if (ui.restartButton) {
        ui.restartButton.addEventListener('click', () => {
            resetGame();
            if (typeof ui.restartButton.blur === 'function') ui.restartButton.blur();
        });
    }

    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            inputHandler.clear();
        } else {
            lastFrameTime = performance.now();
        }
    });
}

// Initialize Three.js Scene
function init() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x181c22);

    projectileGeometry = new THREE.SphereGeometry(PROJECTILE_RADIUS, 10, 10);
    projectileMaterial = new THREE.MeshBasicMaterial({ color: PROJECTILE_COLOR });
    enemyGeometry = new THREE.BoxGeometry(ENEMY_SIZE, ENEMY_SIZE, ENEMY_SIZE);

    // Pre-warm projectile pool
    for (let i = 0; i < Math.floor(MAX_PROJECTILES / 2); i++) {
        const p = new THREE.Mesh(projectileGeometry, projectileMaterial);
        p.visible = false;
        projectilePool.push(p);
    }

    const aspectRatio = window.innerWidth / Math.max(1, window.innerHeight);
    camera = new THREE.PerspectiveCamera(65, aspectRatio, 0.1, 500);
    camera.position.copy(cameraOffset);
    camera.lookAt(0, 0, 0);
    scene.add(camera);

    const canvas = document.getElementById('game-canvas');
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    window.addEventListener('resize', () => {
        camera.aspect = window.innerWidth / Math.max(1, window.innerHeight);
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    });

    const ambientLight = new THREE.AmbientLight(0xdbeafe, 0.65);
    scene.add(ambientLight);

    directionalLight = new THREE.DirectionalLight(0xffffff, 0.95);
    directionalLight.position.copy(lightOffset);
    directionalLight.castShadow = true;
    if (directionalLight.shadow) {
        if (directionalLight.shadow.mapSize) {
            directionalLight.shadow.mapSize.set(1024, 1024);
        }
        if (directionalLight.shadow.camera) {
            directionalLight.shadow.camera.left = -32;
            directionalLight.shadow.camera.right = 32;
            directionalLight.shadow.camera.top = 32;
            directionalLight.shadow.camera.bottom = -32;
            directionalLight.shadow.camera.near = 1;
            directionalLight.shadow.camera.far = 80;
        }
    }
    scene.add(directionalLight);
    if (directionalLight.target) {
        scene.add(directionalLight.target);
    }

    // Player mesh with simple directional visor so aim direction is readable
    const playerGeo = new THREE.BoxGeometry(PLAYER_SIZE, PLAYER_SIZE, PLAYER_SIZE);
    const playerMat = new THREE.MeshStandardMaterial({
        color: 0x22c55e,
        roughness: 0.4,
        metalness: 0.1
    });
    player = new THREE.Mesh(playerGeo, playerMat);
    player.position.set(0, PLAYER_RADIUS, 0);
    player.castShadow = true;
    player.receiveShadow = true;
    player.velocityY = 0;

    const visorGeo = new THREE.BoxGeometry(0.9, 0.35, 0.55);
    const visorMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.25 });
    const visor = new THREE.Mesh(visorGeo, visorMat);
    visor.position.set(0, 0.25, PLAYER_RADIUS + 0.05);
    visor.castShadow = true;
    player.add(visor);

    scene.add(player);

    // Arena floor with procedural CanvasTexture
    const planeGeo = new THREE.PlaneGeometry(PLAY_AREA_HALF_X * 2, PLAY_AREA_HALF_Z * 2);
    const planeMat = new THREE.MeshStandardMaterial({
        map: createArenaTexture(),
        roughness: 0.9,
        metalness: 0.05
    });
    groundPlane = new THREE.Mesh(planeGeo, planeMat);
    groundPlane.name = 'groundPlane';
    groundPlane.rotation.x = -Math.PI / 2;
    groundPlane.position.y = 0;
    groundPlane.receiveShadow = true;
    scene.add(groundPlane);

    addArenaBoundaries();
    initJoystick();
    initUIControls();

    startNewWave();
    updateHud();
    updateOverlays();
    scheduleControlsHintFade();
}

// Simulation step (frozen while paused or game over)
function updateSimulation(deltaTime) {
    // Player vertical settle & movement
    if (player && groundPlane) {
        player.velocityY -= GRAVITY * deltaTime;
        player.position.y += player.velocityY * deltaTime;
        if (player.position.y - PLAYER_RADIUS < groundPlane.position.y) {
            player.position.y = groundPlane.position.y + PLAYER_RADIUS;
            player.velocityY = 0;
        }

        const move = inputHandler.getMoveVector();
        if (move.x !== 0 || move.z !== 0) {
            player.position.x += move.x * PLAYER_MOVEMENT_SPEED * deltaTime;
            player.position.z += move.z * PLAYER_MOVEMENT_SPEED * deltaTime;

            if (enemies.length === 0) {
                player.rotation.y = Math.atan2(move.x, move.z);
            }
        }

        // Clamp player to arena including half-size radius
        player.position.x = Math.max(-PLAY_AREA_HALF_X + PLAYER_RADIUS, Math.min(PLAY_AREA_HALF_X - PLAYER_RADIUS, player.position.x));
        player.position.z = Math.max(-PLAY_AREA_HALF_Z + PLAYER_RADIUS, Math.min(PLAY_AREA_HALF_Z - PLAYER_RADIUS, player.position.z));

        // Update player hit flash vignette
        if (playerHitFlashTimer > 0) {
            playerHitFlashTimer -= deltaTime;
            if (playerHitFlashTimer <= 0) {
                playerHitFlashTimer = 0;
                setDamageFlash(false);
            }
        }

        // Auto-fire only when an enemy exists
        playerLastShotTime += deltaTime;
        if (enemies.length > 0 && playerLastShotTime >= PLAYER_FIRE_RATE) {
            fireProjectile();
            playerLastShotTime = 0;
        }
    }

    // Enemy AI, separation, hit feedback, and melee attacks
    if (player) {
        for (let i = enemies.length - 1; i >= 0; i--) {
            const currentEnemy = enemies[i];
            if (!currentEnemy) continue;

            // Update hit flash feedback
            if (currentEnemy.hitFlashTimer > 0) {
                currentEnemy.hitFlashTimer = Math.max(0, currentEnemy.hitFlashTimer - deltaTime);
                const t = currentEnemy.hitFlashTimer / ENEMY_HIT_FLASH_DURATION;
                const scale = 1 + t * 0.18;
                currentEnemy.scale.set(scale, scale, scale);
                if (currentEnemy.material && currentEnemy.material.emissive) {
                    currentEnemy.material.emissive.setHex(t > 0 ? 0xffffff : 0x000000);
                    currentEnemy.material.emissiveIntensity = t * 0.85;
                }
            }

            const toPlayerX = player.position.x - currentEnemy.position.x;
            const toPlayerZ = player.position.z - currentEnemy.position.z;
            const distanceToPlayer = Math.hypot(toPlayerX, toPlayerZ);

            let sepX = 0;
            let sepZ = 0;
            let neighborsCount = 0;

            for (let j = 0; j < enemies.length; j++) {
                if (i === j) continue;
                const otherEnemy = enemies[j];
                if (!otherEnemy) continue;

                const dx = currentEnemy.position.x - otherEnemy.position.x;
                const dz = currentEnemy.position.z - otherEnemy.position.z;
                const distSq = dx * dx + dz * dz;
                if (distSq < MIN_ENEMY_SEPARATION_DISTANCE * MIN_ENEMY_SEPARATION_DISTANCE) {
                    if (distSq > 0.0001) {
                        const dist = Math.sqrt(distSq);
                        sepX += dx / dist;
                        sepZ += dz / dist;
                    } else {
                        // Guard exact overlap with deterministic nudge
                        sepX += (i > j ? 1 : -1);
                    }
                    neighborsCount++;
                }
            }

            if (neighborsCount > 0) {
                sepX /= neighborsCount;
                sepZ /= neighborsCount;
            }

            let dirX = 0;
            let dirZ = 0;
            if (distanceToPlayer > 0.001) {
                dirX = toPlayerX / distanceToPlayer;
                dirZ = toPlayerZ / distanceToPlayer;
            }

            if (neighborsCount > 0) {
                dirX += sepX * ENEMY_SEPARATION_FORCE_STRENGTH;
                dirZ += sepZ * ENEMY_SEPARATION_FORCE_STRENGTH;
            }

            const combinedLen = Math.hypot(dirX, dirZ);
            if (combinedLen > 0.001 && (distanceToPlayer > ENEMY_MELEE_RANGE * 0.8 || neighborsCount > 0)) {
                const moveDistance = ENEMY_SPEED * deltaTime;
                currentEnemy.position.x += (dirX / combinedLen) * moveDistance;
                currentEnemy.position.z += (dirZ / combinedLen) * moveDistance;
            }

            // Clamp enemy inside arena bounds
            currentEnemy.position.x = Math.max(-PLAY_AREA_HALF_X + ENEMY_RADIUS, Math.min(PLAY_AREA_HALF_X - ENEMY_RADIUS, currentEnemy.position.x));
            currentEnemy.position.z = Math.max(-PLAY_AREA_HALF_Z + ENEMY_RADIUS, Math.min(PLAY_AREA_HALF_Z - ENEMY_RADIUS, currentEnemy.position.z));
            currentEnemy.position.y = ENEMY_RADIUS;

            if (currentEnemy.boundingBox) {
                currentEnemy.boundingBox.setFromObject(currentEnemy);
            } else {
                currentEnemy.boundingBox = new THREE.Box3().setFromObject(currentEnemy);
            }

            // Melee attack check
            currentEnemy.lastAttackTime += deltaTime;
            if (distanceToPlayer <= ENEMY_MELEE_RANGE && currentEnemy.lastAttackTime >= ENEMY_ATTACK_COOLDOWN) {
                playerHealth -= ENEMY_MELEE_DAMAGE;
                currentEnemy.lastAttackTime = 0;
                playerHitFlashTimer = PLAYER_HIT_FLASH_DURATION;
                setDamageFlash(true);

                if (playerHealth <= 0) {
                    triggerGameOver();
                    return;
                }
            }
        }
    }

    // Projectile movement, collision & cleanup
    for (let i = projectiles.length - 1; i >= 0; i--) {
        const projectile = projectiles[i];
        if (!projectile || !projectile.velocity) {
            returnProjectile(projectile);
            continue;
        }

        projectile.position.x += projectile.velocity.x * deltaTime;
        projectile.position.y += projectile.velocity.y * deltaTime;
        projectile.position.z += projectile.velocity.z * deltaTime;

        const projectileBox = new THREE.Box3().setFromCenterAndSize(
            projectile.position,
            new THREE.Vector3(PROJECTILE_RADIUS * 2, PROJECTILE_RADIUS * 2, PROJECTILE_RADIUS * 2)
        );

        let hit = false;
        for (let j = enemies.length - 1; j >= 0; j--) {
            const enemy = enemies[j];
            if (enemy && enemy.boundingBox && projectileBox.intersectsBox(enemy.boundingBox)) {
                enemy.hp -= PLAYER_PROJECTILE_DAMAGE;
                enemy.hitFlashTimer = ENEMY_HIT_FLASH_DURATION;
                if (enemy.material && enemy.material.emissive) {
                    enemy.material.emissive.setHex(0xffffff);
                    enemy.material.emissiveIntensity = 0.85;
                }
                enemy.scale.set(1.18, 1.18, 1.18);

                if (enemy.hp <= 0) {
                    removeEnemy(j, true);
                }

                returnProjectile(projectile);
                hit = true;
                break;
            }
        }

        if (hit) continue;

        if (
            projectile.position.x < -PLAY_AREA_HALF_X ||
            projectile.position.x > PLAY_AREA_HALF_X ||
            projectile.position.z < -PLAY_AREA_HALF_Z ||
            projectile.position.z > PLAY_AREA_HALF_Z
        ) {
            returnProjectile(projectile);
        }
    }

    // Wave progression
    if (waveInProgress && enemies.length === 0) {
        waveInProgress = false;
        timeSinceLastWaveEnd = 0;
        enemiesPerWave = INITIAL_ENEMIES_PER_WAVE + Math.floor(currentWaveNumber / 2);
    }

    if (!waveInProgress) {
        timeSinceLastWaveEnd += deltaTime;
        if (timeSinceLastWaveEnd >= TIME_BETWEEN_WAVES) {
            startNewWave();
        }
    }

    updateHud();
}

// Main Render Loop
function animate() {
    rafId = requestAnimationFrame(animate);

    const currentTime = performance.now();
    const rawDt = (currentTime - lastFrameTime) / 1000;
    const deltaTime = Math.min(Math.max(rawDt, 0), 0.05);
    lastFrameTime = currentTime;

    if (!isPaused && !isGameOver) {
        updateSimulation(deltaTime);
    }

    // Camera and shadow light follow player smoothly
    if (player && camera) {
        camera.position.copy(player.position).add(cameraOffset);
        camera.lookAt(player.position);
    }
    if (player && directionalLight) {
        directionalLight.position.copy(player.position).add(lightOffset);
        if (directionalLight.target) {
            directionalLight.target.position.copy(player.position);
        }
    }

    if (renderer && scene && camera) {
        renderer.render(scene, camera);
    }
}

init();
animate();
