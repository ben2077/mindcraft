/**
 * Minimal example external module (safe to include in an upstream PR).
 *
 * Registers:
 *   !echo("text")  — returns the text (query; no world side effects)
 */

/** @param {import('../src/agent/commands/external_modules.js').ExternalModuleAPI} api */
export default async function register(api) {
    api.registerQuery({
        name: '!echo',
        description: 'Echo a string back. Useful for testing external_modules loading.',
        params: {
            text: {
                type: 'string',
                description: 'Text to echo.',
            },
        },
        perform: async (_agent, text) => {
            return `echo: ${text}`;
        },
    });

    api.log('example_echo registered (!echo)');
}
