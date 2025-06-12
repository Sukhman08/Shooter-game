# Top-Down 3D Endless Shooter Game: Documentation

Welcome to the documentation for the Top-Down 3D Endless Shooter game!

This project outlines the design and architecture for an endless, top-down 3D shooter game built with Three.js. The player controls a character from a top-down perspective, equipped with an auto-firing weapon, and must survive against waves of enemies that continuously approach. The game features an endless map, collectible abilities, and weapon upgrades, with increasing difficulty over time.

## Documentation Structure

This documentation is organized into the following sections:

*   **`ROADMAP.md`**: Outlines the development phases, steps, and sub-steps required to build the game.
*   **`GAME_DESIGN.md`**: Details the core game mechanics, including player controls, enemy behavior, map generation, power-ups, and difficulty progression.
*   **`TECHNICAL_DESIGN.md`**: Covers the technical implementation details, such as Three.js setup, 3D asset management, physics, UI, and sound.
*   **`ASSET_PIPELINE.md`**: Describes the workflow for creating, importing, and managing game assets.
*   **`TESTING_AND_DEPLOYMENT.md`**: Outlines the strategies for testing the game and deploying it.

This documentation serves as a blueprint for the development team, providing a clear and comprehensive guide to building the game from scratch.

## Running the Project

To view and interact with the game, you'll need to serve the `index.html` file through a local web server. This is because modern web browsers have security restrictions that prevent loading resources like Three.js modules (`*.module.js`) directly from the local file system (`file:///`).

### Using a Simple HTTP Server (Desktop/Laptop)

1.  **Ensure you have Node.js installed.** You can download it from [nodejs.org](https://nodejs.org/).
2.  **Open your terminal or command prompt.**
3.  **Navigate to the root directory of this project.**
4.  **Install `http-server` globally (if you haven't already):**
    ```bash
    npm install -g http-server
    ```
5.  **Start the server:**
    ```bash
    http-server .
    ```
6.  **Open your web browser** and go to the address provided by `http-server` (usually `http://localhost:8080` or `http://127.0.0.1:8080`). You should see the game running.

### Using Termux on Android

Termux allows you to run a Linux environment on your Android device, including a simple web server.

1.  **Install Termux**:
    *   It's recommended to install Termux from F-Droid to ensure you get the latest updates. Search for Termux on the F-Droid app or website.
2.  **Open Termux and update packages**:
    ```bash
    pkg update && pkg upgrade
    ```
3.  **Install necessary packages (git and Node.js)**:
    ```bash
    pkg install git nodejs
    ```
4.  **Clone this repository**:
    *   Navigate to a directory where you want to store the project, e.g., `cd ~` (home directory).
    *   If you have set up SSH keys:
        ```bash
        git clone YOUR_REPOSITORY_SSH_URL
        ```
    *   Or using HTTPS:
        ```bash
        git clone YOUR_REPOSITORY_HTTPS_URL
        ```
    *   Replace `YOUR_REPOSITORY_URL` with the actual URL of this game's repository.
5.  **Navigate to the project directory**:
    ```bash
    cd your-project-directory-name
    ```
    (Replace `your-project-directory-name` with the actual folder name of the cloned repo).
6.  **Install `http-server` via npm**:
    ```bash
    npm install -g http-server
    ```
    (If you encounter issues with global install due to permissions, you might try `npm install http-server` and then run it via `npx http-server .` in the next step).
7.  **Start the server**:
    ```bash
    http-server . -o -p 8080
    ```
    *   The `-o` flag attempts to open it in your browser automatically. `-p 8080` sets the port.
8.  **Access the game**:
    *   If it doesn't open automatically, open a web browser on your Android device (e.g., Chrome, Firefox).
    *   Navigate to `http://localhost:8080`.
    *   You should see the game running.

**Note**: Performance on mobile devices, especially through Termux, might vary depending on the device's capabilities and the complexity of the 3D scene. The primary development and testing environment is assumed to be a desktop browser.
