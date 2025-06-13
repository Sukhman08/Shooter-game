import * as THREE from 'three';

// Global variable declarations
let scene, camera, renderer, player, groundPlane; // Removed 'cube' from here
let aspectRatio, frustumSize, canvas;
let lastFrameTime = performance.now();
const PLAYER_MOVEMENT_SPEED = 5; // Units per second
const GRAVITY = 20;
const PLAYER_HEIGHT = 2; // Height of the player cube

// Input Handler Class
class InputHandler {
    constructor() {
        this.keys = {};
        window.addEventListener('keydown', (e) => this.onKeyDown(e));
        window.addEventListener('keyup', (e) => this.onKeyUp(e));
    }
    onKeyDown(event) { this.keys[event.key.toLowerCase()] = true; }
    onKeyUp(event) { this.keys[event.key.toLowerCase()] = false; }
    isKeyPressed(key) { return this.keys[key.toLowerCase()] || false; }
    simulateKeyDown(key) { this.keys[key.toLowerCase()] = true; }
    simulateKeyUp(key) { this.keys[key.toLowerCase()] = false; }
}
const inputHandler = new InputHandler();

// On-screen controls event listeners
const btnUp = document.getElementById('btnUp');
const btnDown = document.getElementById('btnDown');
const btnLeft = document.getElementById('btnLeft');
const btnRight = document.getElementById('btnRight');
const keyMap = { 'btnUp': 'w', 'btnDown': 's', 'btnLeft': 'a', 'btnRight': 'd' };

function handleButtonPress(buttonId, isPressed) {
    const key = keyMap[buttonId];
    if (key) {
        if (isPressed) inputHandler.simulateKeyDown(key);
        else inputHandler.simulateKeyUp(key);
    }
}

if (btnUp && btnDown && btnLeft && btnRight) {
    const buttons = [btnUp, btnDown, btnLeft, btnRight];
    buttons.forEach(button => {
        ['touchstart', 'mousedown'].forEach(eventType => {
            button.addEventListener(eventType, (e) => { e.preventDefault(); handleButtonPress(button.id, true); });
        });
        ['touchend', 'mouseup', 'mouseleave'].forEach(eventType => {
            button.addEventListener(eventType, (e) => { e.preventDefault(); handleButtonPress(button.id, false); });
        });
    });
}

// Initialize Scene Components
function init() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x333333);

    aspectRatio = window.innerWidth / window.innerHeight;
    frustumSize = 20;
    camera = new THREE.OrthographicCamera(
        frustumSize * aspectRatio / -2, frustumSize * aspectRatio / 2,
        frustumSize / 2, frustumSize / -2,
        1, 1000
    );
    camera.position.set(0, 50, 0);
    camera.lookAt(0, 0, 0);
    scene.add(camera);

    canvas = document.getElementById('game-canvas');
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(window.devicePixelRatio);

    window.addEventListener('resize', () => {
        const newAspectRatio = window.innerWidth / window.innerHeight;
        camera.left = frustumSize * newAspectRatio / -2;
        camera.right = frustumSize * newAspectRatio / 2;
        camera.top = frustumSize / 2;
        camera.bottom = frustumSize / -2;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);

        const resizableGroundPlane = scene.getObjectByName("groundPlane"); // Renamed for clarity
        if (resizableGroundPlane) {
            resizableGroundPlane.geometry.dispose();
            resizableGroundPlane.geometry = new THREE.PlaneGeometry(frustumSize * newAspectRatio * 2, frustumSize * 2);
        }
    });

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);
    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(10, 20, 5);
    directionalLight.castShadow = true;
    scene.add(directionalLight);

    // Player Character (Green Cube)
    const playerGeo = new THREE.BoxGeometry(PLAYER_HEIGHT, PLAYER_HEIGHT, PLAYER_HEIGHT);
    const playerMat = new THREE.MeshStandardMaterial({ color: 0x00ff00 });
    player = new THREE.Mesh(playerGeo, playerMat); // Assign to global 'player'
    // Initial position: Y is PLAYER_HEIGHT / 2 so bottom of cube is at Y=0
    player.position.set(0, PLAYER_HEIGHT / 2, 0);
    scene.add(player);
    player.velocityY = 0; // Initialize vertical velocity for gravity

    // Textured Ground Plane
    const planeGeo = new THREE.PlaneGeometry(frustumSize * aspectRatio * 2, frustumSize * 2);
    const planeMat = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide });
    planeMat.color.set(0xcccccc);

    const textureLoader = new THREE.TextureLoader();
    textureLoader.load('assets/ground.png', (texture) => {
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.RepeatWrapping;
        texture.repeat.set(10, 10);
        planeMat.map = texture;
        planeMat.needsUpdate = true;
        console.log('Ground texture loaded and applied.');
    }, undefined, (error) => {
        console.error('An error occurred loading the ground texture:', error);
        planeMat.color.set(0x555555);
        planeMat.needsUpdate = true;
    });

    groundPlane = new THREE.Mesh(planeGeo, planeMat); // Assign to global groundPlane
    groundPlane.name = "groundPlane";
    groundPlane.rotation.x = -Math.PI / 2;
    groundPlane.position.y = 0;
    scene.add(groundPlane);

    console.log('Three.js project initialized. Player is a green cube. Gravity active.');
}

// Game Loop
function animate() {
    requestAnimationFrame(animate);

    const currentTime = performance.now();
    const deltaTime = (currentTime - lastFrameTime) / 1000;
    lastFrameTime = currentTime;

    if (player && groundPlane) { // Ensure player and groundPlane are defined
        // --- Gravity Start ---
        player.velocityY -= GRAVITY * deltaTime;
        player.position.y += player.velocityY * deltaTime;

        if (player.position.y - PLAYER_HEIGHT / 2 < groundPlane.position.y) {
            player.position.y = groundPlane.position.y + PLAYER_HEIGHT / 2;
            player.velocityY = 0;
        }
        // --- Gravity End ---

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
    }

    // No rotations for player or test cubes anymore

    if (renderer && scene && camera) {
        renderer.render(scene, camera);
    }
}

// Initialize and Start
init();
animate();
