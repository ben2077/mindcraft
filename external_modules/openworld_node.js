/**
 * OpenWorld local-node bridge for Mindcraft.
 *
 * Reads the same HUD contract as craft-mod:
 *   GET {baseUrl}/v1/hud  -> { balance, energy, energy_max, height }
 *
 * Options (settings.external_modules[].options or env):
 *   baseUrl  default http://127.0.0.1:8545
 *   (env OPENWORLD_NODE_URL overrides)
 *
 * Commands:
 *   !nodeGetHud()     — full snapshot JSON string
 *   !nodeGetBalance() — funds only
 *   !nodeGetEnergy()  — energy / energy_max
 *
 * This file is openworld-specific; the *loader* in src/ is generic for upstream PR.
 */

/**
 * @param {string} baseUrl
 * @param {string} path
 */
async function httpGetJson(baseUrl, path) {
    const url = `${baseUrl.replace(/\/$/, '')}${path}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 800);
    try {
        const res = await fetch(url, {
            method: 'GET',
            headers: { Accept: 'application/json' },
            signal: controller.signal,
        });
        if (!res.ok) {
            throw new Error(`HTTP ${res.status} from ${url}`);
        }
        return await res.json();
    } finally {
        clearTimeout(timer);
    }
}

function formatHud(snap) {
    return [
        `balance=${snap.balance}`,
        `energy=${snap.energy}/${snap.energy_max}`,
        `height=${snap.height}`,
    ].join(' ');
}

/** @param {import('../src/agent/commands/external_modules.js').ExternalModuleAPI} api */
export default async function register(api) {
    const baseUrl =
        process.env.OPENWORLD_NODE_URL ||
        api.options.baseUrl ||
        'http://127.0.0.1:8545';

    api.registerQuery({
        name: '!nodeGetHud',
        description:
            'Query the local OpenWorld node for funds, energy, and block height (GET /v1/hud). Use this for economic/state awareness.',
        perform: async () => {
            try {
                const snap = await httpGetJson(baseUrl, '/v1/hud');
                return `OpenWorld HUD (${baseUrl}): ${formatHud(snap)} | raw=${JSON.stringify(snap)}`;
            } catch (err) {
                return `OpenWorld node offline or error (${baseUrl}): ${err.message || err}. Start tools/mock-node-server or local-node.`;
            }
        },
    });

    api.registerQuery({
        name: '!nodeGetBalance',
        description: 'Query OpenWorld node funds/balance only.',
        perform: async () => {
            try {
                const snap = await httpGetJson(baseUrl, '/v1/hud');
                return `OpenWorld balance: ${snap.balance}`;
            } catch (err) {
                return `OpenWorld node error: ${err.message || err}`;
            }
        },
    });

    api.registerQuery({
        name: '!nodeGetEnergy',
        description: 'Query OpenWorld node energy and energy_max.',
        perform: async () => {
            try {
                const snap = await httpGetJson(baseUrl, '/v1/hud');
                return `OpenWorld energy: ${snap.energy} / ${snap.energy_max}`;
            } catch (err) {
                return `OpenWorld node error: ${err.message || err}`;
            }
        },
    });

    api.log(`openworld_node registered (!nodeGetHud, !nodeGetBalance, !nodeGetEnergy) baseUrl=${baseUrl}`);
}
