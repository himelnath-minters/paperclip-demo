# Demo Home (Paperclip plugin)

Adds a "Demo Home" dashboard widget to Paperclip that shows the paperclip-demo home page tiles
and a button that calls the plugin worker.

## Build

```bash
npm install
npm run build      # writes dist/manifest.js, dist/worker.js, dist/ui/
npm run typecheck
```

`npm run dev` rebuilds on every change. While it runs, Paperclip reloads the plugin from `dist/`.

## Install into Paperclip

Run on the Paperclip server, because a local-path install reads the folder from that machine's disk:

```bash
paperclipai plugin install /absolute/path/to/paperclip-demo/paperclip-plugin
paperclipai plugin list
paperclipai plugin inspect minters.demo-home
```

Then refresh the dashboard. The widget also appears under Settings > Plugins.

## SDK version

`@paperclipai/plugin-sdk` is pinned in `package.json`. Keep it in line with the Paperclip server version
(`/api/health` reports it).
