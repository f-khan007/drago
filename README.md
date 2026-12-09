# DRAGO

A full-screen interactive **3D fire dragon** built with Three.js and a rigged, animated GLB creature.

## Run locally
Use VS Code with Live Server (recommended), or any local static web server. Open `index.html`. An internet connection is required because Three.js and the dragon GLB are loaded from CDNs.

## Controls
- Move your pointer or finger to guide the dragon.
- Click or press and hold to make it breathe fire toward the pointer.
- Use the small upper-right button to enable or disable the fire sound.

## 3D implementation
- Three.js WebGL renderer with physically based model materials, cinematic lighting, fog, shadows and tone mapping.
- Rigged dragon GLB with embedded animation clips (Idle, Walk, Fly, Roar and Attack).
- Animation crossfades between idle, movement and attack states.
- Spring-like inertial pointer tracking, orientation steering and body banking.
- 3D fire and ember particles emitted from the dragon's head, with dynamic fire lighting.
- Responsive viewport and device-pixel-ratio handling.

## Model attribution
"Fire Dragon" by vinish.dev, used under **Creative Commons Attribution 4.0 (CC BY 4.0)**.
Source: https://vinish.dev/free-3d-models/dragons
Model file: https://vinish-models.pages.dev/dragons/fire-dragon.glb

The model is a rigged Western dragon with 68,041 triangles and embedded Idle, Walk, Fly, Roar and Attack clips. The model provider's documentation describes a working jaw, wings and named head/jaw bones.
