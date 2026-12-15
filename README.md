# 3D-Cycling

## Clover Valley

Open **Clover Valley.html** in a browser with WebGL 2. The file contains the entire game and works offline.

Hold **W** to pedal around the lake. Gentle steering assistance follows the path when you are lined up with it. Use **A** or **D** to choose a fork, turn around, or head into the meadows. The map rotates with you. Your trip distance lasts for the current session, including returns to the start.

The valley moves from daylight through sunset into night and back. Press **M** for sound, then **T** at the trailhead and watch the sky above the lake. Selecting a time manually keeps it there. Use **T** again to switch back, or reload the page to resume the automatic cycle.

| Control | Action |
| --- | --- |
| W or ↑ | Pedal |
| A / D or ← / → | Steer |
| S, ↓ or Space | Brake |
| Drag | Look around |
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

Three.js and BufferGeometryUtils are included under the [MIT license](vendor/LICENSE). Nunito Sans is included under the [SIL Open Font License](vendor/Nunito-OFL.txt).
