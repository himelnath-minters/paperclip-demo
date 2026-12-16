# paperclip-demo

A small demo used to test [Paperclip](https://github.com/paperclipai/paperclip) in a sandbox environment.
The repo has two parts that show the same "Home" page in two different ways, plus the automation that
deploys both to one EC2 instance.

| Part | Folder | What it is |
| --- | --- | --- |
| Home page | `src/`, `index.html` | A Vite + React web page with five tiles, served on port 80 of the demo instance |
| Paperclip plugin | `paperclip-plugin/` | A Paperclip plugin ("Demo Home") that shows the same tiles as a widget on the Paperclip dashboard |
| Agent skill | `skills/paperclip-plugin-development/` | A skill that teaches Paperclip agents how to change the plugin |
| Deploy workflow | `.github/workflows/deploy.yml` | Builds and ships the home page and the plugin on every push to `main` |

## Part 1: the home page

A static single-page app (React 18, built with Vite). `src/App.jsx` renders a "Home" heading and five tiles:
Tile One, Tile Two, Tile Three, Tile 4 and About Us. The tiles and buttons use an Apple-style "liquid glass"
look (translucent, blurred background with a soft highlight and shadow):

![Home page with liquid glass tiles](docs/screenshots/aie-30-liquid-glass-tiles.png)

```bash
npm install
npm run dev        # local dev server
npm run build      # writes dist/
```

### Single sign-on (Microsoft Entra ID)

The page signs the user in with MSAL (`@azure/msal-browser` + `@azure/msal-react`). It first tries silent SSO
(`ssoSilent`) using the existing Entra session, and falls back to a redirect sign-in.

1. In Entra ID, register an app with a **Single-page application** platform and add the redirect URI
   `http://localhost:3000` (and the URL where the page is served, e.g. the EC2 address).
2. Copy `.env.example` to `.env.local` and set `VITE_AAD_CLIENT_ID` (and `VITE_AAD_TENANT_ID`, or leave it as
   `organizations`).
3. `npm run dev`. These values are baked in at build time, so set them as env vars for deploy builds too.

On the demo instance the built `dist/` is copied to `/var/www/pcdemo/` and served over HTTP on port 3000 by nginx
(`deploy/pcdemo-3000.conf`, installed by the deploy workflow). Open port 3000 in the instance's security group, and
add `http://<instance-address>:3000` as a SPA redirect URI in the Entra app registration. The workflow reads the
repository variables `AAD_CLIENT_ID` and `AAD_TENANT_ID` for the build.

> MSAL needs a secure context. Browsers only allow it on `localhost` or HTTPS, so sign-in on a plain-HTTP
> `http://<ip>:3000` address fails with a `crypto_nonexistent` error. Put TLS in front (for example a certificate on
> nginx, or a load balancer) for the deployed page to sign in.

## Part 2: the Paperclip plugin

`paperclip-plugin/` is a separate npm package (`minters.demo-home`) with a manifest, a worker and a UI:

- **UI** (`src/ui/index.tsx`): a dashboard widget that draws the same five tiles, shows the worker's health,
  and has a "Ping worker" button.
- **Worker** (`src/worker.ts`): server-side code that answers the widget's `health` request and `ping` action.
- **Manifest** (`src/manifest.ts`): declares the plugin ID, the one capability it needs
  (`ui.dashboardWidget.register`) and the widget slot.

See [paperclip-plugin/README.md](paperclip-plugin/README.md) for build and install details.

> The tiles are defined twice: in `src/App.jsx` (web page) and in `TILES` in `paperclip-plugin/src/ui/index.tsx`
> (widget). A tile change has to be made in both places.

## How this is used in Paperclip

- **Project and workspace.** The Paperclip project `paperclip-demo` is linked to this GitHub repository.
  Agents (for example the Software Engineer) get a checkout of the repo, work on tasks (`AIE-nn`), and open
  pull requests that reference the task. Recent examples: adding tiles to the home page, and styling the
  plugin's "Ping worker" button.
- **The plugin.** Installed in the same Paperclip instance under Settings > Plugins, and shown as the
  "Demo Home" widget on the dashboard. Plugins are alpha, and plugin code runs as trusted code inside Paperclip.
- **The skill.** `skills/paperclip-plugin-development/SKILL.md` is imported as a skill source
  (Skills > Import from GitHub) and enabled for the Software Engineer agent. It tells the agent how to create or
  change a plugin, how to build and verify it, and that the install step needs a human.

## How it gets deployed

```
pull request -> merge to main -> GitHub Actions -> AWS (OIDC role) -> SSM command on the EC2 instance
```

On each push to `main` the workflow assumes an AWS IAM role through GitHub OIDC (no stored AWS keys) and runs
one SSM command on the instance that:

1. resets the server's checkout to `origin/main`,
2. builds the home page and syncs it to the folder served on port 80,
3. builds the plugin (`npm ci`, `npm run build`) and checks that `dist/manifest.js`, `dist/worker.js` and
   `dist/ui/index.js` exist.

Paperclip loads the plugin from that folder's `dist/`, so a rebuild updates it with no reinstall. The workflow
does **not** run `paperclipai plugin install`: that needs a board admin login, and no admin token is kept in CI.
Install once by hand, and again only if the plugin ID or folder changes (steps in the plugin README).

## Working on this repo

- `main` is protected: changes go through a pull request, and force pushes and deletion are blocked.
- Run `npm run build` in the root, and `npm run typecheck` and `npm run build` in `paperclip-plugin/`, before opening a PR.
- A merge to `main` deploys both parts. If the workflow fails, open the run under the Actions tab. The step
  "Run aws-actions/configure-aws-credentials" failing means the AWS role trust needs attention.
- Keep line endings as LF for files under `skills/`, or Paperclip cannot read the skill frontmatter.
