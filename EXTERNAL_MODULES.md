# External modules (pluggable commands)

Mindcraft can load **external command modules** at agent startup. This is the extension point for OpenWorld (and anyone else) without rewriting core actions.

## Settings

In `settings.js`:

```js
"external_modules": [
  "./external_modules/example_echo.js",
  {
    "path": "./external_modules/openworld_node.js",
    "options": { "baseUrl": "http://127.0.0.1:8545" }
  }
]
```

- Empty array / omit → stock Mindcraft only.
- Paths resolve from **process cwd** (usually the mindcraft repo root).
- Per-module `options` are passed to the module as `api.options`.

## Module contract

```js
// my_module.js
export default async function register(api) {
  api.registerQuery({
    name: '!myTool',
    description: 'What the LLM should know.',
    params: {
      x: { type: 'int', description: '...' },  // optional
    },
    perform: async (agent, x) => {
      return `result ${x}`;
    },
  });

  // World-affecting / long-running style commands:
  api.registerAction({
    name: '!myAction',
    description: '...',
    perform: async (agent) => { /* ... */ return 'ok'; },
  });
}
```

Also accepted: `export async function register(api) { ... }`.

### API

| Method | Purpose |
|--------|---------|
| `api.registerCommand(cmd)` | Register with optional `cmd.kind` / options |
| `api.registerQuery(cmd)` | Informational command (default) |
| `api.registerAction(cmd)` | Marks name as an action for `isAction()` |
| `api.log(...)` | Prefixed console log |
| `api.options` | From settings entry |
| `api.settings` | Full agent settings |

Command object shape matches built-ins: `{ name, description, params?, perform }`.  
`name` may be `"echo"` or `"!echo"`.

## Built-in examples

| Module | Commands |
|--------|----------|
| `external_modules/example_echo.js` | `!echo("text")` |
| `external_modules/openworld_node.js` | `!nodeGetHud`, `!nodeGetBalance`, `!nodeGetEnergy` |

### OpenWorld + mock node

```bash
# terminal A (from openworld/craft-mod)
python3 tools/mock-node-server/server.py

# terminal B (from openworld/mindcraft)
npm install
# configure keys.json + LAN world on port 55916
node main.js
```

Ask the bot something like: “check openworld balance” — it should use `!nodeGetHud` / `!nodeGetBalance`.

Env override: `OPENWORLD_NODE_URL=http://127.0.0.1:9000`.

## Upstream PR strategy

**Good for upstream:**

- `src/agent/commands/external_modules.js`
- `registerCommand` / dynamic docs in `commands/index.js`
- load call in `agent.js`
- `example_echo.js` + this doc
- `settings.js` with `external_modules: []` by default

**Keep in OpenWorld fork / our repo:**

- `openworld_node.js` and any chain-specific tools
- default enabling of openworld modules in `settings.js` (upstream should default to `[]`)

If upstream rejects the PR, pin this tree as a **tag** (e.g. `openworld-external-modules-v0.1`) and depend on that tag from openworld projects.

## Security

External modules are **local trusted code** (same trust as editing Mindcraft). Do not load modules from untrusted paths. This is separate from `allow_insecure_coding` (LLM-generated code).
