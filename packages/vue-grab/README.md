# vue-grab (cognicraft fork, element grabbing only)

Hover an element in a Vue 3 dev app, hold Cmd+C (Ctrl+C elsewhere), click. The copied text holds the element's tag, classes, CSS path, Vue component chain with file paths, and (with the Vite plugin) the template `file:line:col`.

**Development only.** `init()` does nothing, and warns, unless the build is a development build (`import.meta.env.DEV`, or `NODE_ENV !== 'production'` outside Vite). The Vite plugin has `apply: 'serve'`, so a build is never stamped. It makes no network requests.

```ts
// src/main.ts
if (import.meta.env.DEV) {
  void import('vue-grab-fork').then(({ init }) => init())
}
```

```ts
// vite.config.ts
import { vueGrabPlugin } from 'vue-grab-fork/vite'
export default defineConfig({ plugins: [vueGrabPlugin(), vue()] })
```

Options: `hotkey`, `highlightColor`, `labelTextColor`, `showTagHint`, `includeLocatorTag`, `filter`, `adapter`, `enabled`. `allowProduction: true` overrides the guard; leave it off.

Forked from EnderRomantice/vue-grab (MIT). See `SECURITY-REVIEW.md` for what was removed and why.
