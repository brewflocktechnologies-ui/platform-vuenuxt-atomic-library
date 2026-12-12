// expect: ds/no-theme-override
// file: vite.config.ts
export default { plugins: [ui({ ui: { button: { slots: { base: 'x' } } } })] }
