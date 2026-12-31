# 3D-Cycling

## Clover Valley

Open **Clover Valley.html** in a browser with WebGL 2. The file contains the entire game and works offline.

Hold **W** to pedal around the lake. Gentle steering assistance follows the path when you are lined up with it. Use **A** or **D** to choose a fork, turn around, or head into the meadows. The map rotates with you. Your trip distance lasts for the current session, including returns to the start.

The valley moves from daylight through sunset into night and back. Press **M** for sound, then **T** at the trailhead and watch the sky above the lake. Selecting a time manually keeps it there. Use **T** again to switch back, or reload the page to resume the automatic cycle.

### Errands

Nine neighbors live around the valley, and they wave when you ride up. Poppy, at the cottage with green shutters near the first windmill, has the first request. Stop in the yard and press **E** or tap the prompt to talk. After that, up to three neighbors ask for help at the same time, so you choose where to go next. You can also keep exploring at any time.

- **Deliveries:** collect the items on the list in any order. They travel in your front basket until you hand them over.
- **Letters and flowers:** ride through them to collect them.
- **Lost animals:** search the circle on the map. The hint and the calls get stronger as you come closer.
- **Timed rides:** the hot pie and the lap of the lake pay a bonus if you beat the clock. You are paid without the bonus if you don't.

Grandma waits outside her yellow cottage in Sunrise Hills and takes everything out of your basket herself. Once you have helped everybody, the whole valley comes to her birthday. Then a new round begins. The pause menu lets you give up an errand and start it again later.

### Bike workshop

Errands pay clovers. Press **U** or tap the wrench to spend them on gears for a higher top speed, wheels for faster acceleration, tires for grass, and brakes for shorter stops and tighter turns. Each part has three upgrades that change how the bike looks and rides. Fully upgraded, it reaches 65 km/h on level ground instead of 43.

Clovers, upgrades and finished errands are saved in the browser when it allows storage. An errand in progress is not saved. Clear the site data to start over.

### Controls

| Control | Action |
| --- | --- |
| W or ↑ | Pedal |
| A / D or ← / → | Steer |
| S, ↓ or Space | Brake |
| Drag | Look around |
| E or on-screen prompt | Talk, pick up an item or hand over the order |
| U or wrench button | Open the bike workshop (1–4 buys a part) |
| C | Cycle through three camera positions |
| T or moon / sun button | Switch between night and day |
| M | Toggle ambience and riding sounds |
| B | Enable sound and ring the bell |
| H | Hide or show the display |
| Esc or P | Pause or resume |
| R | Return to the trailhead |

On a touchscreen, hold the on-screen arrows to steer, pedal and brake. Drag the scenery to look around.

## Development

Serve this directory with `python3 -m http.server 8000 --bind 127.0.0.1` and open [the local game](http://127.0.0.1:8000/) to work on the source modules. Run `python3 build.py` after edits to refresh the single-file edition. Neither step requires package installation.

Terrain, trees, roads, landmarks, the cyclist and atmospheric effects are generated in code. The fixed seed keeps the route layout consistent between rides.

Errands are plain data in `quests.js`. Each one names who asks, who receives, what they say and the reward, combined with `items` to pick up, a `gather` list to ride through or a `search` with hiding places. Give a building an ID in `world.js` and add a neighbor to use it as an address. `story.js` stages the conversations, `people.js` and `props.js` build the characters and items, and `workshop.js` holds prices and riding physics.

Run `node --test tests/*.test.mjs` with Node.js 24 to check the errand rules, the workshop and the approaches to every building and collectible.

Three.js and BufferGeometryUtils are included under the [MIT license](vendor/LICENSE). Nunito Sans is included under the [SIL Open Font License](vendor/Nunito-OFL.txt).
