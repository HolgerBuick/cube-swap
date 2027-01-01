# Cube Swap

A transparent 3×3×3 cube puzzle in HTML + JavaScript (Three.js, bundled in `vendor/`), for phone, tablet and desktop.

**Play:** https://holgerbuick.github.io/cube-swap/

## Install ("download") and share
- **Android / Chrome / Edge:** tap **⬇ Install** at the top (or browser menu → *Install app*). The game then has its own icon and works offline.
- **iPhone / iPad:** in Safari tap *Share* → *Add to Home Screen* (the **⬇ Install** button explains this).
- **Share:** the **Share** button opens the phone's share menu with a link and a picture of the cube (on computers the link is copied).

## Play
- On the first start an interactive tour shows every gesture with animated fingers and waits until you have tried it. Open ⋯ → *How to play* to see it again (with a mouse the tour shows the mouse controls).
- 1 finger: rotate · tap two cubes: swap them.
- Hold 1 finger on the middle cube of a side (outer layer) or of an edge (middle layer) until the layer shimmers (it has come loose); where only two layers are left together, every cube holds its own layer. A finger on the seam between two cubes holds the layers on both sides. Then slide: the layer follows the finger in any direction and clicks in where it fits. Moving at once turns the cube as usual.
- 2 fingers anywhere: pinch = zoom · twist = roll · slide together = move, all at the same time.
- Quick 2-finger tap on two separated parts: join them · double-tap beside: pack together.
- Icons top left: ↩ undo (takes back any action), 💡 hint (shows wrong pieces and, with a piece selected, where it belongs), ▢ glass on/off, and the pattern picker. ⋯ top right: share, how to play, install. The preview (top right) shows the finished picture; tap it to hide it, tap the grey area to show it again.
- **Small cube 2×2×2** (⋯ → Ways to play): the same pictures in 8 pieces, for a quick round or for children. It works with every mode; records are kept apart, the puzzle of the day is always 3×3×3. A shared link carries the size.
- **Super Heavy mode** (⋯ menu): every little cube can also be turned inside itself, and some start turned the wrong way. Tap a cube, then drag over it: it turns by quarter turns and clicks into place. A drag that starts on the selected cube turns it (start anywhere else to turn the whole view). The ⟳ button shows which cubes are still turned wrong. Solved = right place *and* right orientation.
- **Rubik's Cube mode** (⋯ menu): the cube starts scrambled by layer turns, and only whole layers can be turned (drag across the cubes; start beside the cube to turn the view). Pieces carry their orientation, so the picture must be right in place *and* orientation. In both special modes the glass is kept on while a help is active.
- Level is set manually in the menu (stepper + "New puzzle"); a solved puzzle stays playable and can be scrambled again.
- Super Heavy: the touched point follows the finger like on a ball (circular finger paths keep turning the cube, a change of direction switches the axis).
- Motif picker: folders that unfold (categories). Views of the inside (only when looking, the puzzle has none; the three buttons stand together). Slice mode (every picture): the layers button toggles it, then a drag along the cube surface slides the picture through the cube, live (CT/MRI scans in their shader, surfaces with `js/slide.js`, moving pictures with `js/live.js`). The picture ends at the cube and does not come in again on the other side. Sphere mode (the third button): the picture is peeled from outside down to the surface of a ball, the slider sets its radius (up is big, `cutBall`); surfaces are shaded there like the ball. Own scan view (the last of the scan views): its values are changed with the button beside it in the list; only then two thumb circles, bottom left and right, set threshold and density, hue and colour (double tap on a circle: back to the start). "Done" keeps them, for every scan its own (`js/sticks.js`); leaving without it drops the change. Cut mode (the second button, on its own instead of slice mode): the screen plane cuts the picture, turning stays free and the slider on the side moves the cut (`cutZ` in the three shaders). Switching it on brings the cube back to the middle; a bright frame shows where the plane goes through the cube. A tap on nothing takes the mark away, except for a part asked for from outside; in the Konsole the mark is shared by all apps and stays until something else is chosen or "Unselect" is tapped. In the Konsole the real scans (CT, MRI, photographs) of a thing also come first, so the one that is shown first is a scan if there is one. The views of a scan are chosen from a list behind the eye button in the bar. The bars at the top and the thumb circles turn faint while they are not used (`fader` in `index.html`). Several pictures of one thing are offered like the parts: one button with arrows that unfolds the list. A reset button shows in the bottom bar as soon as something is slid or the cut moved. Surfaces are first put together from their pieces (`js/slidejoin.js`, in a background thread, ahead of time when there is nothing else to do; a note shows while somebody waits). Looking only (no puzzle), the glass view shows one outer cube instead of 27. In sphere mode a short tap on the ball changes between turning it (only the ball is seen, it turns about its own middle) and moving it (cube and circles of longitude and latitude are seen, a drag that starts on the ball moves it inside the cube, any other drag turns the cube; what lies outside the ball shows dimmed, `drawPicture`). Taps mark no part here. A hint explains this until the ball has been tapped once.
- Slice motifs (CT / MRI): every cell is a box whose faces show the real scan slices (3D texture, `tools/volume_to_grid.py` + `.github/workflows/scan-to-volume.yml`).
- Motifs: real landscapes (Matterhorn, Everest, Fuji; Crater Lake, Meteor Crater, Grand Canyon: Terrain Tiles on AWS, tools/heights.py, js/relief.js), the Stanford dragon (laser scan, Stanford 3D Scanning Repository), brain, skull and heart (Wikimedia Commons scans), CT abdomen, CT head and CT body surface, real colour photographs of the Visible Human and a micro-CT of an iguana (extracted from real CT volumes), and generated ones: pebbles, beads, crystals, large crystals, planet, forest, fish, town, and mathematical ones: 3D Hilbert curve (as a snake), knots and a classic 3x3x3 Rubik's Cube; plus connected scenes that run through the whole cube (js/scenes.js, js/scenes2.js): a garden with vegetables below the soil, fruit with visible flesh at the cuts, a Christmas village, a fun fair, musical instruments, Ancient Egypt, a farm, minimal surfaces, strange attractors, the Hopf fibration, a fractal tree, Kepler's nested solids, Voronoi foam, romanesco, seashells, a Klein bottle with Moebius bands, atomic orbitals, forest in four seasons, fish shoals, town, castle with a dragon, quartz crystals, space, octopus, sailing ship, steam train, clockwork, a Lego town, molecules, a coral reef, a block world, pipe works, a ski mountain with an ice cave, a Japanese garden, a living cell and a volcano island with dinosaurs. Moving pictures (js/living.js, js/live.js): a living sea, a marble run and moving planets; every small cube is a window into the moving scene, so what leaves one piece appears in the piece that belongs next to it. For the scan slice motifs the menu offers three views: solid slices, see-through with dark tissue clear, or see-through with bright tissue clear (a small ray-marching shader per cube). A tap on the background (outside the cubes) cycles the views (also with rainbow colours). Scan grids are 160³ (visible human: 128³ colour).

## Puzzles, records, language
- **Share** sends a link to the very same puzzle (`?p=motif.level.mode.seed.mix`, js/puzzle.js). ⋯ → *Puzzle of the day* is the same for everybody on one date.
- ⋯ → *Album*: every motif solved and its best stars, plus achievements (js/album.js). What there is to tell about a thing stands in the Library, under the same id („Read about it ›“); js/facts.js holds only captions: what a scan or a certain molecule shows, and the pictures that have no entry in the books. A new motif needs one of the two.
- ⋯ → *Puzzle from my photo* (js/photo.js): the picture is split by brightness into three planes. It stays on the device; such a puzzle cannot be shared by link.
- ⋯ → *Ways to play* and *Settings* are folders in the menu.
- ⋯ → *Duel for two*: take turns on one device; a swap that brings cubes home scores them and the player goes again. *Relax*: calm generated music, no clock or stars.
- After solving: stars (normal mode: 3 = no swap more than needed), time, new records and the days in a row for the daily puzzle.
- English and German (js/i18n.js): follows the device, switch in ⋯. A new text needs an entry there; `node tools/test.js` reports missing ones.

## Files
- `index.html` + `style.css` – game logic and input · `js/tour.js` (tutorial), `js/albumui.js` (album), `js/pwa.js` (offline, update, install), `js/volume.js` (CT/MRI shader) · `js/motifs.js` – motif generators (pebbles, Lego, plants …) · `js/consts.js` – shared sizes · `sw.js` + `manifest.webmanifest` + `icons/` – installable offline app
- `models/brain.bin` – reduced brain model · `tools/reduce_model.py` + `.github/workflows/reduce-model.yml` – reduce big STL models · `tools/volume_to_stl.py` + `.github/workflows/scan-to-model.yml` – turn CT/MRI volumes (NIfTI/DICOM) into models

Run locally: `python3 -m http.server` and open http://localhost:8000 · Test: `node tools/test.js` (needs Playwright)

## Puzzle from the real parts

A body model or a named CT / MRI scan can also be taken apart into the parts it knows and put together again, one part at a time, as in HumanMed (menu ⋯, or "Take apart" beside the list of the parts; `js/organ.js`, a screen of its own). With "Turned pieces" a short tap on the loose part switches between moving it and turning it with the thumb in all directions (said once, at the first touch); close to the right angle (about 50 degrees) it clicks straight. While it is turned, its place shows how it has to lie, and the ring turns green when it is close enough. Two fingers work as with the cube (pinch, twist, slide): on the loose part they zoom, turn and drag it alone (turning only with "Turned pieces"), elsewhere they zoom, lean and move the body, and the loose part stays as large as it is. Every scanned surface with named parts is offered, and every CT and MRI scan with names: its surfaces are made from the grid of the names when it is chosen (`js/gridmesh.js`). A CT or MRI scan also has the button "Scan view" there: the parts then show the scan itself, in the same views as outside, own settings included (`js/partscan.js`). The part in the hand is always shown in solid slices; the scan view chosen there is that of the body it goes into. The button "Put in" lets the part fly to its place. The buttons below are symbols.

The first button switches to **taking apart by hand**: the body lies there whole, every part can be pulled out, turned on its own (short tap, then the thumb) and put back. There is no faint shape of the whole then, neither while taking apart nor while putting together: a part catches when it lies to a neighbour (or to the piece a neighbour is in) as in the body; turned pieces of the body keep their turn, and the whole glides back to the middle when it is complete. All parts look the same, in solid slices unless another view is chosen. "Put in" brings the chosen (or next) part back, "Start over" all of them.

Nothing of the puzzle is saved yet. The puzzle button asks which of the two puzzles is meant, if the picture on the screen has real parts. While loading, a bar says how far it is, and the parts appear one after the other as they are worked out.

A marked part is coloured so that it stands out from how the scan is coloured at the moment (turquoise, yellow, pink or green; where the rest is colourful, it steps back towards grey): `js/markcolour.js`.

## Names of the parts

The game can be switched off (⋯ menu, or 🧩 below the picture): then a picture is whole from the start, nothing is mixed, flies in or is counted; `setViewing` in `index.html`. Inside the Konsole that is the default, on its own the game is. Each remembers its own choice.

Many pictures can name their parts (🏷 button, or a tap in slice mode): the body models, the living cell, the CT and MRI scans. `js/parts.js` is the one list of all parts; each has the id of its text in the Konsole.

- Body models (lungs, kidneys, eye, heart, brain, skull, digestion, rib cage, shoulder, hand, knee, foot, pelvis, neck, face): from HumanMed, `tools/from_humanmed.py`.
- 81 more models (organs, bones, muscles, vessels and nerves, molecules of life): all named in **`tools/bodies.txt`**, the one list to edit; `tools/bodies.py` turns it into `js/bodies.js` (menu, names, parts and links follow by themselves). The shapes, `models/*.body` (packed by `tools/meshfile.py`), come from
  - HumanMed / Z-Anatomy (CC BY-SA 4.0): `tools/from_humanmed.py`
  - [HuBMAP Human Reference Atlas](https://humanatlas.io/3d-reference-library) (CC BY 4.0): `tools/from_hra.py`
  - [Protein Data Bank](https://www.rcsb.org) (CC0), the entry is named below each picture: `tools/from_pdb.py`
- To look at, a body model stands upright in its true proportions; as a puzzle it is stretched and turned, so that few cubes are empty (`natural` in `js/scanmesh.js`).
- New pictures for the list: `tools/thumbs.js`, then `tools/sprite.py`.
- CT scans: `tools/label_ct.py` with TotalSegmentator (only its free tasks). The belly scan is Task03 Liver of the Medical Segmentation Decathlon (CC BY-SA 4.0). Chest, pelvis and lower spine are regions of the TotalSegmentator dataset (CC BY 4.0), whose parts come named: `tools/cut_totalseg.py` (ctchest: subject s0461, box `heart|lung_.*`, `--margin=8`, window -900..500; ctpelvis: s0461, `hip_.*|sacrum|urinary_bladder`, `--margin=12`, -160..240; ctspine: s0461, `vertebrae_L.|vertebrae_T1[012]`, `--margin=8 --x=85 --y=45,75`, -200..350), grid 160. The knee is the right knee of patient STS_043 of the Soft-tissue-Sarcoma collection (The Cancer Imaging Archive, CC BY 3.0): `tools/cut_knee.py` cuts it out and names the four bones (window -200..500).
- MRI scans: `tools/make_labels.py` with BrainChop.

The names in the scans (`models/*.lab`) were found automatically, not checked by a radiologist. Tests: `node tools/test.js` and `node tools/test_bricks.js`.

## Konsole

- Also an app inside the Konsole (github.com/HolgerBuick/baukasten): `js/baukasten.js`, mapping in `baukasten.json` (made by `node tools/links.js`); see CLAUDE.md.

## Drawing and offline storage

- The picture is only drawn when something changes. While things move the resolution drops automatically if the device is slow; at rest the picture is drawn once more in full resolution (and the see-through scans with more samples).
- `sw.js` keeps the program (`cube-swap-v…`) and the scans (`cube-swap-scans-…`) in separate caches, so an update does not download about 89 MB of scans again. The installed app fetches all scans by itself; in the browser they are kept as they are played, or all at once with ⋯ → *Save all pictures for offline*. When a file in `models/` is **replaced**, raise the number in `SCANS`; new files only need an entry in `MODELS`.

## Working out the pictures

- `js/genworker.js` runs the generators (`js/generate.js`) and the cutting of scanned surfaces (`js/scanmesh.js`) in a background thread. The page keeps the old puzzle until the new one is ready and shows a message with the progress; browsers without module workers do the same work on the page.
- While you play, the next puzzle is prepared in advance (not on devices with little memory or with data saving switched on).
- Because of the background thread the files in `js/` import three.js by its path, not through the import map.

## Mouse and keyboard

Ctrl (⌘) + drag only turns, whatever else a drag would do (as in HumanMed and Google Maps). Looking only, a thing stays upright while it turns (a twist of two fingers or q, e leans it, and it stays leaning), a marked part moves to the middle and everything turns about it; in the Konsole the other apps turn along (`drehe`, `gedreht`, js/baukasten.js).

Right-drag (or Shift + drag) on a cube pulls the layer of that side out; holding 2 or 1 takes only the row or the cube, a right-click puts the part back. Shift + arrow keys move the layer of the selected cube. Arrow keys turn, Q/E roll, +/- zoom, space packs, Z undoes, ? shows the whole list.

The pictures in the motif list are one file, `icons/motifs.webp`, in the order of `MOTIFS`. After adding a motif: serve the folder on port 8123, run `node tools/thumbs.js 0 1 newmotif` and `python3 tools/sprite.py` from the same folder; motifs without a new picture keep theirs. New motifs go to the end of `MOTIFS`, before `photo`.
