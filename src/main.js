import * as THREE from 'three';

// Global variable declarations
let scene, camera, renderer, player, cube;
let aspectRatio, frustumSize, canvas;
let lastFrameTime = performance.now();
const PLAYER_MOVEMENT_SPEED = 5; // Units per second

// Input Handler Class
class InputHandler {
    constructor() {
        this.keys = {}; // Stores the state of currently pressed keys
        window.addEventListener('keydown', (e) => this.onKeyDown(e));
        window.addEventListener('keyup', (e) => this.onKeyUp(e));
    }

    onKeyDown(event) {
        this.keys[event.key.toLowerCase()] = true;
    }

    onKeyUp(event) {
        this.keys[event.key.toLowerCase()] = false;
    }

    isKeyPressed(key) {
        return this.keys[key.toLowerCase()] || false;
    }

    // Call this when an on-screen button is pressed
    simulateKeyDown(key) {
        this.keys[key.toLowerCase()] = true;
    }

    // Call this when an on-screen button is released
    simulateKeyUp(key) {
        this.keys[key.toLowerCase()] = false;
    }
}
const inputHandler = new InputHandler();

// On-screen controls event listeners
const btnUp = document.getElementById('btnUp');
const btnDown = document.getElementById('btnDown');
const btnLeft = document.getElementById('btnLeft');
const btnRight = document.getElementById('btnRight');

const keyMap = {
    'btnUp': 'w',
    'btnDown': 's',
    'btnLeft': 'a',
    'btnRight': 'd'
};

function handleButtonPress(buttonId, isPressed) {
    const key = keyMap[buttonId];
    if (key) {
        if (isPressed) {
            inputHandler.simulateKeyDown(key);
        } else {
            inputHandler.simulateKeyUp(key);
        }
    }
}

if (btnUp && btnDown && btnLeft && btnRight) { // Check if all elements exist
    const buttons = [btnUp, btnDown, btnLeft, btnRight];
    buttons.forEach(button => {
        ['touchstart', 'mousedown'].forEach(eventType => {
            button.addEventListener(eventType, (e) => {
                e.preventDefault();
                handleButtonPress(button.id, true);
            });
        });

        ['touchend', 'mouseup', 'mouseleave'].forEach(eventType => {
            button.addEventListener(eventType, (e) => {
                e.preventDefault();
                handleButtonPress(button.id, false);
            });
        });
    });
}


// Initialize Scene Components
function init() {
    // Scene
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x333333);

    // Camera
    aspectRatio = window.innerWidth / window.innerHeight; // Define aspectRatio here
    frustumSize = 20;
    camera = new THREE.OrthographicCamera(
        frustumSize * aspectRatio / -2,
        frustumSize * aspectRatio / 2,
        frustumSize / 2,
        frustumSize / -2,
        1,
        1000
    );
    camera.position.set(0, 50, 0);
    camera.lookAt(0, 0, 0);
    scene.add(camera);

    // Renderer
    canvas = document.getElementById('game-canvas');
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(window.devicePixelRatio);

    // Handle window resize
    window.addEventListener('resize', () => {
        const newAspectRatio = window.innerWidth / window.innerHeight;
        camera.left = frustumSize * newAspectRatio / -2;
        camera.right = frustumSize * newAspectRatio / 2;
        camera.top = frustumSize / 2;
        camera.bottom = frustumSize / -2;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);

        const groundPlane = scene.getObjectByName("groundPlane");
        if (groundPlane) {
            groundPlane.geometry.dispose();
            // Use newAspectRatio for the plane geometry update
            groundPlane.geometry = new THREE.PlaneGeometry(frustumSize * newAspectRatio * 2, frustumSize * 2);
        }
    });

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(10, 20, 5);
    directionalLight.castShadow = true;
    scene.add(directionalLight);

    // Player Character Placeholder
    const playerGeometry = new THREE.CylinderGeometry(0.8, 0.8, 2, 16);
    const playerMaterial = new THREE.MeshStandardMaterial({ color: 0x0000ff });
    player = new THREE.Mesh(playerGeometry, playerMaterial);
    player.position.set(0, 1, 0);
    scene.add(player);

    // Test object (green cube)
    const geometry = new THREE.BoxGeometry(2, 2, 2);
    const material = new THREE.MeshStandardMaterial({ color: 0x00ff00 });
    cube = new THREE.Mesh(geometry, material);
    cube.position.set(5, 1, 0);
    scene.add(cube);

    // Textured Ground Plane
    const planeGeometry = new THREE.PlaneGeometry(frustumSize * aspectRatio * 2, frustumSize * 2); // Made it larger

    const planeMaterial = new THREE.MeshStandardMaterial({
        side: THREE.DoubleSide
    });
    planeMaterial.color.set(0xcccccc); // Default color

    const textureLoader = new THREE.TextureLoader();
    textureLoader.load('assets/ground.png', (texture) => {
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.RepeatWrapping;
        texture.repeat.set(10, 10);
        planeMaterial.map = texture;
        planeMaterial.needsUpdate = true;
        console.log('Ground texture loaded and applied.');
    }, undefined, (error) => {
        console.error('An error occurred loading the ground texture:', error);
        planeMaterial.color.set(0x555555); // Fallback color
        planeMaterial.needsUpdate = true;
    });

    let groundPlane = new THREE.Mesh(planeGeometry, planeMaterial);
    groundPlane.name = "groundPlane"; // Name it for resize logic
    groundPlane.rotation.x = -Math.PI / 2;
    groundPlane.position.y = 0;
    scene.add(groundPlane);

    console.log('Three.js project initialized with textured ground. Player movement with on-screen controls ready.');
}

// Game Loop
function animate() {
    requestAnimationFrame(animate);

    const currentTime = performance.now();
    const deltaTime = (currentTime - lastFrameTime) / 1000;
    lastFrameTime = currentTime;

    // Player Movement
    if (player) {
        let moveX = 0;
        let moveZ = 0;

        if (inputHandler.isKeyPressed('w') || inputHandler.isKeyPressed('arrowup')) {
            moveZ -= 1;
        }
        if (inputHandler.isKeyPressed('s') || inputHandler.isKeyPressed('arrowdown')) {
            moveZ += 1;
        }
        if (inputHandler.isKeyPressed('a') || inputHandler.isKeyPressed('arrowleft')) {
            moveX -= 1;
        }
        if (inputHandler.isKeyPressed('d') || inputHandler.isKeyPressed('arrowright')) {
            moveX += 1;
        }

        if (moveX !== 0 || moveZ !== 0) {
            const moveVector = new THREE.Vector2(moveX, moveZ).normalize();
            player.position.x += moveVector.x * PLAYER_MOVEMENT_SPEED * deltaTime;
            player.position.z += moveVector.y * PLAYER_MOVEMENT_SPEED * deltaTime;
        }
    }

    // Test object rotation
    if (cube) {
         cube.rotation.x += 0.01;
         cube.rotation.y += 0.01;
    }

    if (renderer && scene && camera) {
        renderer.render(scene, camera);
    }
}

// Initialize and Start
init();
animate();
