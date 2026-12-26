# Wilderland art and rendering audit

## Source and rights

The repository's MIT licence applies to the original project code and procedural artwork. No third-party character, texture pack, reference-game model, music, remote asset service or AI-generated screenshot is included. The only runtime dependency is Three.js 0.188.0, including RoundedBoxGeometry and BufferGeometryUtils. Its MIT notice is retained in public/THREE-LICENSE.txt and copied to the deployed site. The browser supplies Georgia or its local serif fallback. Playwright, Vite, TypeScript, type definitions and Prettier are development tools. Review JPEGs are Chromium framebuffer captures with the game's own HUD.

## Audit and changes

| Area | Phase 0 and early Phase 1 | Quality pass |
| --- | --- | --- |
| Ground | One random greyscale tile and hard biome vertex selection | Mipmapped mottled soil with directional flecks. Continuous moisture, altitude, slope and snow blends sampled in global coordinates. Nine texture repetitions per 48 m tile line up across edges. |
| Forest | Stacked cones and a single distant cone | Original folded forked boughs, darker inner foliage and tapered bark trunks. Near trees use eight radial whorls. Far trees use four with simplified trunks. Profiles vary height, density and colour. |
| Meadow | Single rigid spikes | Five tapered blades per tuft with root shading and wind deformation in the vertex shader. Flower colour and height depend on biome. |
| Minerals | Uniform polyhedra | Five-part fractured outcrop with a darker host rock and protruding mineral faces. Distant outcrops use a low-poly proxy. |
| Traveller | Rigid limbs, cylindrical cape and shared noise | Shaped lathed hood, folded embroidered cloth, leather pack and straps, buckles and wrapped bedroll. Knee bends, counter-rotation and cloak sway extend the articulated walk, jump and swim poses. |
| Atmosphere | Gradient sky, fog and directional shadows | Drifting cloud texture, star field, low-angle warmth and daylight-dependent fog colour. A 1024-square shadow map follows the traveller and updates on alternate frames. |
| Lake | Repeating sine-wave glints | Interacting wind waves and drifting noise perturb the surface normal. View-dependent sky tint, directional highlights and bright crests. |

## Frame budget

Terrain uses independently culled 48 m tiles and disposes of geometry outside a seven-by-seven window. Vegetation and minerals use GPU instancing plus distance filtering to 122 m. Near meshes cast shadows. Far meshes, grass and blooms avoid shadow-map submissions. Standard Three.js frustum checks apply to terrain and bounded object batches. The local grass buffers intentionally skip batch frustum culling. Their extent is limited to five by five eight-metre cells. Individual trees within a visible batch are not independently frustum culled.

The initial drawing resolution caps pixel ratio at 1.5 and uses a 1.5 megapixel budget. Low two-second FPS samples reduce pixel ratio in 0.2 steps to 0.7 and detailed scenery radius in seven-metre steps from 38 to 24 m. The radius recovers above 48 FPS. Pixel ratio stays reduced until reload. Read the pause screen for recent and average FPS. Simulated time steps are capped separately from FPS measurement.

## Remaining art work

This is a stylised prototype. The five regions share a conifer silhouette family and related deposit shapes. Herb species still use simplified blooms. The traveller uses separate articulated meshes, a stylised face and procedural motion, without a skinned facial rig, ground-aware foot IK or simulated cloth. Rocks can intersect at steep slopes. Changes in level of detail and camera obstruction hiding may pop. Water has no scene reflection, underwater caustics or shoreline depth buffer. Shadows cover a short range. Distant ridges are atmospheric scenery. Reference-level fidelity needs human review in motion. A passing image smoke test alone cannot establish that standard.
