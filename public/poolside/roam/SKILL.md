---
name: poolside-walkthrough
description: Build a freely walkable interpretation of a single-view video or adapt the included Poolside scene. Use when the goal is first-person mobile walking with generated hidden surfaces, standalone HTML and a static Gaussian PLY.
---

# Build a walkable scene

1. Establish whether imagined details are acceptable. If fidelity to the real location is required, assess the available camera translation and flag missing coverage. Preserve any direct video reconstruction for comparison.
2. Inspect representative frames. Identify an object to pass, an unobstructed route and a reverse viewpoint. List the visible landmarks separately from the areas to invent. Use an object of plausible size to set a consistent approximate scale.
3. Read README.md and copy the project to a working folder. Use the bundled scene for an exact example. For another location, replace the geometry in src/resort.js, src/garden.js and src/teak.js with complete surfaces. Generate missing materials and a matching sky, then save those assets with the build. Keep the spatial layout stable when the camera moves. Adjust the lights, water bounds and PLY clipping region.
4. In src/walk.js, make the starting direction clear the main obstacle. Define solid and walkable regions, spawn points and a loop with explicit corner stops. Update the map in template.html to match. Keep touch controls usable with one hand.
5. Run npm ci, npm test and npm run build. For a new scene, adapt the assertions to its route before testing. Open the standalone HTML. Test touch input in portrait and landscape, with WebGL 2 and with the CPU fallback. Hold forward until the first object passes behind the camera. Turn back and verify the opposite face. Confirm that touch release stops motion and that manual input interrupts the tour.
6. Generate the PLY from the information panel. Check the binary header, record count, finite fields, normalized rotations and several views in a splat renderer. If any checks could not be performed, say so. Deliver the standalone HTML, static PLY or working local export, and editable source.
7. Explain which surfaces were inferred. Distinguish the live mesh walkthrough from its static surface-sampled PLY. Avoid describing this scene-specific procedure as an automatic video converter.
