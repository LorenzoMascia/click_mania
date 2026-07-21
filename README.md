# Click Mania — Neon Rush

A browser-based arcade game about speed, precision and combos. No framework and no build step: open the page and play.

<p align='center'>
  <img src='./assets/click-mania-home.png' alt='Click Mania Neon Rush home screen' width='1200'>
</p>

## Play

[Open the live version](https://lorenzomascia.github.io/click_mania/)

## Features

- Four modes: Classic, Sprint, Marathon and Endless
- Four difficulty levels
- Progressive combo multiplier up to x10
- Time, score and combo power-ups
- Levels with an increasingly smaller target
- Local Hall of Fame
- Bot Arena with persistent rank
- Web Audio API sound and haptic feedback
- Responsive layout, pointer controls and reduced-motion support
- Original cinematic background and power-up artwork

> Bot Arena is a local challenge against a simulated opponent. The Hall of Fame is stored in the browser and is not a global leaderboard.

## Run locally

No dependencies are required.

```bash
git clone https://github.com/LorenzoMascia/click_mania.git
cd click_mania
python -m http.server 8000
```

Then visit [http://localhost:8000](http://localhost:8000).

## Project structure

```text
click_mania/
├── assets/      # Background and game artwork
├── index.html   # Interface and screens
├── styles.css   # Design system, responsive layout and animations
└── script.js    # Gameplay, persistence and Bot Arena
```

## Privacy

Your name, preferences, records and rank remain in the device's `localStorage`. The game does not send data to external servers.

## Author

Created by [Lorenzo Mascia](https://github.com/LorenzoMascia).
