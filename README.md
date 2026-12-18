# World of Wanderers

A first-person medieval sandbox about creating livelihoods, communities, and new forms of production in a persistent living world.

## Design principles

- **No classes:** capabilities come from learned techniques, tools, material properties, and social relationships.
- **No fixed profession list:** players combine operations into businesses and invent specialized goods.
- **Simulation before quests:** NPCs need food, shelter, warmth, tools, work, transport, and community.
- **Player agency:** villages grow through construction, trade, animal domestication, selective breeding, and experimentation.
- **Persistent causality:** seasons, harvests, resources, supply, demand, and decisions change the world.
- **Coherent visuals:** handcrafted-feeling pixel-art environments with atmospheric lighting and layered ambience.

## First playable milestone

A browser-based, dependency-free first-person pixel-art exploration prototype with a procedural landscape, settlements, interactive gathering, simple crafting, trade, and seasonal simulation. This is a **prototype**, not yet a multiplayer MMORPG or AAA release.

## Long-term architecture

- **Client:** immersive first-person rendering and interaction, eventually a dedicated 3D engine.
- **Authoritative server:** persistent simulation ticks, player actions, ownership, permissions, inventories, and economy.
- **World model:** spatial chunks, ecological populations, soil/water/weather, settlement infrastructure, production networks.
- **Production graph:** composable material transformations and machine/tool constraints rather than a fixed recipe/profession tree.
- **Animal genetics:** heritable traits, population diversity, domestication, breeding, and husbandry trade-offs.
- **Economy:** local stock, transport costs, dynamic price discovery, contracts, player shops, NPC budgets.
- **Persistence:** event log plus snapshots; anti-duplication and transactional exchanges.

## Delivery sequence

1. Playable exploration and interaction loop.
2. Inventory, material properties, workshops, and local trade.
3. NPC schedules, needs, and settlement development.
4. Animal populations, domestication, and inheritance.
5. Authoritative multiplayer, persistent world, permissions, and security.
6. Content, performance, accessibility, playtesting, and polish.

The full scope requires iterative development, testing, and substantial original content; it cannot be responsibly represented as complete in an initial commit.
