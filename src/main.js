import * as THREE from 'three';
// Removed NippleJS import statement

// Global variable declarations
let scene, camera, renderer, player, groundPlane;
let lastFrameTime = performance.now();
const PLAYER_MOVEMENT_SPEED = 5; // Units per second
const GRAVITY = 20;
const PLAYER_HEIGHT = 2; // Height of the player cube
const cameraOffset = new THREE.Vector3(0, 12, 8); // Offset from player

// Player Health
const MAX_PLAYER_HEALTH = 100;
let playerHealth = MAX_PLAYER_HEALTH;

// Projectile Constants and Arrays
const PROJECTILE_SPEED = 20;
const PROJECTILE_RADIUS = 0.2;
const PROJECTILE_COLOR = 0xffff00; // Yellow
const MAX_PROJECTILES = 20;

let projectiles = [];
let projectilePool = [];
let projectileGeometry, projectileMaterial;

// Player Firing Rate Variables
const PLAYER_FIRE_RATE = 0.25; // Seconds between shots (4 shots per second)
let playerLastShotTime = 0;    // Time since player last fired

// Enemy Variables
let enemies = []; // Array to hold active enemies
const ENEMY_SPEED = 2;
const ENEMY_MELEE_RANGE = 2.5;
const ENEMY_MELEE_DAMAGE = 10;
const ENEMY_ATTACK_COOLDOWN = 1.5; // Seconds between attacks


// Input Handler Class
class InputHandler {
    constructor() {
        this.keys = {};
        this.joystick = {
            active: false,
            angleDegree: 0,
            distance: 0,
            dirX: null,
            dirY: null
        };
        window.addEventListener('keydown', (e) => this.onKeyDown(e));
        window.addEventListener('keyup', (e) => this.onKeyUp(e));
    }

    onKeyDown(event) { this.keys[event.key.toLowerCase()] = true; }
    onKeyUp(event) { this.keys[event.key.toLowerCase()] = false; }
    isKeyPressed(key) { return this.keys[key.toLowerCase()] || false; }
    simulateKeyDown(key) { this.keys[key.toLowerCase()] = true; }
    simulateKeyUp(key) { this.keys[key.toLowerCase()] = false; }

    updateJoystick(isActive, angleDeg, distance, directionObj) {
        this.joystick.active = isActive;
        if (isActive && directionObj) {
            this.joystick.angleDegree = angleDeg;
            this.joystick.distance = distance;
            this.joystick.dirX = directionObj.x;
            this.joystick.dirY = directionObj.y;
        } else {
            this.joystick.active = false;
            this.joystick.dirX = null;
            this.joystick.dirY = null;
            this.simulateKeyUp('w');
            this.simulateKeyUp('s');
            this.simulateKeyUp('a');
            this.simulateKeyUp('d');
        }
    }

    processJoystickInput() {
        this.simulateKeyUp('w');
        this.simulateKeyUp('s');
        this.simulateKeyUp('a');
        this.simulateKeyUp('d');

        if (!this.joystick.active) {
            return;
        }

        if (this.joystick.dirY === 'up') {
            this.simulateKeyDown('w');
        } else if (this.joystick.dirY === 'down') {
            this.simulateKeyDown('s');
        }

        if (this.joystick.dirX === 'left') {
            this.simulateKeyDown('a');
        } else if (this.joystick.dirX === 'right') {
            this.simulateKeyDown('d');
        }
    }
}
const inputHandler = new InputHandler();

// Projectile Pooling Functions
function getProjectile() {
    let projectile;
    if (projectilePool.length > 0) {
        projectile = projectilePool.pop();
        projectile.visible = true;
    } else {
        if (!projectileGeometry || !projectileMaterial) {
            console.error("Projectile geometry or material not initialized!");
            return null;
        }
        projectile = new THREE.Mesh(projectileGeometry, projectileMaterial);
    }
    return projectile;
}

function returnProjectile(projectile) {
    if (!projectile) return;
    projectile.visible = false;
    if (projectile.parent) {
        scene.remove(projectile);
    }

    const index = projectiles.indexOf(projectile);
    if (index > -1) {
        projectiles.splice(index, 1);
    }

    if (projectilePool.length < MAX_PROJECTILES) {
        projectilePool.push(projectile);
    } else {
        if (projectile.geometry) projectile.geometry.dispose();
    }
}

// Projectile Firing Logic
function fireProjectile() {
    if (!player) return;

    const projectile = getProjectile();
    if (!projectile) return;

    projectile.position.copy(player.position);
    projectile.velocity = new THREE.Vector3(0, 0, -PROJECTILE_SPEED);

    scene.add(projectile);
    projectiles.push(projectile);
}


// Initialize NippleJS Joystick
const joystickContainer = document.getElementById('joystick-container');
if (joystickContainer) {
    const joystickManager = window.nipplejs.create({
        zone: joystickContainer,
        mode: 'static',
        position: { left: '50%', top: '50%' },
        color: 'white',
        size: 120,
        threshold: 0.1,
        fadeTime: 250
    });

    joystickManager.on('start move dir plain', (evt, data) => {
        inputHandler.updateJoystick(true, data.angle?.degree, data.distance, data.direction);
    });
    joystickManager.on('end', (evt, data) => {
        inputHandler.updateJoystick(false, 0, 0, null);
    });

} else {
    console.warn('Joystick container not found.');
}

// Initialize Scene Components
function init() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x333333);

    projectileGeometry = new THREE.SphereGeometry(PROJECTILE_RADIUS, 8, 8);
    projectileMaterial = new THREE.MeshBasicMaterial({ color: PROJECTILE_COLOR });

    for (let i = 0; i < MAX_PROJECTILES / 2; i++) {
        let p = new THREE.Mesh(projectileGeometry, projectileMaterial);
        p.visible = false;
        projectilePool.push(p);
    }

    const FOV = 75;
    const aspectRatio = window.innerWidth / window.innerHeight;
    const nearPlane = 0.1;
    const farPlane = 1000;
    camera = new THREE.PerspectiveCamera(FOV, aspectRatio, nearPlane, farPlane);
    camera.position.set(cameraOffset.x, cameraOffset.y, cameraOffset.z);
    camera.lookAt(0, 0, 0);
    scene.add(camera);

    const canvas = document.getElementById('game-canvas');
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(window.devicePixelRatio);

    window.addEventListener('resize', () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    });

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);
    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(10, 20, 5);
    directionalLight.castShadow = true;
    scene.add(directionalLight);

    const playerGeo = new THREE.BoxGeometry(PLAYER_HEIGHT, PLAYER_HEIGHT, PLAYER_HEIGHT);
    const playerMat = new THREE.MeshStandardMaterial({ color: 0x00ff00 });
    player = new THREE.Mesh(playerGeo, playerMat);
    player.position.set(0, PLAYER_HEIGHT / 2, 0);
    scene.add(player);
    player.velocityY = 0;

    const enemySize = 2;
    const enemyGeometry = new THREE.BoxGeometry(enemySize, enemySize, enemySize);
    const enemyMaterial = new THREE.MeshStandardMaterial({ color: 0xff0000 });

    const firstEnemy = new THREE.Mesh(enemyGeometry, enemyMaterial);
    firstEnemy.position.set(0, enemySize / 2, -15);
    scene.add(firstEnemy);
    firstEnemy.boundingBox = new THREE.Box3().setFromObject(firstEnemy);
    firstEnemy.lastAttackTime = ENEMY_ATTACK_COOLDOWN;
    enemies.push(firstEnemy);


    const planeGeo = new THREE.PlaneGeometry(100, 100);
    const planeMat = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide });
    planeMat.color.set(0xcccccc);

    const textureLoader = new THREE.TextureLoader();
    textureLoader.load('assets/ground.png', (texture) => {
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.RepeatWrapping;
        texture.repeat.set(25, 25);
        planeMat.map = texture;
        planeMat.needsUpdate = true;
        console.log('Ground texture loaded and applied.');
    }, undefined, (error) => {
        console.error('An error occurred loading the ground texture:', error);
        planeMat.color.set(0x555555);
        planeMat.needsUpdate = true;
    });

    groundPlane = new THREE.Mesh(planeGeo, planeMat);
    groundPlane.name = "groundPlane";
    groundPlane.rotation.x = -Math.PI / 2;
    groundPlane.position.y = 0;
    scene.add(groundPlane);

    console.log('Enemies array initialized with one enemy.');
}

// Game Loop
function animate() {
    requestAnimationFrame(animate);

    const currentTime = performance.now();
    const deltaTime = (currentTime - lastFrameTime) / 1000;
    lastFrameTime = currentTime;

    inputHandler.processJoystickInput();

    // Player related logic
    if (player && groundPlane) {
        // Gravity
        player.velocityY -= GRAVITY * deltaTime;
        player.position.y += player.velocityY * deltaTime;
        if (player.position.y - PLAYER_HEIGHT / 2 < groundPlane.position.y) {
            player.position.y = groundPlane.position.y + PLAYER_HEIGHT / 2;
            player.velocityY = 0;
        }

        // Player Movement (X/Z)
        let moveX = 0;
        let moveZ = 0;
        if (inputHandler.isKeyPressed('w') || inputHandler.isKeyPressed('arrowup')) moveZ -= 1;
        if (inputHandler.isKeyPressed('s') || inputHandler.isKeyPressed('arrowdown')) moveZ += 1;
        if (inputHandler.isKeyPressed('a') || inputHandler.isKeyPressed('arrowleft')) moveX -= 1;
        if (inputHandler.isKeyPressed('d') || inputHandler.isKeyPressed('arrowright')) moveX += 1;

        if (moveX !== 0 || moveZ !== 0) {
            const moveVector = new THREE.Vector2(moveX, moveZ).normalize();
            player.position.x += moveVector.x * PLAYER_MOVEMENT_SPEED * deltaTime;
            player.position.z += moveVector.y * PLAYER_MOVEMENT_SPEED * deltaTime;
        }

        // Auto-Firing Logic
        playerLastShotTime += deltaTime;
        if (playerLastShotTime >= PLAYER_FIRE_RATE) {
            fireProjectile();
            playerLastShotTime = 0;
        }
    }

    // --- Enemy AI & Movement ---
    if (player) {
        for (let i = enemies.length - 1; i >= 0; i--) {
            const enemy = enemies[i];

            if (!enemy) continue;

            // Enemy Movement
            const direction = new THREE.Vector3();
            direction.subVectors(player.position, enemy.position);
            const distanceToPlayer = direction.length(); // Calculate distance before normalizing

            if (distanceToPlayer > 0.001) { // Check if not already at player's position
                direction.normalize();

                // Only move if not in melee range (or some other stopping distance)
                if (distanceToPlayer > ENEMY_MELEE_RANGE * 0.8) { // Move if further than 80% of melee range
                    const moveDistance = ENEMY_SPEED * deltaTime;
                    enemy.position.x += direction.x * moveDistance;
                    enemy.position.z += direction.z * moveDistance;
                }

                const enemyHeight = enemy.geometry.parameters.height || PLAYER_HEIGHT;
                enemy.position.y = enemyHeight / 2;

                if (enemy.boundingBox) {
                    enemy.boundingBox.setFromObject(enemy);
                } else {
                    enemy.boundingBox = new THREE.Box3().setFromObject(enemy);
                }
            }

            // --- Enemy Melee Attack Logic --- (Step 2)
            if (enemy.lastAttackTime !== undefined) {
                enemy.lastAttackTime += deltaTime;

                if (distanceToPlayer <= ENEMY_MELEE_RANGE) {
                    if (enemy.lastAttackTime >= ENEMY_ATTACK_COOLDOWN) {
                        playerHealth -= ENEMY_MELEE_DAMAGE;
                        enemy.lastAttackTime = 0;

                        console.log(`Enemy ${i} attacked player! Player health: ${playerHealth}`);

                        if (playerHealth <= 0) {
                            playerHealth = 0;
                            console.log("Player defeated! Game Over.");
                            // alert("Game Over! Player defeated.");
                        }
                    }
                }
            }
            // --- End Enemy Melee Attack Logic ---
        }
    }
    // --- End Enemy AI & Movement ---

    // Projectile Movement & Lifetime
    for (let i = projectiles.length - 1; i >= 0; i--) {
        const projectile = projectiles[i];
        if (!projectile || !projectile.velocity) {
            continue;
        }
        projectile.position.x += projectile.velocity.x * deltaTime;
        projectile.position.y += projectile.velocity.y * deltaTime;
        projectile.position.z += projectile.velocity.z * deltaTime;

        const projectileBox = new THREE.Box3().setFromCenterAndSize(
            projectile.position,
            new THREE.Vector3(PROJECTILE_RADIUS * 2, PROJECTILE_RADIUS * 2, PROJECTILE_RADIUS * 2)
        );

        for (let j = enemies.length - 1; j >= 0; j--) {
            const enemy = enemies[j];
            if (enemy && projectile) {
                if (enemy.boundingBox && projectileBox.intersectsBox(enemy.boundingBox)) {
                    console.log("Projectile hit enemy!");
                    returnProjectile(projectile);
                    break;
                }
            }
        }

        if (!projectiles.includes(projectile)) {
            continue;
        }

        const maxDistance = 50;
        if (projectile.position.length() > maxDistance) {
            returnProjectile(projectile);
        }
    }

    // Camera Following Logic
    if (player && camera) {
        const targetCameraPosition = player.position.clone().add(cameraOffset);
        camera.position.copy(targetCameraPosition);
        const lookAtPosition = player.position.clone();
        camera.lookAt(lookAtPosition);
    }

    if (renderer && scene && camera) {
        renderer.render(scene, camera);
    }
}

init();
animate();
