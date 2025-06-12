import * as THREE from 'three';

// 1.1.a Initialize Three.js project
// Scene
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x333333); // A slightly dark gray background

// Camera
// 1.1.c Implement basic camera controls (top-down view, player centered) - Initial setup
const aspectRatio = window.innerWidth / window.innerHeight;
const frustumSize = 20; // Defines the visible area height; width adjusts with aspect ratio
const camera = new THREE.OrthographicCamera(
    frustumSize * aspectRatio / -2,
    frustumSize * aspectRatio / 2,
    frustumSize / 2,
    frustumSize / -2,
    1,
    1000
);
camera.position.set(0, 50, 0); // Positioned directly above the origin
camera.lookAt(0, 0, 0); // Looking down at the origin
scene.add(camera);

// Renderer
const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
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
});

// 1.1.b Set up a basic scene with a camera and lighting
// Lighting
const ambientLight = new THREE.AmbientLight(0xffffff, 0.6); // Soft white light
scene.add(ambientLight);

const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
directionalLight.position.set(10, 20, 5); // Position the light
directionalLight.castShadow = true; // Enable shadow casting (optional for now)
scene.add(directionalLight);

// Placeholder object (e.g., a cube)
const geometry = new THREE.BoxGeometry(2, 2, 2);
const material = new THREE.MeshStandardMaterial({ color: 0x00ff00 }); // Green cube
const cube = new THREE.Mesh(geometry, material);
cube.position.set(0, 1, 0); // Position it on the 'ground'
scene.add(cube);

// Simple ground plane
const planeGeometry = new THREE.PlaneGeometry(frustumSize * aspectRatio, frustumSize);
const planeMaterial = new THREE.MeshStandardMaterial({ color: 0x555555, side: THREE.DoubleSide });
const plane = new THREE.Mesh(planeGeometry, planeMaterial);
plane.rotation.x = -Math.PI / 2; // Rotate to be horizontal
plane.position.y = 0;
scene.add(plane);


// Game Loop
function animate() {
    requestAnimationFrame(animate);

    // Example: Rotate the cube
    cube.rotation.x += 0.01;
    cube.rotation.y += 0.01;

    renderer.render(scene, camera);
}

// Start the game loop
animate();

console.log('Three.js project initialized. Step 1.1 basic scene setup complete.');
