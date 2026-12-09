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

## Install into Paperclip (one-time)

The GitHub Actions deploy (`.github/workflows/deploy.yml`) only rebuilds the plugin. It does not install it,
because installing needs a board admin login and no admin token is stored in CI. Install it once by hand,
or again if the server is rebuilt or the plugin folder or ID changes.

Run on the Paperclip server (for example through an SSM session as root), because a local-path install reads
the folder from that machine's disk. On this setup the repo is at `/opt/pcdemo-src`:

```bash
export HOME=/root
cd /opt/pcdemo-src/paperclip-plugin && npm ci && npm run build

paperclipai auth login --instance-admin --no-browser   # prints an approval URL
```

Open the printed URL in a browser, replacing `localhost:3100` with the Paperclip address
(for example `https://172.19.12.92`), signed in as an admin, and click **Approve CLI access**. Then:

```bash
paperclipai plugin install /opt/pcdemo-src/paperclip-plugin --local
paperclipai plugin list
paperclipai plugin inspect minters.demo-home

paperclipai auth revoke-current    # remove the admin token from the server
paperclipai auth logout
```

Then refresh the dashboard. The widget also appears under Settings > Plugins.

## Updates

After the one-time install, a push to `main` runs the deploy workflow, which rebuilds `dist/` in
`/opt/pcdemo-src/paperclip-plugin`. Paperclip loads the plugin from that folder, so no reinstall is needed.
Run `paperclipai plugin install` again only if the plugin ID or folder changes.

## SDK version

`@paperclipai/plugin-sdk` is pinned in `package.json`. Keep it in line with the Paperclip server version
(`/api/health` reports it).
