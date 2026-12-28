# Read Aloud

An Audible-style iPhone web app that reads your books aloud with voices that run on the phone itself.

**Open the app:** https://connradusmc.github.io/andygilbert-/

## Install on iPhone
1. Open the link above in Safari.
2. Tap Share → Add to Home Screen.
3. Open Read Aloud from the home screen. The first time, it downloads the voice (about 80 MB, once). After that it works offline.

## What it does
- Library of books with progress and covers; opens TXT, EPUB, PDF and HTML files.
- Player with 30-second skips, chapters, speed (0.75–3×) and a sleep timer.
- Lock-screen controls, and chapter audio you can save as MP3.
- 17 voices, including **Primary**, a deep, warm narrator voice made for this app.
- Pronunciation from misaki's dictionaries, the system the voices were trained on.

## Dungeon master HUD
**Open it:** https://connradusmc.github.io/andygilbert-/dm/

A control screen for running a fifth-edition campaign: a live painted scene with weather, music and effects, initiative and monsters, 3D dice, a branching story board, clocks and scheduled events, a cast with voices, a fogged battle map, and a separate player screen (`/dm/#player`). A campaign file can also bring its own sessions, script, creatures, handouts, painted maps and a log of planted clues. The campaign is saved in the browser; use Menu to save it to a file. On claude.ai the same files can also ask Claude for scenes and share the player screen live.

## Credits
- Voices: [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) (Apache 2.0), run with [kokoro-js](https://github.com/hexgrad/kokoro) and ONNX Runtime Web.
- Pronunciation: [misaki](https://github.com/hexgrad/misaki) (Apache 2.0), ported to JavaScript in `k/g2p.js`.
- MP3: lamejs. ZIP: JSZip. PDF: PDF.js.
- 3D dice: [three.js](https://threejs.org) (MIT). Monsters, conditions and rules: adapted from the [System Reference Documents 5.1 and 5.2](https://www.dndbeyond.com/srd) by Wizards of the Coast LLC, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/legalcode).
