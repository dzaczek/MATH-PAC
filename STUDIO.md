# MATH-PAC · Studio handbook

[Game guide](README.MD) · [Play online](https://math-pac.sysop.cat/) · [MIT license](LICENSE)

MATH-PAC helps children count, compare numbers, add and subtract. A child should be able to tell where to go, what to do and why an answer works. After a mistake, give them another chance.

## Who makes decisions?

The project owner sets priorities and decides when to publish. The production lead coordinates each release, resolves conflicts between modules and integrates the work. QA checks the result independently. One contributor can cover several roles.

| Team | Roles |
| --- | --- |
| Direction and production | Creative director, game director, producer, project manager |
| Game design | Lead designer, systems designer, level designer, narrative designer, UI/UX designer |
| Engineering | Technical director, gameplay programmer, engine programmer, AI programmer |
| Art and animation | Art director, concept artist, 3D artist, animator, VFX artist, technical artist |
| Audio | Audio director, sound designer |
| Quality assurance | QA lead, QA tester |

Gameplay engineering owns the browser profile and local saves. The current scope does not require a dedicated backend programmer or composer.

## Responsibilities across the 500 stages

| Team | Responsibilities | Main files |
| --- | --- | --- |
| Production and integration | Game direction, priorities, integration, controls, camera, HUD and readiness for testing | `game.js`, `modes.js`, `controls.js`, `camera.js`, `hero.js`, `navigation.js`, `play.css` |
| Campaign and UX | Stage order, map, mode selection, short instructions and translations | `stages.js`, `lessons.js`, `i18n.js`, `locales/`, `index.html`, `map.css` |
| Gameplay and AI | Number comparisons, monster behaviour, chases and protection after respawning | `monsters.js`, `monster-art.js`, `checkpoints.js` |
| Rivers and transport | Boats, currents, locks, route choices, trains and rockets | `river*.js`, `express*.js`, `rail-logic.js`, `rocket-course.js` |
| Level design | Reef, climbing, slides, castle gates, open worlds and platforms | `exploration*.js`, `submarine.js`, `course.js`, `open-land.js`, `worlds.js` |
| Art and racing | Models, landscapes, animation, mobile legibility, karts and sleds | `atlas*.js`, `racer*.js`, `blocks.js`, `animals.js` |
| Audio | Narration order, mute controls, sound effects and coordination with writers | `lessons.js`, `effects-audio.js`, `assets/sounds/` |
| QA | Routes, languages, recordings, arithmetic, answer handling, recovery and portals | `tests/smoke.html`, `tests/smoke.js`, `tests/campaign.js`, `tests/locales.mjs`, `tests/audio.mjs` |

## Stage 1 redesign

After the campaign work, six agents redesigned Sky Gardens. The production lead handled movement, pilot animation, the medal model, route physics, the camera and integration.

| Role | Contribution |
| --- | --- |
| Art direction | Floating islands, trees and paths in `sky-art.js` |
| Environment design | Sky, clouds, castle and balloons in `sky-horizon.js` |
| Graphics programming | Bridges, steps and the slide in `sky-crossings.js` |
| Map design | Island selection in `map.css` and `sky-atlas.svg` |
| Interface design | The key puzzle and in-game display in `sky-ui.css` |
| Independent QA | Assisted and unassisted routes, fall recovery and the portal in `tests/campaign.js` |

Check three views in Chrome. On the [map](docs/map-en.jpg), find the island with the balloon. At the gate, check that the prompt matches the number on the door. In [Sky Gardens](docs/stage-1.jpg), look for the pilot, first medal, path and windmill. Collect all ten medals and enter the portal to reach Number Express.

## From concept to playable stage

1. **Production** describes the child's goal, gives a sample puzzle and defines success and recovery. Assign a module owner and a tester.
2. **Design** agrees on touch and keyboard input, difficulty, wording and narration. Each number choice should have a clear explanation.
3. **Engineering and art** build a playable section. The stage owns movement and scenery. Shared code handles progress, speech, pausing and transitions. Keep one active editor per module.
4. **Technical review** covers re-entry, resizing, repeated input, respawning and disposal of the previous scene.
5. **QA** records the stage, mode, language, viewport, controls, steps, expected result and actual result. The author fixes the defect and QA repeats the steps.
6. **The production lead** runs the full suite, inspects desktop and phone layouts, reports limitations and submits the release to the project owner.

## Stage acceptance checklist

- [ ] The map, instructions and playable stage describe the same adventure.
- [ ] All ten objectives are reachable in order. The portal advances the campaign exactly once.
- [ ] Wrong tracks and river channels allow retries. Equal monsters bounce. Larger monsters send the player to the last flag with three seconds of protection.
- [ ] Recovery preserves rescued animals and cannot award the same reward twice in one run.
- [ ] Check all 27 languages for missing text and audio. Keep instructions visible when speech is muted. In Arabic and Urdu, check right-to-left text alongside equations and directional controls.
- [ ] The stage is playable without a mouse. Four-digit signs remain readable on a phone.
- [ ] Follow the [verification steps](README.MD#verify-changes). The [local browser suite](http://127.0.0.1:8765/tests/smoke.html) reports `OK`. Check appearance and input separately in the running game.
