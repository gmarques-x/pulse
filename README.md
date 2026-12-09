# ✦ Pulse · Personal Browser Start Page

A zero-CDN, pure-monospace browser start page inspired by the `dotfiles` Zen Installer TUI (`bin/install-tui.py`) and the `home-lab` dashboard (`grove-map`), sharing the exact same three palettes:

- `everforest-dark` (default)
- `nord-dark`
- `everforest-light`

## Preview Locally

```bash
cd ~/Developer/pulse
python3 -m http.server 8765
```

Open `http://localhost:8765` (or pass `?theme=everforest-dark`, `?theme=nord-dark`, or `?theme=everforest-light`).

## Keyboard Shortcuts

- `/` — Focus feed filter / web search (press Enter to search Google, Esc to clear)
- `t` — Cycle themes (`everforest-dark` -> `nord-dark` -> `everforest-light`)
- `r` — Refresh feeds (with Braille sync spinner and dotfiles progress bar)
- `s` — Open Sources & Theme dialog (enable Live RSS sync, toggle outlets, change auto-refresh cadence)
- `1`..`9` — Jump directly to each desk section
