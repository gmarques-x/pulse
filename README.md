# ✦ Pulse · Personal Browser Start Page

A zero-CDN, pure-monospace browser start page inspired by the `dotfiles` Zen Installer TUI (`bin/install-tui.py`) and the `home-lab` dashboard (`grove-map`), sharing the exact same three palettes:

- `everforest-dark` (default)
- `nord-dark`
- `everforest-light`

## Install & Wire into Google Chrome (macOS)

```bash
cd ~/Developer/pulse
./install.sh
```

What `./install.sh` sets up:

1. **Local background server (`com.gmarques.pulse` LaunchAgent)** — Serves Pulse on `http://127.0.0.1:8765/` at login via `bin/pulse-server.py` (stdlib Python 3, bound strictly to loopback, with `/api/health` and `/api/theme`).
2. **Google Chrome Homepage & Startup URL** — Writes `HomepageLocation`, `HomepageIsNewTabPage=false`, `ShowHomeButton=true`, and `RestoreOnStartup`/`RestoreOnStartupURLs` to `com.google.Chrome` defaults. Restart Chrome (`⌘Q` then reopen) to apply.
   - *Note on unmanaged Macs:* Modern Chrome may ignore local `defaults` homepage policies or display *"Managed by your organization"* (check `chrome://policy`). If so, run `./install.sh --skip-chrome` (or `./install.sh --uninstall` to remove the Chrome defaults) and paste `http://127.0.0.1:8765/` once in **Chrome Settings → Appearance → Show home button** and **On startup**.
3. **Optional New Tab override (`chrome-extension/`)** — Zero-permission Manifest V3 extension that opens Pulse on every `⌘T` New Tab (with an offline fallback if the server is stopped). Load it via `chrome://extensions` → **Developer mode** → **Load unpacked** → select `~/Developer/pulse/chrome-extension`.
4. **`dotfiles` bonding hooks** — Links `~/.config/dotfiles/theme.d/pulse-theme` (maps `dotfiles` `theme` changes to Pulse) and `~/.config/dotfiles/doctor.d/pulse` (checked by `dots-doctor`).

### Installer Options

```bash
./install.sh --plain              # Plain CLI output (skip Zen TUI)
./install.sh --port 8765          # Custom localhost port (default: 8765)
./install.sh --no-startup-urls    # Set Home button only, keep existing startup tabs
./install.sh --skip-chrome        # Install LaunchAgent & dotfiles hooks only
./install.sh --open               # Open Pulse in Chrome after install
./install.sh --uninstall          # Remove LaunchAgent, dotfiles hooks, and Pulse Chrome keys
```

## Preview Manually (No Install)

```bash
cd ~/Developer/pulse
python3 bin/pulse-server.py --port 8765 --verbose
```

Open `http://127.0.0.1:8765` (or pass `?theme=everforest-dark`, `?theme=nord-dark`, or `?theme=everforest-light`).

## Keyboard Shortcuts

- `/` — Focus feed filter / web search (press Enter to search Google, Esc to clear)
- `t` — Cycle themes (`everforest-dark` -> `nord-dark` -> `everforest-light`)
- `r` — Refresh feeds (with Braille sync spinner and dotfiles progress bar)
- `s` — Open Sources & Theme dialog (enable Live RSS sync, toggle outlets, change auto-refresh cadence)
- `1`..`9` — Jump directly to each desk section
