# §3 — Build and run

*[Index](README.md) · [← §2 Repository map](02-repository-map.md)*

---

## 3.1 Requirements

Node 26 or later, which is what `engines.node` in `package.json` asks for and the Node the release workflow builds on. That is the runtime of the tooling only: Electron 45 runs the main process on its own bundled Node 24. So `@types/node` follows the bundled Node's major rather than the tooling's, and the main and preload bundles target `node24`, which keeps the main process from reaching for an API the runtime it ships on does not have. Raise both together with Electron when it moves to a newer Node.

Three dependencies sit below their latest major on purpose, because something else in the tree does not accept it yet:

- **ESLint stays on 9**, with `@eslint/js` alongside it: `eslint-plugin-import` and `eslint-plugin-react` declare no support for ESLint 10.
- **TypeScript stays on 6.0**: typescript-eslint accepts nothing from 6.1 on.
- **`@types/node` stays on 24**, for the reason above.

Then:

```sh
npm install
```

## 3.2 The commands

```sh
npm run lint           # ESLint flat config
npm run typecheck      # tsc --noEmit
npm test               # Vitest, tests/ only
npm start              # the development loop
npm run start-packaged # build both bundles once, then electron-forge start
npm run build          # build-react + build-electron
npm run build-icons    # regenerate assets/icon.{icns,ico,png} from assets/icon.svg
npm run write-sample-ledger  # write dist/sample-ledger.spiccioli from §9 alone
npm run write-sample-imports # write dist/sample-imports/, one sample export per account and broker template
npm run write-sample-payslips # write dist/sample-payslips/, the documents the shipped payslip template reads
npm run package        # build both bundles and the unpacked application, without an installer
npm run make           # build the installers for the current platform
```

`npm run lint && npm run typecheck && npm test` is what has to pass before a change is done. **Every ESLint rule is a warning, so `npm run lint` exits 0 whatever it finds**: it passes when it reports no problem, and neither the `&&` above nor the release workflow stops on it.

## 3.3 Two bundles, two bundlers

The renderer and the Electron sources are different targets, so they are built by different tools.

| | Renderer | Main and preload |
| --- | --- | --- |
| Tool | Vite | esbuild |
| Entry | `index.html` → `src/index.tsx` | `src/main/Main.ts`, `src/main/preload/Preload.ts` |
| Output | `build/` | `dist/electron/` |
| Target | `chrome156` — the renderer only ever runs in the Chromium Electron bundles, so nothing is downlevelled for other browsers | `node24`, CommonJS |
| Config | `vite.config.mts` | `scripts/electron-bundle.js` |

`electron` and `electron-log` are external to the esbuild bundle: they are resolved at runtime rather than bundled in.

**One file is copied rather than bundled.** `pdfjs-dist` is bundled into `main.js`, but it loads its worker by importing `pdf.worker.mjs` beside it, an import esbuild cannot see. So `scripts/electron-bundle.js` copies that file into `dist/electron/`, for the one-shot build and the development loop alike. Without it, the first PDF imported fails.

Both configs resolve the `src/...` import prefix — Vite through an alias, esbuild through `tsconfig.json`. That is why an in-repository import is always absolute and never relative.

## 3.4 The development loop

`npm start` runs `scripts/dev.js`, which:

1. Starts a Vite development server for the renderer and reads back the URL it picked.
2. Starts a watching esbuild over the main and preload sources.
3. Spawns Electron with `SPICCIOLI_DEVELOPMENT_SERVER_URL` set to that URL, so the main process loads the renderer from the server instead of from disk.
4. Relaunches Electron on every successful rebuild of the Electron bundles. A build that failed leaves the running process alone: relaunching into a bundle that does not exist would only replace the error with a second one.

Editing a React source hot-reloads it in place. Editing `src/main` or `src/config` rebuilds and relaunches the window.

**The port is not fixed**, because the server picks it, which is why it is passed through the environment rather than written down anywhere.

`npm run start-packaged` is the other half of the picture: it builds both bundles once and starts the application the way a packaged one starts, loading `build/index.html` from disk. Use it to check anything that behaves differently when the renderer is not served, the menu bar drawn on Windows included ([§1.4](01-architecture.md#14-what-the-main-process-does-at-startup)).

## 3.5 The Content-Security-Policy, and why there are two

`index.html` ships a strict policy: `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'`. That is the policy the built page carries and the one a packaged run always uses.

The development server needs more than that — React Fast Refresh installs its runtime through an inline module script, and the hot update channel is a WebSocket back to the server — so `vite.config.mts` rewrites the meta tag **for the served page only**, through a plugin that applies on `serve` and never on `build`.

The plugin throws if it finds no policy to rewrite. The two policies live in different files, and nothing else would notice them drifting apart: failing loudly beats quietly serving a page the browser will block.

## 3.6 Packaging

`forge.config.js` describes the packaged application.

- **`asar: true`**, and the fuses plugin turns off `RunAsNode`, the `NODE_OPTIONS` variable and the CLI inspect arguments, turns on cookie encryption and ASAR integrity validation, and requires the app to load from the ASAR archive.
- **The identity** is `productName: "Spiccioli"` in `package.json` and `appBundleId: "io.github.simone3.spiccioli"` here. The bundle identifier cannot be changed lightly once the application is installed anywhere: macOS keeps permissions, window state and launch services entries under it, and a new one reads as a different application. The category is `public.app-category.finance`.
- **The macOS bundle is signed ad hoc**, through `osxSign`, because packaging invalidates the signature Electron ships with. It is not a paid signature, so macOS still blocks a downloaded copy until the user allows it. The hardened runtime stays off: with an ad hoc signature it keeps Electron's framework from loading, and the application crashes at launch. `codesign --verify --deep --strict` on the packaged `Spiccioli.app` says whether the signature holds.
- **The package holds what `ignore` names and nothing else**: `build/`, `dist/electron/`, `package.json`, `LICENSE` and the one module below. A file the application reads at run time from anywhere else has to be let in there. The icons are read from the repository at package time.
- **`node_modules` is excluded except for `electron-log`**, the one module external to the esbuild bundle that a packaged run resolves from there. Everything else is already inside the two bundles, so shipping it would be a second copy; `electron` resolves to the runtime's own module.
- **A dependency the bundlers cannot reach has to be named beside `electron-log`**, in `forge.config.js`, or a packaged run fails on a module a development run resolves. **What says whether one is reachable is the bundle itself**: a bare `require` in `dist/electron/main.js` or `dist/electron/preload.js` that is neither a Node built-in nor `electron` is a module the package has to carry.
- **Four makers**: Squirrel for Windows, ZIP for macOS, and deb and rpm for Linux. The Linux package names are lowercase by convention while the binary inside keeps the `productName` spelling.

## 3.7 Icons

`npm run build-icons` runs `scripts/build-icons.js` inside Electron and regenerates `icon.icns`, `icon.ico` and `icon.png` from `assets/icon.svg`.

It renders two tiles in one offscreen capture: a full-bleed one for Windows and Linux, which scale and mask the artwork themselves, and an inset one for macOS, which renders the artwork exactly as it is and therefore follows Apple's grid — an 824×824 body centered on a 1024×1024 canvas. The `.icns` step needs macOS, because it shells out to `iconutil`; the other two formats are written on any platform.

## 3.8 Releasing

A release is a `v<version>` tag. Pushing it starts `.github/workflows/release.yml`, which builds the installers on macOS, Windows and Linux runners in parallel, runs lint, typecheck and tests on each, and collects the artifacts into a **draft** GitHub release. Nothing is published until the draft is published by hand.

Two consequences:

- **A local `npm run make` never produces a whole release.** The Squirrel installer needs Windows and the deb and rpm packages need a Linux distribution's packaging tools, so no one machine can build all three.
- **The version is raised in the commit the tag is put on**, because `package.json`'s `version` is what the installers and the About item carry.

**The Linux installers are built on `ubuntu-24.04` and not on `ubuntu-latest`.** The rpm 6 of Ubuntu 26.04 builds each package in a folder of its own, where `electron-installer-redhat` 4.0.0 does not put the application's files, so the RPM maker fails there. The pin can go once a version of that package supports rpm 6.

The workflow can also be run by hand, which builds the installers and uploads them as workflow artifacts without creating a release. That is how it is tested without cutting a tag.

---

[← §2 Repository map](02-repository-map.md) · [§4 Framework layer →](04-framework.md)
