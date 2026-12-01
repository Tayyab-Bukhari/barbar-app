# Theme
Single source of visual values. Full guide: `docs/06-design-system.md`.

- Read through `useTheme()` in components; static `spacing`/`radius` may be imported in `StyleSheet`.
- `palette` stays private. Add a semantic token in `colors.ts`, not a raw hex in a screen.
- A new text/background pair goes into `__tests__/contrast.test.ts`.
- Light theme only in v1.
