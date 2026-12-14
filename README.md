# Read Aloud

An Audible-style iPhone web app that reads your books aloud with voices that run on the phone itself.

**Open the app:** https://connradusmc.github.io/andygilbert-/

## Install on iPhone
1. Open the link above in Safari.
2. Tap Share → Add to Home Screen.
3. Open Read Aloud from the home screen. The first time, it downloads the voice (about 100 MB, once). After that it works offline.

## What it does
- Library of books with progress and covers; opens TXT, EPUB, PDF and HTML files.
- Player with 30-second skips, chapters, speed (0.75–3×) and a sleep timer.
- Lock-screen controls, and chapter audio you can save as MP3.
- 17 voices, including **Primary**, a deep, warm narrator voice made for this app.
- Pronunciation from misaki's dictionaries, the system the voices were trained on.

## Credits
- Voices: [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) (Apache 2.0), run with [kokoro-js](https://github.com/hexgrad/kokoro) and ONNX Runtime Web.
- Pronunciation: [misaki](https://github.com/hexgrad/misaki) (Apache 2.0), ported to JavaScript in `k/g2p.js`.
- MP3: lamejs. ZIP: JSZip. PDF: PDF.js.
