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

A control room for running a fifth-edition campaign.

- **Sessions** switch from the top of every screen. The arrows (or the `[` and `]` keys) let you look at any session while your players stay where they are, and every section follows. Play one and the table moves to it. The session you leave keeps its scene, place, hour, mood and fight until you come back.
- **Every part has a short name.** S1P2 is session 1, part 2. The name sits beside the scene title, on the row of parts across Tonight, and on the journal, objects, letters, people, seeds, cues, story board and script. Select one to read that part or play from it, or type it into search. A scene you make up at the table takes the name of the one before it with a letter, like S1P2b, so nothing else is renumbered. Players never see these names.
- **Tonight** walks through the part you are playing, in the order you need it: the words to read, what only you know, the seeds to plant now, who is in it, what they could find, what can happen next, and its own pages of the script. Anything you meant to plant earlier waits under Don't forget. The setup steps leave the page once the story is moving, and the menu brings them back.
- **On a phone or tablet**, the clock at the bottom opens time, trackers and countdowns from any screen.
- **Players see** chooses what is on your players' screens: the scene, the world map, a battle map, a letter, an object or nothing. The same picture shows at the top of your own page, and Look closer opens it larger.
- **Cues** change light, weather, music and words together for one moment. The words show under the cue's own name, one button returns to the part you were playing, and the name never reaches the players.
- **Voices and Magic** open beside the page on a wide screen, so the words you are reading stay in view.
- **Journal** logs any event with its time, place, people and objects, and can share entries with the players.
- **Objects** are drawn, given to a hero or the party, used, passed on, and hold a truth you reveal when you like. Letters and handouts work the same way.
- **World** is a map with places, the people in them, quests, factions, and what they do while nobody is watching.
- **People** are painted portraits that sway, blink and speak. Players choose a face for their hero, and you can add your own artwork.
- **Your script**, if a campaign file holds one, is laid out where you need it: each scene, session, person, place, object and creature shows everything written about it.
- Also: initiative and monsters, a fogged battle map, 3D dice, a branching story board, cues, screen effects, music and sound.

Player views: `/dm/#player` is the big screen, `/dm/#me` is one player's own page with their pack, journal, dice and notes. Here they work in other windows of the same browser. On claude.ai the same files let players join from their own phones.

The campaign is saved in the browser; use Menu to save it to a file. On claude.ai it is also saved online: devices that are open together stay in step, each remembers what it last agreed on with the online copy so neither undoes the other, and a device that has never held the campaign waits for it before anything can be touched. Sessions has a button that starts the current session over after a practice run.

## Credits
- Voices: [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) (Apache 2.0), run with [kokoro-js](https://github.com/hexgrad/kokoro) and ONNX Runtime Web.
- Pronunciation: [misaki](https://github.com/hexgrad/misaki) (Apache 2.0), ported to JavaScript in `k/g2p.js`.
- Portraits in `dm/faces`: painted for this app with [FLUX.2 klein 4B](https://huggingface.co/black-forest-labs/FLUX.2-klein-4B) (Apache 2.0).
- MP3: lamejs. ZIP: JSZip. PDF: PDF.js.
- 3D dice: [three.js](https://threejs.org) (MIT). Monsters, conditions and rules: adapted from the [System Reference Documents 5.1 and 5.2](https://www.dndbeyond.com/srd) by Wizards of the Coast LLC, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/legalcode).
