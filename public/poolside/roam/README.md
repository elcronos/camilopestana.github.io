# Poolside

[Walk freely](https://elcronos.github.io/camilopestana.github.io/poolside/roam/) · [Start the guided loop](https://elcronos.github.io/camilopestana.github.io/poolside/roam/?tour=1) · [Compare the original splats](https://elcronos.github.io/camilopestana.github.io/poolside/Explore.html?v=3) · [Download the source](https://elcronos.github.io/camilopestana.github.io/poolside/roam/Source.zip)

The experiment started with a 13.3-second phone pan. The test was simple. Could you walk past two wooden tables, turn around and see their backs?

The phone rotated from nearly one position. A depth estimate could place visible pixels in 3D, but the video gave us little evidence about the hidden sides. This version uses the visible layout as a reference and invents the missing geometry. It is an interpretation of the place. It looks like a computer rendering, and the extra surfaces are neither surveyed nor recovered from additional footage.

## Walk

Hold the forward arrow or swipe up twice. The first swipe takes you past the closer table. Use the U-turn button to look back. Drag sideways to turn or use a two-finger drag to change pitch. The map lets you jump to six starting points. On desktop use WASD, mouse drag and R to reset.

Auto walk takes about 32 seconds on a fast device. Touch the canvas to take control. For a lower-resolution CPU renderer with static water, open [the light version](https://elcronos.github.io/camilopestana.github.io/poolside/roam/?cpu=1). WebGL 2 is preferred.

## Reproduce the demo

Run these commands in the extracted source directory with Node.js 20 or later and npm.

```sh
npm ci
npm test
npm run build
```

Open the resulting index.html directly. The build embeds the renderer and eleven WebP textures, including a sky panorama and cutout leaves. The generated textures are pinned as inputs so rebuilding needs no image-generation service, API key or raw phone footage. For local HTTP testing, run `python3 -m http.server 8000` and open http://localhost:8000/. Only links to the project, source archive and original capture need a network connection.

## Export a Gaussian PLY

Open the information button, choose **Build Gaussian PLY**, then **Save Gaussian PLY**. You can also open [the export panel](https://elcronos.github.io/camilopestana.github.io/poolside/roam/?model=1). It builds the file locally. A desktop browser is best for this step.

The live view uses triangle meshes, procedural planting, light, shadows and animated water. The PLY is a separate static approximation of those surfaces. The exporter samples bounded triangles, bakes lighting into degree-zero spherical harmonic colours and aligns anisotropic Gaussians to the faces. Its binary little-endian record contains 17 floats, with log scales, an opacity logit and a WXYZ quaternion. Our Chromium reference export contained 754,731 splats and took about 51 MB. Texture decoding and floating point can vary by browser. No per-scene Gaussian training was used in this version.

The coordinate system is Y up. Start around (1.015, 1.54, 4.68) and look along negative Z, slightly down. Distances are in estimated metres. The sky, moving water effects and fountain spray are omitted from the PLY. A viewer with a dark background may show black sky.

## How it was built

- The video anchors the two folding tables, timber deck, loungers, parasols, pool, pond, fountains and coastline. We inferred proportions from the furniture and laid out the scene in code. The opposite side, villas, planting and beach routes include artistic choices.
- AI-generated material images, foliage and sky are applied to complete 3D geometry. The camera can translate past the tables in both directions. A seeded procedural model gives the same layout on reload.
- The original [video-to-splat archive](https://elcronos.github.io/camilopestana.github.io/poolside/video-to-splat.zip?v=3) contains the separate Python and C++ workflow for converting a clip into a depth-based capture. This project reproduces a single completed location. A different video needs a new layout and matching materials.

| File | What to edit |
| --- | --- |
| src/resort.js | Deck, water borders, bridges, architecture and fountain placement |
| src/teak.js and src/garden.js | Furniture and seeded garden geometry |
| src/scene.js and src/water.js | Materials, lighting, reflection pass and refraction |
| src/walk.js | Collision boundaries, starting points and guided route |
| src/app.js and template.html | Input, export controls and full-screen UI |
| src/software.js | Low-resolution CPU rasterizer |
| src/ply.js | Static 3D Gaussian export |

## Acceptance checks

The Node tests cover the guided path, collision boundaries, the shore, the pond crossing and uninterrupted forward travel beyond the second table. Also test a real touch browser. Check that the map advances, furniture passes out of view, turning around reveals the reverse side, releasing a button stops travel, and a screen rotation preserves position. Test with WebGL disabled as well. For a new scene, change the walkable areas, map drawing, path, lighting bounds, water extents and exporter bounds together.

The code is released under the MIT license. See THREE-LICENSE.txt for the Three.js notice.
