# OpenWorld fork notes

This directory is a **Mindcraft checkout with a thin pluggable extension surface** for OpenWorld.

## What we own

| Piece | Location | Upstream? |
|-------|----------|-----------|
| External module **loader** | `src/agent/commands/external_modules.js` | Yes — PR as generic feature |
| Dynamic `registerCommand` | `src/agent/commands/index.js` | Yes |
| Load on agent start | `src/agent/agent.js` | Yes |
| Example module | `external_modules/example_echo.js` | Yes |
| OpenWorld node tools | `external_modules/openworld_node.js` | No — stay with us |
| craft-mod HUD | `../craft-mod` | Separate |
| mock node | `../craft-mod/tools/mock-node-server` | Separate |

## Philosophy

- **Node / task / economy primitives** live outside Mindcraft (local-node or mock-node).
- Mindcraft only gets a **socket** (`external_modules`) and optional **provider** scripts.
- We do **not** maintain a full alternate Mindcraft product — only this small delta + providers.
- If upstream merges the loader: drop our fork delta, keep `openworld_node.js`.
- If not: tag this commit and reuse the tag.

## Suggested tag

```bash
git tag openworld-external-modules-v0.1
```

## Node version

Use **Node 20** (this repo has `.nvmrc`):

```bash
nvm install 20 && nvm use 20
npm install
```

Node 24+ often fails building native deps (`gl` / canvas). Mindcraft upstream also recommends 18/20 LTS.

## Quick path: agent + shared ledger with craft-mod

1. `python3 ../craft-mod/tools/mock-node-server/server.py`
2. Minecraft world open to LAN `:55916`
3. Configure `keys.json` from `keys.example.json`
4. `nvm use 20 && node main.js` (`external_modules` already includes openworld_node)
5. Optional: `../craft-mod` `./gradlew runClient` — human HUD reads the same `/v1/hud`

Same numbers → agent tools and human HUD share one mock ledger.

## Verified locally

```text
loadExternalModules → !echo, !nodeGetHud, !nodeGetBalance registered
!nodeGetHud → balance/energy/height from mock-node :8545
```
