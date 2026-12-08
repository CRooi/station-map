# Station Map

Visualizer for Wolfx SeisJS.

![image](https://github.com/CRooi/station-map/blob/master/screenshots/main.png?raw=true)

## For Developers

Use Node.js 24 LTS and the pnpm version pinned in `package.json`. Install Rust stable and the [Tauri 2 prerequisites](https://v2.tauri.app/start/prerequisites/) for your operating system. The map requires a WebGL 2-capable system WebView.

```sh
pnpm install --frozen-lockfile --strict-peer-dependencies
```

### Dev

```sh
pnpm tauri dev -- --locked
```

### Build

```sh
pnpm tauri build -- --locked
```
