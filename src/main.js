import * as THREE from 'three';
import nipplejs from 'nipplejs';

// Global variable declarations
let scene, camera, renderer, player, groundPlane;
let lastFrameTime = performance.now();
const PLAYER_MOVEMENT_SPEED = 5; // Units per second
const GRAVITY = 20;
const PLAYER_HEIGHT = 2; // Height of the player cube
const cameraOffset = new THREE.Vector3(0, 12, 8); // Offset from player

// Input Handler Class
class InputHandler {
    constructor() {
        this.keys = {};
        this.joystick = {
            active: false,
            angleDegree: 0, // Store degrees from nipplejs if needed for other purposes
            distance: 0,
            dirX: null, // 'left', 'right'
            dirY: null  // 'up', 'down'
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
            // Joystick ended or no direction data
            this.joystick.active = false; // Ensure active is false
            this.joystick.dirX = null;
            this.joystick.dirY = null;
            // Explicitly reset movement keys
            this.simulateKeyUp('w');
            this.simulateKeyUp('s');
            this.simulateKeyUp('a');
            this.simulateKeyUp('d');
        }
    }

    processJoystickInput() {
        // Always reset keys at the start of processing joystick input for this frame
        this.simulateKeyUp('w');
        this.simulateKeyUp('s');
        this.simulateKeyUp('a');
        this.simulateKeyUp('d');

        if (!this.joystick.active) {
            return; // Nothing to do if joystick is not active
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

// Initialize NippleJS Joystick
const joystickContainer = document.getElementById('joystick-container');
if (joystickContainer) {
    const joystickManager = nipplejs.create({
        zone: joystickContainer,
        mode: 'static',
        position: { left: '50%', top: '50%' },
        color: 'white',
        size: 120,
        threshold: 0.1,
        fadeTime: 250
    });

    // Pass data.direction directly
    joystickManager.on('start move dir plain', (evt, data) => {
        // data.direction will contain x and y ('left'/'right', 'up'/'down') if available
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

    console.log('NippleJS joystick initialized and input handler refined.');
}

// Game Loop
function animate() {
    requestAnimationFrame(animate);

    const currentTime = performance.now();
    const deltaTime = (currentTime - lastFrameTime) / 1000;
    lastFrameTime = currentTime;

    inputHandler.processJoystickInput(); // Renamed and called

    if (player && groundPlane) {
        player.velocityY -= GRAVITY * deltaTime;
        player.position.y += player.velocityY * deltaTime;
        if (player.position.y - PLAYER_HEIGHT / 2 < groundPlane.position.y) {
            player.position.y = groundPlane.position.y + PLAYER_HEIGHT / 2;
            player.velocityY = 0;
        }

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
