# Wilderland · Combat, creatures and world danger

[Play Wilderland](https://wilderland-three.vercel.app/) · [Recipes and gear](CATALOGUE.md) · [Living world and survival](PHASE4_5.md)

![A Gilded Reefwarden winding up a sweep](review/Gilded.jpg)

## First outing

Gather two timber, one stone and one fibre. Open **Pack → Craft → Fieldcraft** and make an ash spear by hand. A workbench lets you add an oak roundshield for two more timber and two fibre. In **Inventory → Gear**, swap weapons at any time. Switching to a bow or staff frees the shield hand automatically. The shield comes back when you return to a melee weapon.

Use **Pack → Guide** to see the local creatures and ground hazards. Approach within eight metres to sketch wildlife in the journal. Watch the creature's stance and listen for its call. A warning gives the name of the move and a way out. If the view is blocked, move to one side before attacking.

| Control | How it works |
| --- | --- |
| Tap or hold the weapon, or press R | Attack. A tap in the last 150 ms of recovery queues the next strike. Aim the camera for bows and magic. |
| Hold Guard or C | Face the attacker. Bracing costs 13 stamina per hit and reduces damage by about 65%. With a roundshield and melee weapon, Block absorbs the full hit for 7 stamina. Hits from behind bypass guard. |
| Raise Guard just before impact | Parry in the last 190 ms, or 350 ms with a shield. Strike the staggered enemy within 1.25 seconds for a single 50% bonus. |
| Tap Dodge or press V | Spend 16 stamina for a 340 ms evasive step in the stick direction. With no direction, step back. A well-timed dodge through the attack also opens a counter. Allow 1.12 seconds before dodging again. |

A heavy charge or sweep can interrupt a wind-up and briefly stagger an unprotected traveller. You can still dodge. Food sustains recovery. Barkskin softens blows and prevents this stagger. An orchard hotpot raises your stamina ceiling and a rested start helps it recover between strikes.

## Choosing weapons

| Weapon | Base damage | Reach in metres | Stamina | Seconds between attacks | Use |
| --- | ---: | ---: | ---: | ---: | --- |
| Flint knife | 14 | 2.55 | 8 | 0.39 | Fast response and low cost |
| Iron sword | 33 | 3.15 | 14 | 0.59 | Immediate strike with reach |
| Ash spear | 24 | 4.45 | 12 | 0.64 | Keep a charging animal at a distance. Thrust after 0.15 s. |
| Bearded axe | 42 | 2.85 | 21 | 0.94 | Stagger a foe after a 0.32 s swing. Repair it after 38 hits. |
| Hunting bow | 26 | 24 | 12 | 0.76 | Balanced range |
| Oak longbow | 44 | 28 | 19 | 0.99 | Long shots from cover |
| Willow recurve | 22 | 17 | 8 | 0.49 | Quick shots on the move |
| Dawn staff | 29 | 18 | 19 | 0.87 | Cast a luminous bolt after 0.22 s. Uses stamina and no arrows. |

Bow figures use ordinary arrows. Steel bodkins trade range and stamina for damage. Shell arrows save stamina. The Dawn staff combines two quartz, one timber and two wild herbs at an herbal still. A bearded axe combines an iron bar and a timber at a forge. The crafting catalogue lists all **86 recipes**.

A matching weakness adds 25% damage. A counter multiplies the result by 1.5 before rounding. You can win with any weapon. For example, a spear strikes a Briarback for 30, or 45 on a counter. There are no levels, class commitments or biome gates.

## Field guide

| Biome | Passive | Territorial | Aggressive | Ground hazard and protection |
| --- | --- | --- | --- | --- |
| Meadows | Cloverlop · honey | Briarback · charge · spear | Emberlynx · pounce · blade | Hookthorn · any coat |
| Woodland | Fernhart · oak | Oakmantle · sweep · axe | Shadetooth · bite · magic | Puffcap · iris antidote |
| Mountains | Rimefoot · saxifrage | Cairnhorn · charge · magic | Flintmaw · sweep · axe | Razor shale · climbing harness |
| Marshlands | Reedrunner · iris | Mire tusk · bite · blade | Fenwhistle · spit · arrow | Blister reed · waders |
| Coastlands | Foamclaw · shell | Reefwarden · sweep · axe | Brinesail · pounce · spear | Spine shell · waders |

The last word for a territorial animal or hunter is its weakness. Passive creatures are vulnerable to arrows. Grey wolves and field stags still occur across the world. Wolves are vulnerable to spears. Blades include the sword and knife.

- **Bite** gives 0.56 s warning. Block or leave its 2.1 m reach.
- **Pounce** gives 0.81 s. Sidestep out of the line or block.
- **Charge** gives 1.08 s. Move across the marked line. A backward step can leave you within its 4.7 m reach.
- **Sweep** gives 1.15 s. Leave the 2.85 m circle or defend.
- **Spit** gives 1.24 s. Leave the narrow line or get behind solid cover.

Normal kills yield hide, meat and a species material. Briarbacks carry resin, Oakmantles drop heartwood, Cairnhorns drop iron, Mire tusks drop tin sand and Reefwardens drop salt. Hunters provide poppy, willow, quartz, morels or sea holly in the biome order above. Gilded variants have a golden crest, 35% more health and two extra base damage. They grant three material units and an amethyst. Their return timer is ten minutes, compared with four minutes for ordinary creatures. These are alternative sources of existing materials.

Ground hazards are fixed features. A contact warning gives 1.55 seconds to leave before a loss of six health and twelve stamina. They cannot reduce health below one, and another cannot trigger for fourteen seconds. Barkskin or trail incense protects against all five. **Weather still deals no damage.**

## Nights and settlements

Hunters detect travellers from farther away at night and may call one nearby ally to flank. Territorial animals have shorter pursuit ranges. Wounded enemies can break off. Two creatures may pursue at once. Only one attack can wind up at a time, with at least 1.05 seconds between a scheduled impact and the next wind-up.

After dark, stay near an exposed bed or foundation outside the starting refuge and a resident non-elite predator may investigate. You get **12 seconds of warning**, up to 23 seconds of pursuit and seven seconds of withdrawal. Shelter, water, caves or dawn end the event. Fire protects nearby travellers. A persisted eight-minute cooldown limits repeats. The event will not start below half health. No new enemies spawn for the event, and structures, stores and crops take no damage.

On defeat, return to your selected bed or the trailhead with your gear. You have ten seconds of protection after waking. Attacking ends that protection early.

## Implementation and limits

The world still uses the existing seed, terrain, save format and 22 m wildlife cells. The species roll uses a separate deterministic sample. No dungeon bosses, major encounters or legendary rewards were added.

- `bestiary.ts` holds weapon profiles, native species, weaknesses and attack timings. `encounters.ts` handles target selection, telegraphs, projectiles, reactions and loot. `danger.ts` owns ground hazards and patrol timing.
- Each refresh examines 25 cells and retains at most nine animals. Distant idle animals update roughly ten times per second or less. The existing obstacle index handles trees, harvest state, terrain, stations and construction. Dodge motion uses the player's normal collision path.
- The original meshes in `wildForms.ts` and `fieldArt.ts` use tapered sections, horns, crests, fur markings and articulated poses driven by instance transforms and shader animation. Up to nine nearby hazard sites are considered. The new attack and defence sounds are original Web Audio synthesis. No external asset downloads or additional libraries are required.
- Combat is outdoors on land. Creatures steer locally and can get caught on complex fortifications. Attack markings are flat and can clip a slope. Enemy attacks use timed hit volumes. Bows and staff bolts travel through the world. The existing world and settlement saves now include new equipment, discoveries, defeat timers and recovery state. Live pursuit, partial enemy health and in-flight attacks reset when their simulation unloads.
- The mobile target is 30 FPS. Desktop Chromium software rendering cannot establish physical iPhone or iPad performance. Use **Pause → Show FPS while playing** and export a performance report after an extended encounter on each device.

## Verification

[Counter after a Briarback charge](review/Briar.jpg) · [Dawn staff hit in the marshes](review/Dawn.jpg) · [Cairnhorn on the mountain](review/Cairn.jpg) · [Gilded Reefwarden](review/Gilded.jpg)

These are Chromium screenshots of the production build. The script searches seed 732 for generated animals, then loads isolated saves with equipment, a camera direction and a time of day. It uses clear weather and ordinary touch input. It does not insert creatures or edit their health. The images show staged starting conditions, not a continuous playthrough.

The [GitHub Actions verification run](https://github.com/Harrisonxaph/wilderland/actions/runs/52163715472) passed the TypeScript and Vite build, combat scenes, complete functional suite and a focused environment render pass. The release workflow runs the combat views and the full historical scene suite. See [all runs](https://github.com/Harrisonxaph/wilderland/actions).

| Automated check | Result |
| --- | --- |
| Combat | Passed weapon reach, delayed impact, projectile cover, stamina, cooldowns, stagger, front and rear guard tests, parry, dodge and one-use counter damage. Each of the five attack patterns gave warning before damage and missed a sidestep or retreat. |
| Population | Sampled 3,025 cells on seed 732. Found 17 species and all five hazard types. Of 919 non-passive animals, 52 were elite. Streamed 80 positions over 2,400 simulation steps with at most nine residents. |
| Behaviour and safety | Passed flight, territorial distance, night detection, flanking, limited pursuit, withdrawal, obstacle steering, shelter and fire protection. Tested the settlement warning and cooldown with a simulated bed and nearby predator. Validated return protection across a save transfer. |
| Loot and progression | Passed elite drops, saved kill cooldowns and gear. All 86 recipes were made in each of 15 single-biome simulations. Each also supported two simulated hours of nutrition without hunting. The simulation uses direct access to harvests. |
| Existing worlds | Passed version 1 transfers, construction, discovery of all 118 journal subjects, underwater movement, weather-safe health and healing, and generated audio checks. |
| Touch and rendering | Passed hold, release, dodge and attacks at 932 × 480, plus a 390 × 844 control overlap check. Eight individual frame samples across the four combat views ranged from 47 to 92 draw calls and 69,325 to 183,714 triangles. These are workload samples, not a frame-rate benchmark. |

To repeat using Node 24, run `npm ci` and `npm run build`. Serve `dist` on port 3000 and set `CHROME` to the Chromium executable. Run `npm test` and `npm run visuals`. Use `npm run combat-views` for the four fights alone. The browser script writes images into `review/` and accepts a `WILDERLAND_URL` override.
