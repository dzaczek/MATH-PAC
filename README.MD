# MATH-PAC

A browser platformer for practising counting, addition and subtraction in 27 languages. Each stage has ten objectives and an exit portal. The 500 stages cover the numbers 1 through 5,000.

The game supports Polish, English, German, French, Hungarian, Croatian, Ukrainian, Swedish, Portuguese, Spanish, Italian, Serbian, Latvian, Finnish, Japanese, Korean, Simplified Chinese, Thai, Hindi, Marathi, Arabic, Russian, Bengali, Indonesian, Turkish, Vietnamese and Urdu. Arabic and Urdu use right-to-left text. Equations, track choices and movement controls keep their original order.

[Public game](https://math-pac.sysop.cat/)

[Organizacja pracy studia i odpowiedzialność zespołów](STUDIO.md)

![Sky Gardens and the winged medals](docs/podniebne-ogrody.jpg)

![Butterfly hunt on the sunflower terrace](docs/ogrod-slonecznikow.jpg)

![Ice Ridge village and the sled launch](docs/lodowy-grzbiet.jpg)

| Crystal Mine | Cloud Wings | Vine Jungle |
| --- | --- | --- |
| ![Mine galleries](docs/kopalnia.jpg) | ![Flight through the clouds](docs/skrzydla.jpg) | ![Treetop routes](docs/dzungla.jpg) |

| Star Trail | Coral Reef | Aare River Run |
| --- | --- | --- |
| ![Rocket approaching gate 51](docs/kosmos.jpg) | ![Submarine on the reef](docs/rafa.jpg) | ![Raft on the Aare](docs/aare.jpg) |

![Swiss Grand Tour from the balloon, with both lakes, coaster lines and ski slopes](docs/szwajcaria.jpg)

![Kayak at the start of the Danube route](docs/dunaj.jpg)

![Malbork Castle viewed from the market, with the drawbridge raised](docs/malbork.jpg)

## Run locally

From the repository root, start a static server.

```sh
python3 -m http.server 8765 --bind 127.0.0.1
```

Open [the game](http://127.0.0.1:8765/). The browser needs WebGL and access to Three.js on unpkg. Digits are drawn locally. All languages include MP3 recordings for numbers 1–500 and a retry message in `assets/sounds/`. The game loads each file when needed. Instructions, numbers 501–5,000 and missing recordings use browser speech synthesis. Available voices depend on the device.

To restore missing MP3 files, run `bash getsound.sh` with Node.js 22.12+ and curl installed. Pass language codes to limit downloads, for example `bash getsound.sh mr lv`. The script sends the number or localized retry text to Google Translate TTS. Existing files are preserved. Run `node tests/audio.mjs` to check the paths and MP3 headers for all languages.

## Play

Choose an island or enter a stage number. The map selects a different adventure for each stage. You can choose any of the 18 modes for a single stage at any number range. The portal returns you to the campaign. After the first 20 stages, each group of ten rotates the original ten modes. Progress markers light up at 3, 6 and 9 objectives. Flags and temporary effects last for the current run. Your browser saves the stage number and profile.

| First stage | Mode | Goal |
| --- | --- | --- |
| 1 | Adventure | Follow the winged medals across the Sky Gardens. Later stages include open islands and platform courses. |
| 2 | Train | Pick the only sign greater than the engine. |
| 3 | River | Solve three stories within ten, pick channels and steer through the rapids for up to 24 stars. |
| 4 | Monsters | Eat smaller creatures to grow. Equal numbers bounce. A larger creature sends you to the last flag with three seconds of protection. Blue pads are safe. |
| [6](http://127.0.0.1:8765/?stage=6) | Star Trail | Fly through numbered gates between planets. Steer around asteroids, hold Space to boost and solve a puzzle at the fifth gate. |
| [7](http://127.0.0.1:8765/?stage=7) | Coral Reef | Pilot the submarine through rings of pearls past fish and wrecks. Press Space or tap ◎ for a four-second sonar trail. |
| 8 | Climb | Jump up the mountain, then take the long slide down. |
| 9 | Race | Steer through numbered gates. If you miss a gate, steer into it to continue. |
| 10 | Castle | Follow the carpet and solve puzzles at the gates. |
| 12 | Ice | Steer a sled with sliding turns and ramps. |
| [13](https://math-pac.sysop.cat/?stage=13&v=26) | Crystal Mine | Follow the green dot through side tunnels. Solve two stories to activate the lifts. Walk onto the cart and raft. Steer left and right on the underground river. |
| [14](https://math-pac.sysop.cat/?stage=14&v=26) | Cloud Wings | Use the arrows to climb, dive and turn through ten hoops. Hold Space to boost. Press F to hover or resume. |
| [15](https://math-pac.sysop.cat/?stage=15&v=26) | Vine Jungle | Jump with Space or the touch button. Pick a branch with the arrows or hold jump alone to follow the numbers. |
| [16](http://127.0.0.1:8765/?stage=16) | Aare River Run | Paddle through an Alpine valley inspired by the Aare. Steer left or right around three islands, speed up with Up and slow down with Down. |
| [17](http://127.0.0.1:8765/?stage=17) | Swiss Grand Tour | Explore two lakes, the glacier, two castles, dairies and chocolate fountains. Use F at a station to board a coaster, ski or take the cable car. Elsewhere F flies you to the next number or portal. |
| [18](http://127.0.0.1:8765/?stage=18) | Kayaking the Danube | Paddle to Budapest. Choose a channel around each island and collect the numbered buoys. F gives a short boost. G stops or restarts the kayak. Solve one addition and one subtraction puzzle. |
| [19](http://127.0.0.1:8765/?stage=19) | Malbork Castle | Lower the drawbridge, push a crate onto a pressure plate, ring the bell in Gdanisko and find the underground treasury. Solve two arithmetic puzzles and step on the tiles in order of their dots. |
| [20](http://127.0.0.1:8765/?stage=20) | Toyland Express | Bounce up to the sofas, climb ladders and explore the rooms of a toy apartment. Fly through star hoops, reach the kitchen counter, ride the train and choose a track. |

In Toyland, use F to open or fold the butterfly wings. Fly with the arrows and hold jump to rise. Release near the number to line up with it. G takes you to the station. Press G again on the platform to ride. The star pads are trampolines, and you can land safely on the floor. Look for the wing and train pictures next to the key to press. The same picture beside the player is a touch button. Furniture uses simplified height grids with procedural colors and decoration.

In Malbork, walk with the arrow keys or press G to follow the falcon to the next goal. Steer to take control again. Press F at the winch, bell or stairs. Return from the vault to reach the portal in the upper courtyard. For an optional challenge, find the three shields marked on the map and jump for each with Space or the touch button. Collect all three to wear a crown for the rest of the stage.

Press G to pilot a balloon in Switzerland. Steer with the arrows, hold Space to climb and speed up, and press G again to land. Walk into a lake to launch a boat. The map shows the two coaster routes and the next goal. Each coaster runs between four stations. Press F again at a stop to keep going or during a ride to get off safely. On the slopes, steer through the gold rings and jump with Space.

On Star Trail and Coral Reef, press an arrow key to start cruising. Use the arrows to change altitude and steer left or right. F starts or stops the engine. G reverses toward the previous number. The vehicle brakes if you miss a gate. Line up with the number to move forward again.

The narrator reads arithmetic questions slowly, pauses between sentences and repeats each unanswered question once after 3.2 seconds. Press Repeat to hear it again.

The default mode allows retries. On collection routes, the optional challenge starts with five hearts and costs a heart for a wrong pickup. Monsters on a manually selected stage 1 start at size 1 so that 0 is edible. The ten growth steps end at 11.

* [Sky Gardens](http://127.0.0.1:8765/?stage=1) introduces the controls. Hold Up or W to follow the ten medals to the portal. Turn left for the sunflower terraces or right for the crystal gardens. The map shows 22 islands and 30 two-way paths. Walk onto the flowers to bounce between terraces. A fall returns you to the last island with your finds intact.
* Find four butterflies in any order to unlock free flight for this visit. Press F or tap Fly, steer with the arrows and press F again to land inside the yellow ring. Press G or tap To numbers to return to the last medal. The butterfly hunt is optional.
* [Treasure River](http://127.0.0.1:8765/?stage=3) has three locks. The narrator pauses between sentences and repeats the whole story after a mistake. Tap the objective to listen again. On the seven open stretches, steer left and right for stars. The boat jumps over waves automatically.
* [Ice Ridge](http://127.0.0.1:8765/?stage=5) starts in a snowy village under the aurora. Follow the turquoise trail to 41 and keep moving forward for a sled ride over the train. Walk into the valley, take the four-stop gondola, or use the spring to reach the ice castle. Free the penguin at 45, reach the observatory and ride the spiral to 47. Look for 48 at Crystal Lake and 49 on the way back to the rink. Jump over rolling snowballs for three optional snowflakes before collecting 50. The portal opens opposite the rink.
* Press F at a platform to board. At the village rocket, F starts a local flight and G enters orbit. Use left and right to orbit and up and down to line up with eight crystals. Press F to return to the island and F again to land. You can also finish the entire route on foot.
* To revisit the original waterside railway, select Adventure on stage 12. Try the ferry by the windmill, the summit lift and the rainbow slide.
* The railway stops at four stations. The first boarding opens a counting puzzle. Choose the short blue track or the elevated gold track. Request a stop during the ride or step off at a station.
* A rocket on an open island can land anywhere on that island. Select Rocket on the map to fly for one stage.
* **Number Express** is the default route for stages 2 and 11. Select Train on any island for a single train stage. Stage 1 starts at 0. Each fork splits into two, three or four tracks. The chosen track runs 90–102 metres to the next junction through a mountain tunnel, under the sea or across a canyon or jungle bridge. Choose the only number greater than the engine’s by tapping a sign or pressing 1–4 from left to right. Left and right arrows pick directly on two tracks. On wider forks use the arrows to focus a sign and Enter to confirm. Mistakes cost no hearts. The train stops at each fork until you choose correctly.
* The map remembers the current stage. The house stores unlocked companions, rescued animals and decorations. Progress is stored locally in the browser.

| Control | Action |
| --- | --- |
| WASD or arrow keys | Walk or steer |
| 1–4 | Choose a track or river channel from left to right |
| Space or ⤒ | Jump, hold to glide or swim, boost during flight |
| F or the action button | Use the nearby vehicle, disembark or land |
| G | Switch tracks while stopped on the train or enter orbit at the Ice Ridge rocket |
| Q and E, drag | Rotate the view in platform and open worlds |
| Wheel or pinch | Zoom |
| H | Toggle guidance |
| Escape or Ⅱ | Pause, return to the last safe point, change voice settings or go to the map |

## Code guide

| Area | Files |
| --- | --- |
| Stage selection, number ranges and previews | `stages.js`, `land-layout.js`, `atlas.js` |
| Session, character, controls and navigation | `game.js`, `hero.js`, `controls.js`, `navigation.js`, `camera.js` |
| Mine, flight and jungle | `expedition.js`, `mine.js`, `cloud-flight.js`, `jungle.js` |
| Sky Gardens | `sky-course.js`, `sky-route.js`, `sky-art.js`, `sky-gardens.js`, `sky-horizon.js`, `sky-landmarks.js`, `sky-crossings.js`, `sky-pilot.js`, `sky-ui.css` |
| Platform worlds and crossings | `worlds.js`, `course.js`, `landscape.js`, `expeditions.js`, `airways.js`, `journeys.js`, `speedways.js` |
| Ice Ridge | `ridge-course.js`, `ridge-valley.js`, `ridge-view.js`, `ridge-gondola.js`, `ridge-park.js`, `ridge-landmarks.js`, `ridge-village.js`, `ridge-crags.js`, `ridge-sky.js`, `ridge-ui.css` |
| Open worlds and vehicles | `open-land.js`, `glacier.js`, `ridge-orbit.js`, `land-rides.js`, `railway-loop.js` |
| Number Express and comparison rules | `express.js`, `express-route.js`, `express-land.js`, `rail-logic.js` |
| Course registry and progress flags | `modes.js`, `checkpoints.js` |
| Swiss Grand Tour | `swiss.js`, `swiss-map.js`, `swiss-travel.js`, `swiss-land.js`, `swiss-towns.js`, `swiss-food.js`, `swiss-coaster.js`, `swiss-alpine.js` |
| Malbork Castle | `malbork.js`, `malbork-route.js`, `malbork-guide.js`, `malbork-land.js`, `malbork-middle.js`, `malbork-high.js`, `malbork-machines.js`, `malbork-vault.js` |
| Toyland Express | `tiny.js`, `tiny-room.js`, `tiny-shapes.js`, `toy-details.js`, `tiny-art.js`, `tiny-rail.js` |
| River and boat | `hungary.js`, `danube.js`, `aare.js`, `river.js`, `river-logic.js`, `river-land.js` |
| Monster arena | `monsters.js`, `monster-art.js` |
| Racing and sledding | `racer.js`, `racer-art.js` |
| Climbing and castle | `exploration.js`, `exploration-worlds.js` |
| Sound effects | `effects-audio.js` |
| 3D rocket and submarine | `voyage.js`, `rocket-course.js`, `submarine.js` |
| Puzzles, speech, profile and translations | `lessons.js`, `i18n.js`, `locales/` |
| Companions, pickups and victory animation | `animals.js`, `jewels.js`, `finale.js` |
| Browser UI | `index.html`, `map.css`, `play.css`, `adventure.css` |

The optional video reward integration is disabled by default. Its settings are in `game.js`.

## Verify changes

Run `node tests/locales.mjs` to check dictionary coverage, placeholders and river stories. Open [the browser test page](http://127.0.0.1:8765/tests/smoke.html) and wait for `OK`. The checks cover stage plans and translations, arithmetic, generated platform routes, walking through the open worlds, riding and switching tracks, shortcuts, recovery, rescues, rocket flight and portals.

For an input check on stage 1, collect the first medal, walk away, pause, and return to it. The counter should still show 1/10 and the next target should be 2. Try this with the keyboard and the on-screen controls.
