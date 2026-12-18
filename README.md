# World of Wanderers

An evolving, first-person, medieval 3D browser sandbox focused on emergent professions, trade, experimentation, and settlement life.

## Technology decision

**Three.js + WebGL for the client. No Unity.** The current prototype is a standalone HTML/JavaScript module loading Three.js from a CDN. Future development can introduce TypeScript, Vite, WebSockets, and a persistent authoritative backend without changing engines.

## Play the prototype

Open `prototype/index.html` through a local HTTP server (ES modules are best served over HTTP). From the repository root:

```bash
python3 -m http.server 8080
```

Then visit **http://localhost:8080/prototype/**. Internet access is currently needed to load Three.js from jsDelivr.

Controls: WASD move, mouse look, Shift sprint, E interact, C craft, I inventory, Esc unlock mouse. The Save button stores your traveler in browser localStorage.

## Current prototype features

- Perspective 3D camera, shadows, fog, lighting, procedural forests, rocks, river, paths, village buildings, farmland, workshop and marketplace.
- Moving villagers, proximity-based interactions, gathering timber and stone, crafting planks, trading, and a four-season clock.
- Browser-local save state, including local market stocks and species-aware timber inventory. No server or multiplayer persistence yet.
- Oak and pine are collected separately; workshops require the selected species. Existing local saves migrate their legacy wood to oak.
- Deterministic market simulation with stock-dependent prices, NPC production/consumption, and inventory-safe transactions.
- Material properties, craft quality and skill progression.

## Design principles

- **No classes:** capabilities arise from learned techniques, tools, material properties, and social relationships.
- **No fixed professions:** players combine operations into businesses and invent specialized goods.
- **Simulation before quests:** NPCs need food, shelter, warmth, tools, work, transport, and community.
- **Player agency:** villages grow through construction, trade, domestication, selective breeding, and experimentation.
- **Persistent causality:** seasons, harvests, resources, supply, demand, and decisions change the world.

## Tests

Requires Node.js 20 or newer. From the repository root:

```bash
node --test tests/*.test.mjs
```

Tests cover economy transactions, material quality and typed inventory. The tests have not been executed in a real browser in this session.

## Next milestones

1. Extract the single-file prototype into TypeScript modules and add automated browser tests.
2. Add terrain chunks, water shaders, terrain collision, animations, richer authored assets, audio, and performance profiling.
3. Build extensible material-property, crafting, workshop, inventory, and local market systems.
4. Add NPC schedules, needs, and settlement simulation.
5. Add animal ecology, domestication, heritable traits, and selective breeding.
6. Add authoritative multiplayer, accounts, persistence, transactions, ownership, and anti-cheat.

This is an early interactive prototype, not a finished AAA MMORPG. The game has not yet been visually playtested in an actual browser in this development session.
