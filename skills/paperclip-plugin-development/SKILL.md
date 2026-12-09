---
name: paperclip-plugin-development
description: >
  Create or update a Paperclip plugin (manifest, worker, UI widget or page) in this
  repo's paperclip-plugin/ folder, build and verify it, and ship it through the
  GitHub deploy workflow. Use when asked to add, change, fix, or extend a Paperclip
  plugin, dashboard widget, plugin page, worker action, or plugin manifest.
---

# Paperclip Plugin Development

Use this skill to create a new Paperclip plugin or change an existing one. Plugins are
alpha: the runtime and SDK surface can change, so check the installed Paperclip version
before relying on anything below.

## What a plugin is

An npm package that extends a running Paperclip instance. Three parts:

- **Manifest** (`src/manifest.ts`): plugin id, version, display name, the capabilities it needs,
  entrypoints, and the UI slots it contributes.
- **Worker** (`src/worker.ts`): server-side code. It registers data handlers and actions that the UI
  calls, and may handle events and jobs. Host APIs are gated by manifest capabilities.
- **UI** (`src/ui/index.tsx`): React components rendered inside Paperclip (same-origin, not sandboxed).

Plugin code is trusted code running inside a live Paperclip instance. Keep changes small and
reviewable, never read or log secrets, and do not add capabilities the feature does not need.

## Where things are in this repo

```
paperclip-plugin/
  package.json            # paperclipPlugin field points at dist/ entrypoints; SDK version pinned here
  esbuild.config.mjs      # builds manifest, worker and ui via the SDK bundler presets
  tsconfig.json
  src/manifest.ts
  src/worker.ts
  src/ui/index.tsx
.github/workflows/deploy.yml   # on push to main: rebuilds the home page and the plugin on the server
```

The current plugin is `minters.demo-home`, a dashboard widget that shows the home page tiles and a
"Ping worker" button that calls a worker action. Use it as the reference when adding features.

## Workflow: change an existing plugin

1. Read `src/manifest.ts`, `src/worker.ts` and `src/ui/index.tsx` first.
2. Make the change. Rules:
   - Keep the plugin `id` and slot `id` values stable. Changing `id` creates a different plugin from
     the host's point of view and needs a manual reinstall.
   - The UI `exportName` in the manifest must match an exported component in `src/ui/index.tsx`.
   - Every host feature the worker uses must be listed in `capabilities`.
   - Bump `version` in the manifest and `package.json` for user-visible changes.
3. Verify from `paperclip-plugin/`:
   ```bash
   npm ci            # or npm install if package.json changed
   npm run typecheck
   npm run build     # must produce dist/manifest.js, dist/worker.js, dist/ui/index.js
   ```
   npm may warn that esbuild's postinstall script is blocked. The build still works; ignore it.
4. Commit and open a pull request or push per the repo's normal process. A push to `main` runs the
   deploy workflow, which rebuilds the plugin in `/opt/pcdemo-src/paperclip-plugin` on the server.
   Paperclip loads the plugin from that folder's `dist/`, so no reinstall is needed.
5. After deploy, confirm in the Paperclip UI (dashboard for widgets, Settings > Plugins for status).
   Do not claim it works in Paperclip until you have seen it there. A local build proves only that it compiles.

## Workflow: create a new plugin

Prefer adding a feature to the existing plugin. Create a separate plugin only when the feature is
unrelated, and ask the requester first because a new plugin needs a one-time human install.

1. Copy `paperclip-plugin/` to a sibling folder such as `paperclip-plugin-<name>/`, then change:
   package `name`, manifest `id` (reverse-DNS style, for example `minters.<name>`), `displayName`, `description`.
2. Add the new folder to the deploy workflow's build steps (copy the existing plugin steps).
3. Ask a human to run the one-time install (see "Install is human-only").

If the Paperclip source is available, `paperclipai plugin init @scope/name --output <dir>` scaffolds the
same structure, but it copies the SDK from a Paperclip checkout. This repo pins the SDK from npm instead.

## Minimal hello-world plugin

`src/manifest.ts`

```ts
import type { PaperclipPluginManifestV1 } from "@paperclipai/plugin-sdk";

const manifest: PaperclipPluginManifestV1 = {
  id: "minters.hello",
  apiVersion: 1,
  version: "0.1.0",
  displayName: "Hello",
  description: "Hello world dashboard widget.",
  author: "Minter Ellison",
  categories: ["ui"],
  capabilities: ["ui.dashboardWidget.register"],
  entrypoints: { worker: "./dist/worker.js", ui: "./dist/ui" },
  ui: {
    slots: [
      { type: "dashboardWidget", id: "hello-widget", displayName: "Hello", exportName: "HelloWidget" }
    ]
  }
};

export default manifest;
```

`src/worker.ts`

```ts
import { definePlugin, runWorker } from "@paperclipai/plugin-sdk";

const plugin = definePlugin({
  async setup(ctx) {
    ctx.data.register("health", async () => ({ status: "ok", checkedAt: new Date().toISOString() }));
    ctx.actions.register("ping", async () => ({ pong: true, at: new Date().toISOString() }));
  },
  async onHealth() {
    return { status: "ok", message: "Worker is running" };
  }
});

export default plugin;
runWorker(plugin, import.meta.url);
```

`src/ui/index.tsx`

```tsx
import { usePluginAction, usePluginData, type PluginWidgetProps } from "@paperclipai/plugin-sdk/ui";

export function HelloWidget(_props: PluginWidgetProps) {
  const { data, loading, error } = usePluginData<{ status: string }>("health");
  const ping = usePluginAction("ping");
  return (
    <section aria-label="Hello">
      <strong>Hello world</strong>
      <div>{loading ? "checking..." : error ? error.message : data?.status}</div>
      <button onClick={() => void ping()}>Ping worker</button>
    </section>
  );
}
```

`package.json` must contain the entrypoint map the host reads:

```json
"paperclipPlugin": { "manifest": "./dist/manifest.js", "worker": "./dist/worker.js", "ui": "./dist/ui/" }
```

## UI surfaces (slots) the host supports

Declare the matching capability for each slot you add. Slot types include: `dashboardWidget`, `page`
(set `routePath`, one lowercase slug, to get a route like `/<company>/<routePath>`), `settingsPage`,
`sidebar`, `routeSidebar`, `detailTab`, `taskDetailView`, `projectSidebarItem`, `globalToolbarButton`,
`toolbarButton`, `contextMenuItem`, `commentAnnotation`. Each slot has `type`, `id`, `displayName` and
`exportName`. Widget components receive `PluginWidgetProps` (including `context.companyId`).

UI hooks from `@paperclipai/plugin-sdk/ui`: `usePluginData`, `usePluginAction`, `usePluginStream`,
`usePluginToast`, `useHostContext`. Shared components (`MarkdownBlock`, `FileTree`, `IssuesList`,
`AssigneePicker`, `ProjectPicker`, `ManagedRoutinesList`) come from the same package. Prefer them over
importing host internals. The browser never touches the filesystem directly; go through the worker.

## Worker capabilities (examples)

The worker context offers config, events, jobs, http, secrets, state, entities, projects, issues, agents,
and logger, each behind a capability. Use `ctx.state.get/set` for plugin state and `ctx.logger` for logs.
Recurring business work should be a managed routine (declared in the manifest), not a hidden timer.
When unsure, read the current guide: `doc/plugins/PLUGIN_AUTHORING_GUIDE.md` in github.com/paperclipai/paperclip.

## SDK version must match the server

Pin `@paperclipai/plugin-sdk` in `package.json` to the version of the running Paperclip server
(`paperclipai --version` on the server prints it; it was `2026.1117.0` when this skill was written, which is
what the plugin uses). A newer SDK than the server can compile but fail at runtime. Check available versions
with `npm view @paperclipai/plugin-sdk versions`. After changing the pin, run `npm install` and commit both
`package.json` and `package-lock.json`.

## Install is human-only

`paperclipai plugin install` (and even `plugin list`) needs a board admin login. The deploy workflow therefore only
rebuilds; it does not install. A human must install once, or again if the plugin `id` or folder changes:

```bash
# on the Paperclip server, as root
export HOME=/root
paperclipai auth login --instance-admin --no-browser   # human opens the URL and approves
paperclipai plugin install /opt/pcdemo-src/paperclip-plugin --local
paperclipai plugin inspect <plugin-id>
paperclipai auth revoke-current && paperclipai auth logout
```

As an agent, never try to approve a login, create or store an admin token, or work around the 403
"Board access required". Stop and ask the requester to run the install.

## Definition of done

- `npm run typecheck` and `npm run build` pass in the plugin folder.
- Manifest `id`, slot `exportName` and capabilities are consistent with the code.
- Change is committed and pushed through the normal process, and the deploy workflow succeeded.
- You have seen the result in Paperclip, or you state clearly that you could not verify it there.
