# PROJECT: OVERDRIVE — Prototype 0.1

Playable browser-based 3D hero-shooter prototype.

## Features
- Three.js 3D training arena with sci-fi structures and targets
- Three selectable hero classes: Vanguard (Tank), Pulse (Damage), Nova (Support)
- WASD movement, mouse look with pointer lock, sprint
- Energy pulse firing, target scoring, Q ability and E ultimate
- HUD, health, ammo, cooldowns, match timer
- Sensitivity, sound toggle and graphics toggle
- Express + Socket.IO server scaffold with basic player-state relay

## Run locally
1. Install Node.js 20 or newer.
2. Run `npm install`
3. Run `npm start`
4. Open `http://localhost:3000`

Three.js is loaded from jsDelivr, so an internet connection is required.

## Deploy on Render
- Create a Web Service connected to this repository.
- Runtime: Node
- Build command: `npm install`
- Start command: `npm start`
- No root directory.
- The service listens on `process.env.PORT`.

## Current scope
This is Phase 1: a playable single-player prototype plus a basic network relay scaffold. It is not yet a complete 5v5 game. Matchmaking, authoritative server simulation, full hero roster, full maps, persistence, voice chat and ranked mode are future phases.
