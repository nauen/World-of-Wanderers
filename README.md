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

Controls: WASD move, mouse look, Shift sprint, E interact, C workshop, I inventory, V village overview, B wildlife and owned animals, L land registry and businesses, Esc close panels or unlock mouse. The Save button stores your traveler in browser localStorage.

## Current prototype features

- Perspective 3D camera, shadows, fog, lighting, procedural forests, rocks, continuous animated river, traversable timber bridge, distant mountain silhouettes, paths, village buildings, farmland, workshop and marketplace.
- Eight independent villagers with hunger, energy, adaptive work decisions, skill growth, hourly routines, visible routefinding and walk cycles. Their consumption, resource extraction, production and repairs change village stocks. Work output is simulated by the hourly model; visual travel follows the selected activity.
- A day/night cycle (150 real seconds per game day) and seasonal lighting and vegetation. Timber replenishes every third day; stone is finite. Village inventory, resident states, resource depletion and condition persist in the local save.
- Instanced trees, rocks and grass patches reduce draw calls while keeping separate resource state; gathered trees and rocks visibly shrink as their stock falls. Distinct oak and pine geometry and original procedural pixel-grass texture. Timber-framed buildings, gabled roofs, shutters, facial details, and articulated original animal models.
- Eight differently colored sheep and deer roam the village outskirts; approach and feed them grain in separate game hours to gain trust and domesticate them. Select compatible tame adults of the same species within eight metres to breed. Gestation and birth are simulated, and offspring inherit size, winter hardiness and coat color. Animal positions, traits, age, pregnancy and ownership persist. Population is capped at 32 for this prototype. Animals currently graze automatically and do not yet have offspring mortality or ownership across a network. Sheep can be sheared every 24 game hours once mature and domesticated; inherited size affects yield, hardiness and hunger affect quality, and coat color and parent animal ID remain attached to each wool unit.
- Explicit market buy/sell panel for wood, stone, planks, grain, wool and cloth; textile quality and provenance affect sale premiums. Village demand consumes cloth and processes some wool each game day.
- Three claimable 6×6 m plots (Flusswiese, Südwiese, Waldrand) cost six coins each. Name your business, build a visible loom or grain field from boards and stone, deposit supplies, pause or start production, and withdraw finished products. A loom turns two fleece units into one cloth in four game hours; the resulting quality, color and animal IDs persist. Fields require seed grain and grow in eight game hours outside winter. Storage is limited to 16 units per good. Facilities currently progress automatically without hiring workers; plots are predefined and ownership is local to the save.
- Individually recorded crafted items with quality and material; crafted planks may receive a quality bonus at sale.
- Browser-local save state, including local market stocks and species-aware timber inventory. No server or multiplayer persistence yet.
- Oak and pine are collected separately; workshops require the selected species. Existing local saves migrate their legacy wood to oak.
- Stock-dependent prices, NPC production/consumption and guarded inventory transactions. The market is a shared village store; NPCs do not yet have private inventories or budgets.
- Material properties, craft quality and skill progression.
- Original procedural Web Audio: wind, river, surface-dependent steps, bird chirps and interaction effects. The sound button toggles and remembers your preference. No external sound assets.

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

Tests cover economy transactions, material quality, typed inventory, item provenance, settlement decisions, resource regeneration, routefinding, animal domestication, mating, heredity, gestation, winter forage, wool harvesting, textile provenance, property claims, construction, inventory transfers, production cycles, original audio waveform generation, client syntax and animation scheduling. A local integration smoke test with real Three.js geometry and a mocked DOM/WebGL renderer also exercises the hourly simulation, NPC movement, crafting, trade, animal domestication and breeding, birth meshes, shearing, land purchase, construction, weaving, trade and saves. Run it with the pinned Three.js module downloaded locally (e.g. `curl -fsSL https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js -o three-check.mjs`, then `node scripts/smoke-client.mjs three-check.mjs`). This is not a real browser playtest.

## Next milestones

1. Extract more of the single-file prototype into TypeScript modules and extend the existing automated browser tests.
2. Add terrain chunks, water shaders, terrain collision, animations, richer authored assets, audio, and performance profiling.
3. Build extensible material-property, crafting, workshop, inventory, and local market systems.
4. Expand the existing NPC needs and schedules into personal households, budgets, spatial work and autonomous trading.
5. Extend animal ecology and selective breeding with land management, health, lifecycles, species-specific products and livestock markets.
6. Add authoritative multiplayer, accounts, persistence, transactions, ownership, and anti-cheat.

This is an early interactive prototype, not a finished AAA MMORPG. The prototype has been playtested in a real headless Chromium/WebGL session on GitHub Actions, with screenshots reviewed. Visual quality is still a stylized low-poly early prototype; terrain, assets, more sophisticated sound design, and multiplayer need substantial work.

## Browser playtest

GitHub Actions also installs Chromium, launches the real Three.js prototype and checks the start screen, village overview, inventory, wildlife overview, animal interaction, shearing, land acquisition, construction, weaving, audio controls, bridge traversal and save/reload flow. The job uploads screenshots as the `browser-playtest` artifact. Browser execution is separate from the Node-only tests; local browser installation is required to run it outside CI.
