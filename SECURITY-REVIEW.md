# Supply-chain review of EnderRomantice/vue-grab (2026-12-18, cognicraft fork)

Reviewed at upstream HEAD (109 commits, 15 author identities, mostly the owner's two). Not a full audit; line-by-line read of `packages/vue-grab/src` (1,825 lines).

**Core (`packages/vue-grab`)**: no install scripts. Only network call was `modules/provider.ts` (POSTs the picked element and prompt to a configured endpoint). No eval, cookies, or storage. Reads `__vueParentComponent` (dev-only Vue internals) and `data-v-grab` attributes. One `innerHTML` use (toast) fed fixed strings; replaced by DOM calls.
**`packages/vue-grab-opencode`**: a local HTTP server that runs agent prompts and shells out (`exec` of `lsof`/`kill -9`/`taskkill`). Removed.
**Committed `dist/`**: built output checked into git, so published code need not match source. Removed; build from source.
**Upstream bugs**: `click` listener removed with the wrong capture flag; `keyHoldDuration` unused. Fixed or noted.
**Provenance**: the upstream npm name is `@ender_romantice/vue-grab` (1.4.1, ~175 dl/mo). The unscoped `vue-grab` on npm is an unrelated package.

## What this branch keeps
Hover overlay, hotkey (Cmd/Ctrl+C), copy of HTML ancestor path + Vue component chain + `data-v-grab` source location, optional Vite plugin. Everything agent-related (sessions, provider, opencode bridge, Ctrl+X prompt UI) is removed. The package is `private` until a name and publish decision is made.

## Hardening (2026-12-18)
- `init()` is a no-op outside a development build; `allowProduction` overrides it. Nothing starts on import any more.
- The Vite plugin has `apply: 'serve'`.
- The IIFE build (a script-tag form that invites production embedding) is removed.
