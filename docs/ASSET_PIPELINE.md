# Asset Pipeline Document

This document outlines the pipeline for creating, processing, and integrating assets (3D models, textures, audio) into the Top-Down 3D Endless Shooter game.

## 1. Overview

A well-defined asset pipeline is crucial for efficient game development. It ensures consistency, optimizes assets for performance, and streamlines the process of getting assets from creation tools into the game engine (Three.js).

## 2. Asset Types

The primary asset types for this game include:

*   **3D Models**: Player character, enemy characters, weapons, projectiles, collectible items, environment elements.
*   **Textures**: Diffuse maps, normal maps (optional), specular maps (optional) for the 3D models.
*   **Audio Files**: Background music, sound effects.
*   **UI Elements**: Images, icons, fonts for the user interface (if not procedurally generated or CSS-styled).

## 3. 3D Asset Creation Workflow

*   **Modeling**:
    *   **Software**: Blender (recommended due to being free and powerful), Maya, 3ds Max, or other 3D modeling software.
    *   **Polycount**: Keep polycounts reasonable, especially for objects that will appear in large numbers (e.g., enemies, projectiles). Define target polycount budgets for different asset categories.
    *   **Scale**: Establish a consistent unit scale (e.g., 1 unit = 1 meter) in the modeling software and ensure it matches the scale used in Three.js.
    *   **Origin Point**: Set model origins appropriately for easy transformation and rotation in Three.js (e.g., at the base of characters).
*   **UV Unwrapping**:
    *   All models that require texturing must be UV unwrapped properly.
    *   Optimize UV layouts to maximize texture space utilization.
*   **Texturing**:
    *   **Software**: Substance Painter, ArmorPaint, Krita, GIMP, Photoshop.
    *   **Texture Maps**:
        *   **Diffuse/Albedo**: Base color of the material.
        *   **Normal Map (Optional)**: Adds surface detail without increasing polycount.
        *   **Roughness/Metallic/AO (Optional, for PBR)**: For Physically Based Rendering materials, if a more realistic look is desired. Simpler shaders might only use diffuse.
    *   **Texture Resolution**: Use powers of two (e.g., 256x256, 512x512, 1024x1024). Choose resolutions appropriate for the asset's screen presence.
    *   **Texture Atlases**: Consider using texture atlases (packing multiple objects' textures into a single sheet) to reduce draw calls for static or similar objects.
*   **Rigging (for animated characters)**:
    *   **Software**: Blender, Maya.
    *   Create armatures (skeletons) for player and enemy characters.
    *   Skin the mesh to the armature.
*   **Animation**:
    *   **Software**: Blender, Maya.
    *   Create animations (Idle, Run, Attack, Death, etc.).
    *   Ensure animations loop correctly where needed.
    *   Export animations along with the model (usually embedded in the glTF file).
*   **Exporting**:
    *   **Format**: **glTF (.glb or .gltf)** is the preferred format for Three.js.
        *   `.glb` (binary) is often preferred as it packages everything (model, textures, animations) into a single file.
    *   **Export Settings**:
        *   Apply transforms.
        *   Ensure correct coordinate system (Three.js uses Y-up).
        *   Include animations if applicable.
        *   Embed textures or provide them separately as per project structure.
        *   Use Draco compression (if supported and beneficial) for model geometry to reduce file size.

## 4. Audio Asset Workflow

*   **Creation/Sourcing**:
    *   **Original Creation**: Use DAWs (Digital Audio Workstations) like Audacity (free), Reaper, Ableton Live, Logic Pro.
    *   **Stock Audio**: Purchase or download royalty-free sound effects and music from libraries (e.g., ZapSplat, Freesound, Epidemic Sound).
*   **Editing**:
    *   Trim silence, normalize volume levels.
    *   Apply effects if necessary.
*   **Format**:
    *   **MP3**: Good for background music due to high compression.
    *   **WAV**: Uncompressed, good for short sound effects where quality is paramount, but larger file sizes.
    *   **OGG (Vorbis)**: Good alternative to MP3, open format.
    *   Choose formats supported by the Web Audio API and target browsers.
*   **Looping**: Ensure background music and ambient sounds loop seamlessly if intended.

## 5. UI Asset Workflow

*   **Creation**:
    *   **Software**: Figma, Adobe XD, Sketch, Photoshop, Illustrator, GIMP, Inkscape.
    *   Design icons, buttons, HUD elements, menu backgrounds.
*   **Format**:
    *   **SVG**: For scalable vector graphics (icons, simple shapes).
    *   **PNG**: For raster images with transparency.
    *   **JPEG**: For raster images without transparency (e.g., backgrounds, if applicable).
*   **Optimization**:
    *   Compress images using tools like TinyPNG/TinyJPG or imageoptim.
    *   Use spritesheets for UI icons to reduce HTTP requests if not using SVG.

## 6. Asset Integration into Three.js

*   **Folder Structure**:
    *   Organize assets logically within the project's asset directory (e.g., `/assets/models`, `/assets/textures`, `/assets/audio`, `/assets/ui`).
*   **Loading Assets**:
    *   **3D Models**: Use `THREE.GLTFLoader`.
    *   **Textures**: Use `THREE.TextureLoader`. Textures can also be embedded in glTF files.
    *   **Audio**: Use `THREE.AudioLoader` in conjunction with the Web Audio API.
    *   Implement loading managers (`THREE.LoadingManager`) to track loading progress and handle completion/error events, useful for displaying a loading screen.
*   **Material Setup**:
    *   When models are loaded, assign appropriate Three.js materials (`MeshStandardMaterial`, `MeshBasicMaterial`, etc.) and apply textures.
    *   If using PBR materials, ensure all necessary maps (metallic, roughness) are correctly applied.
*   **Animation Setup**:
    *   Access animations from loaded glTF models using `THREE.AnimationMixer`.
    *   Play, stop, and blend animations as needed.

## 7. Version Control for Assets

*   **Git LFS (Large File Storage)**: For large binary assets like 3D models and high-resolution textures, Git LFS is highly recommended to avoid bloating the main Git repository.
*   Alternatively, store large assets on a separate file server or cloud storage and reference them, though LFS is generally preferred for better integration.

## 8. Asset Optimization Checklist

*   **Models**:
    *   Optimize polygon counts.
    *   Use Draco compression.
*   **Textures**:
    *   Use appropriate resolutions.
    *   Compress textures (e.g., Basis Universal for GPU texture compression, or standard web formats like JPG/PNG with good compression).
    *   Consider texture atlases.
*   **Audio**:
    *   Use compressed formats (MP3, OGG).
    *   Stream music, load SFX into memory.
*   **General**:
    *   Leverage browser caching for assets.
    *   Use a CDN for serving assets in production.

This pipeline provides a general framework. Specific tools and steps might be adjusted based on team preferences and project requirements.
