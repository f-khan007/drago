# DRAGO

A full-screen, procedural 3D dragon built from scratch with Three.js. The creature is assembled at runtime from custom geometry—no external GLB/model file, model host, or animation download is required.

## Run locally
Open the folder in VS Code and use Live Server on `index.html`. An internet connection is required only to load the Three.js library from jsDelivr.

## Controls
- Move the pointer or finger to guide the dragon.
- Click or press and hold to make it open its jaw and breathe fire toward the pointer.
- Use the small upper-right button to enable or disable fire sound.

## Procedural creature
- Sculpted composition from parametric meshes: torso, overlapping scale plates, segmented belly, articulated neck, horned head, eyes, jaw, limbs, claws, spines, tail and custom wing membranes.
- Each component is generated locally in JavaScript using Three.js geometry and materials.
- No third-party dragon model or GLB loader is used.

## Motion and physics
- Damped spring response for pointer following, acceleration, velocity, drag and body banking.
- Separate spring-lag response for neck, head, jaw, wings, tail segments and limbs.
- Travelling wave through the tail and neck for delayed follow-through.
- Driven wing oscillator with left/right phase offset and speed-sensitive flap frequency.
- Particle-based fire and embers with velocity, drag, gravity-like lift, lifetime and dynamic point lighting.

## Note
This is a procedural real-time 3D creature, not a pre-rendered image. Its appearance and motion can be iteratively refined by adjusting the geometry, proportions, material detail and physics constants in `dragon.js`.
