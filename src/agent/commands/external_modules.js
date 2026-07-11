/**
 * External command modules — pluggable tools for Mindcraft.
 *
 * Designed so openworld (or anyone) can add tools without forking the core
 * command tables. Suitable as an upstream PR: generic loader + optional modules.
 *
 * Module contract:
 *   export default async function register(api) { ... }
 *   // or: export async function register(api) { ... }
 *
 * API:
 *   api.registerCommand(command)
 *   api.registerQuery(command)   // informational (default)
 *   api.registerAction(command)  // world-affecting / long-running intent
 *   api.log(...args)
 *   api.options                  // per-module options from settings
 *   api.settings                 // full agent settings object
 *
 * settings.js:
 *   external_modules: [
 *     "./external_modules/example_echo.js",
 *     { path: "./external_modules/openworld_node.js", options: { baseUrl: "http://127.0.0.1:8545" } }
 *   ]
 */

import path from 'path';
import { pathToFileURL } from 'url';
import settings from '../settings.js';
import { registerCommand } from './index.js';

let loaded = false;
const loadedPaths = [];

/**
 * @typedef {Object} ExternalModuleAPI
 * @property {(command: object) => object} registerCommand
 * @property {(command: object) => object} registerQuery
 * @property {(command: object) => object} registerAction
 * @property {(...args: any[]) => void} log
 * @property {object} options
 * @property {object} settings
 */

function normalizeSpec(spec) {
    if (typeof spec === 'string') {
        return { path: spec, options: {} };
    }
    if (spec && typeof spec === 'object' && typeof spec.path === 'string') {
        return { path: spec.path, options: spec.options || {} };
    }
    throw new Error(`Invalid external_modules entry: ${JSON.stringify(spec)}`);
}

function resolveModulePath(modulePath) {
    if (path.isAbsolute(modulePath)) {
        return modulePath;
    }
    // Resolve relative to process cwd (mindcraft project root when run via node main.js)
    return path.resolve(process.cwd(), modulePath);
}

/**
 * Build the API object passed into each external module.
 * @param {object} options
 * @returns {ExternalModuleAPI}
 */
export function createModuleAPI(options = {}) {
    return {
        registerCommand: (command) => registerCommand(command),
        registerQuery: (command) => registerCommand(command, { kind: 'query' }),
        registerAction: (command) => registerCommand(command, { kind: 'action' }),
        log: (...args) => console.log('[external_module]', ...args),
        options,
        settings,
    };
}

/**
 * Load and register all external modules listed in settings (or an explicit list).
 * Safe to call once; subsequent calls are no-ops unless force=true.
 *
 * @param {Array<string|object>|null} moduleSpecs
 * @param {{ force?: boolean }} opts
 */
export async function loadExternalModules(moduleSpecs = null, opts = {}) {
    const { force = false } = opts;
    if (loaded && !force) {
        return { loaded: loadedPaths.slice(), skipped: true };
    }

    const specs = moduleSpecs ?? settings.external_modules ?? [];
    if (!Array.isArray(specs) || specs.length === 0) {
        loaded = true;
        console.log('[external_modules] none configured (settings.external_modules)');
        return { loaded: [], skipped: false };
    }

    const results = [];
    for (const raw of specs) {
        const { path: modulePath, options } = normalizeSpec(raw);
        const abs = resolveModulePath(modulePath);
        const url = pathToFileURL(abs).href;
        console.log(`[external_modules] loading ${modulePath} -> ${abs}`);

        try {
            const mod = await import(url);
            const register = mod.default || mod.register;
            if (typeof register !== 'function') {
                throw new Error(
                    `Module must export default function or named export register(api); got keys: ${Object.keys(mod).join(', ')}`
                );
            }
            const api = createModuleAPI(options);
            await register(api);
            loadedPaths.push(abs);
            results.push({ path: abs, ok: true });
            console.log(`[external_modules] registered from ${modulePath}`);
        } catch (err) {
            console.error(`[external_modules] FAILED to load ${modulePath}:`, err.message || err);
            results.push({ path: abs, ok: false, error: String(err.message || err) });
            // Fail open for optional modules? Prefer fail-closed on misconfig when list is non-empty.
            throw err;
        }
    }

    loaded = true;
    return { loaded: loadedPaths.slice(), results, skipped: false };
}

export function getLoadedExternalModules() {
    return loadedPaths.slice();
}
