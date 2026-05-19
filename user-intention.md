# blsnkhole — React Native Game

## Concept
A black hole themed mobile game where players control a black hole that absorbs matter, grows stronger, and competes against other black holes. Physics-based gameplay with gravity mechanics.

## Core Gameplay
- Control a black hole that pulls in nearby objects
- Absorb matter to increase mass and gravitational pull
- Avoid bigger black holes (they can absorb you)
- Compete against AI black holes
- Galaxies, stars, planets as collectibles

## Features
1. **Single Player Campaign** — survive and grow
2. **AI Opponents** — competing black holes with behaviors
3. **Upgrade System** — enhance gravitational strength, size, speed
4. **Leaderboard** — global rankings
5. **Dark Visual Style** — space aesthetic with gravitational lensing effects

## Tech Stack
- React Native (Expo)
- Physics: Matter.js or custom gravity engine
- Storage: AsyncStorage for progress
- Backend: Firebase for leaderboards

## Milestones

### M1 — Core Mechanics
- [x] Expo project setup ✅
- [x] Black hole rendering with event horizon effect ✅
- [x] Gravity pull mechanics (tap to pull nearby objects) ✅
- [x] Basic collision/absorption logic ✅
- [x] Mass growth system ✅

### M2 — AI & Enemies
- [x] Game over when player is absorbed
- [x] AI black holes with basic behaviors (idle/hunting/fleeing)
- [x] AI pathfinding toward matter
- [x] Player vs AI absorption rules
- [x] Score tracking

### M3 — Progression
- [ ] Upgrade shop (mass, pull radius, speed)
- [ ] Level progression
- [ ] Persistent progress

### M4 — Polish
- [ ] Sound effects
- [ ] Particle effects
- [ ] Visual feedback (screen shake, absorption animation)
- [ ] Tutorial

### M5 — Multiplayer (Future)
- [ ] Real-time multiplayer
- [ ] Global leaderboard