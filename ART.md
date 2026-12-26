# Wilderland art and rendering audit

## Source and rights

The repository's MIT licence applies to the original project code and procedural artwork. No third-party character, texture pack, reference-game model, music, remote asset service or AI-generated screenshot is included. The only runtime dependency is Three.js 0.188.0, including RoundedBoxGeometry and BufferGeometryUtils. Its MIT notice is retained in public/THREE-LICENSE.txt and copied to the deployed site. The browser supplies Georgia or its local serif fallback. Playwright, Vite, TypeScript, type definitions and Prettier are development tools. Review JPEGs are Chromium framebuffer captures with the game's own HUD.

## Audit and changes

| Area | Phase 0 and early Phase 1 | Quality pass |
| --- | --- | --- |
| Ground | One random greyscale tile and hard biome vertex selection | Mipmapped mottled soil with directional flecks. Continuous moisture, altitude, slope and snow blends sampled in global coordinates. Nine texture repetitions per 48 m tile line up across edges. |
| Forest | Stacked cones and a single distant cone | Original folded forked boughs, darker inner foliage and tapered bark trunks. Near trees use eight radial whorls. Far trees use four with simplified trunks. Meadows add field oaks, woodland mixes oaks and firs, marshes use trailing willow sprays and alpine and coastal regions retain compact conifers. Near broadleaf crowns have forked limbs and tapered leaf sprays, distant ones use a shared three-cluster silhouette. |
| Meadow | Single rigid spikes | Five tapered blades per tuft with root shading and wind deformation in the vertex shader. Separate instanced batches draw five cupped petals around raised centres and elongated marsh reed heads. Flower colour and height depend on biome. |
| Minerals | Uniform polyhedra | Five-part fractured outcrop with a darker host rock and protruding mineral faces. Distant outcrops use a low-poly proxy. |
| Traveller | Rigid limbs, cylindrical cape and shared noise | Shaped lathed hood, folded embroidered cloth, leather pack and straps, buckles and wrapped bedroll. An eleven-bone skeleton drives a weighted mesh across elbows, knees and ankles. Two-link inverse kinematics use heel and toe terrain samples, leg reach and pelvis height to place the feet during grounded movement. Procedural gait, jump and swim poses animate the skeleton. Rigid garments are merged by fabric and the cloak swings separately. |
| Atmosphere | Gradient sky, fog and directional shadows | Drifting cloud texture, star field, low-angle warmth and daylight-dependent fog colour. A 1024-square shadow map follows the traveller and updates on alternate frames. |
| Lake | Repeating sine-wave glints | Interacting wind waves and drifting noise perturb the surface normal. A second camera mirrors the scene below the water plane. An oblique near plane clips submerged terrain. Projective sampling with animated normals, a Fresnel term and bright crests blends the reflection with water colour. |

## Frame budget

Terrain uses independently culled 48 m tiles and disposes of geometry outside a seven-by-seven window. Vegetation and minerals use GPU instancing plus distance filtering to 122 m. Near meshes cast shadows. Far meshes, grass and blooms avoid shadow-map submissions. Standard Three.js frustum checks apply to terrain and bounded object batches. The local grass buffers intentionally skip batch frustum culling. Their extent is limited to five by five eight-metre cells. Ground heights are cached across overlapping vegetation cells. Lower detail uses three by three grass cells. A conservative rear-sector test rejects distant instances on regrouping. Individual trees within a visible batch are not independently frustum culled.

The initial drawing resolution caps pixel ratio at 1.5 and uses a 1.5 megapixel budget. Low two-second FPS samples reduce pixel ratio in 0.2 steps to 0.7 and detailed scenery radius in seven-metre steps from 38 to 24 m. The radius recovers above 48 FPS. Pixel ratio stays reduced until reload. Read the pause screen for recent and average FPS. Simulated time steps are capped separately from FPS measurement.

When the camera frustum misses the expanded bounds of every submerged terrain patch, the renderer skips the water mesh and its reflection pass. This conservative check does not account for occlusion by hills. The offscreen reflection is 320 pixels along its longest axis, dropping to 192 under load. It normally refreshes once per four frames or once per eight at lower detail. Reflection updates are staggered with shadow refreshes after startup. Current world coordinates are projected into the last reflection camera to reduce lag. Small objects, the traveller and ground cover are omitted from this pass.

## Remaining art work

This is a stylised prototype. Oak and willow silhouettes still repeat across stands and deposits share related shapes. Herb species still use simplified blooms. The traveller has a weighted body and a stylised rigid face. Foot placement uses a sagittal solver without sideways ankle roll or persistent foot locks. Sliding and clipping are still possible on steep slopes. Cloth movement is procedural. Rocks can intersect at steep slopes. Changes in level of detail and camera obstruction hiding may pop. Planar reflections can lag on fast turns or expose the edge fade. There are no underwater caustics or shoreline depth buffer. Shadows cover a short range. Distant ridges are atmospheric scenery. Reference-level fidelity needs human review in motion. A passing image smoke test alone cannot establish that standard.
