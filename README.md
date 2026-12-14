# THAW — The Aurora Crown

Choose **Christmas treasure hunt** to explore without a timer. Elf speaks English as you travel, enter buildings and unwrap presents. Find one gift inside each of 32 buildings and eight around the tree in Aurora Plaza. An unopened doorway has a golden marker. A green marker means you already opened its present. Collect all 40 to earn the Aurora Crown. Progress lasts for the current session. Reload to start over.

Choose **Thaw the town** for a separate ten-minute challenge. Hold E beside a frozen building for 1.2 seconds. Clear all four streets before sunrise. The hunt and interiors are available in the untimed mode.

| Control | Action |
|---|---|
| WASD or arrow keys | Move |
| Shift | Run |
| Mouse drag | Look around |
| Scroll | Adjust third-person distance |
| V | Switch between first and third person |
| E | Open doors and presents, or thaw buildings in timed mode |
| P | Toggle interface |
| Sound icon | Mute or restore game audio |
| Touch | Left joystick, right-side camera drag and on-screen actions |

## Run

Open the standalone THAW-Muse.html in Chrome or Edge. For this source folder, start a local server with `python -m http.server 8000` (Windows users can use `py -m http.server 8000`) and visit http://localhost:8000. Use a WebGL-enabled browser.

## Implementation

The original five GLBs remain unchanged. The 32 addresses share four themed rooms with a short transition behind the hinged doors. Room and gift state are tracked separately. Updates to the elf are applied at runtime in performance.js and are specific to elf.glb. Dialogue uses 58 English audio clips synthesized with Pocket TTS using the supplied Muse reference. The original reference recording and the synthesis model are not included. Mouth motion uses audio energy and frequency analysis. The speech portrait uses a second 3D camera.

The original Three.js files retain their source license headers.
