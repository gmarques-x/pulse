#!/usr/bin/env bash
# Standalone installer for Pulse:
#   1. Starts a persistent localhost server via macOS LaunchAgent (127.0.0.1:8765)
#   2. Wires Google Chrome's homepage (and startup URL) to Pulse
#   3. Configures the bundled Manifest V3 New Tab extension URL
#   4. Links dotfiles theme.d and doctor.d hooks when present
set -euo pipefail

REPO_DIR="$(cd "$(dirname "$0")" && pwd)"
PORT="${PULSE_PORT:-8765}"
PLIST_LABEL="com.gmarques.pulse"
PLIST_PATH="$HOME/Library/LaunchAgents/${PLIST_LABEL}.plist"
CONFIG_HOME="${XDG_CONFIG_HOME:-$HOME/.config}"
STATE_HOME="${XDG_STATE_HOME:-$HOME/.local/state}"
CHROME_DOMAIN="com.google.Chrome"
DOTFILES_TUI="${DOTFILES_TUI:-$HOME/Developer/dotfiles/bin/install-tui.py}"

WORKER_FLAG=0
PLAIN_FLAG=0
NONINTERACTIVE="${PULSE_NONINTERACTIVE:-0}"
UNINSTALL_FLAG=0
SKIP_LAUNCHD="${PULSE_SKIP_LAUNCHD:-0}"
SKIP_CHROME="${PULSE_SKIP_CHROME:-0}"
SET_STARTUP_URLS=1
SET_NEWTAB_POLICY=0
OPEN_AFTER=0

PASS_ARGS=()

while [ "$#" -gt 0 ]; do
  case "$1" in
    --worker) WORKER_FLAG=1 ;;
    --plain) PLAIN_FLAG=1 ;;
    --non-interactive) NONINTERACTIVE=1; PLAIN_FLAG=1 ;;
    --uninstall) UNINSTALL_FLAG=1 ;;
    --skip-launchd) SKIP_LAUNCHD=1; PASS_ARGS+=("--skip-launchd") ;;
    --skip-chrome) SKIP_CHROME=1; PASS_ARGS+=("--skip-chrome") ;;
    --no-startup-urls) SET_STARTUP_URLS=0; PASS_ARGS+=("--no-startup-urls") ;;
    --new-tab-policy) SET_NEWTAB_POLICY=1; PASS_ARGS+=("--new-tab-policy") ;;
    --open) OPEN_AFTER=1; PASS_ARGS+=("--open") ;;
    --port)
      shift
      PORT="${1:-}"
      [ -n "$PORT" ] || { echo "Error: --port requires a port number" >&2; exit 1; }
      PASS_ARGS+=("--port" "$PORT")
      ;;
    -h|--help)
      cat <<'HELP'
Usage: ./install.sh [options]

Wires Pulse as a persistent local service (http://127.0.0.1:8765/), configures
Google Chrome's homepage & startup page, updates the bundled MV3 New Tab
extension, and links dotfiles theme.d / doctor.d hooks.

Options:
  --plain             Run without the full-screen Zen TUI
  --non-interactive   Skip interactive TUI/prompts and use defaults
  --port <N>          Localhost port (default: 8765, or $PULSE_PORT)
  --skip-launchd      Skip installing/loading the macOS LaunchAgent
  --skip-chrome       Skip writing Google Chrome homepage preferences
  --no-startup-urls   Set Chrome Homepage & Home button only (keep startup tabs)
  --new-tab-policy    Also set Chrome's NewTabPageLocation defaults key
  --open              Open Pulse in Google Chrome once healthy
  --uninstall         Remove LaunchAgent, dotfiles hooks, and Pulse Chrome keys
  -h, --help          Show this help message
HELP
      exit 0
      ;;
    *) echo "Unknown option: $1 (try --help)" >&2; exit 1 ;;
  esac
  shift
done

case "$PORT" in
  ''|*[!0-9]*) echo "Error: invalid port '$PORT' (expected 1024-65535)" >&2; exit 1 ;;
esac
if [ "$PORT" -lt 1024 ] || [ "$PORT" -gt 65535 ]; then
  echo "Error: port '$PORT' out of range (expected 1024-65535)" >&2
  exit 1
fi

PULSE_URL="http://127.0.0.1:${PORT}/"

# Auto-launch shared dotfiles Zen TUI when interactive and available
if [ "$WORKER_FLAG" = 0 ] && [ "$PLAIN_FLAG" = 0 ] && [ "$UNINSTALL_FLAG" = 0 ] \
   && [ -t 1 ] && [ -t 0 ] && [ -f "$DOTFILES_TUI" ] && command -v python3 >/dev/null 2>&1; then
  exec python3 "$DOTFILES_TUI" \
    --title "pulse" \
    --subtitle "Personal Browser Start Page" \
    --log-name "pulse" \
    --worker "$REPO_DIR/install.sh" \
    ${PASS_ARGS[@]+"${PASS_ARGS[@]}"}
fi

TUI_MODE=0
EVENT_FD="${TUI_EVENT_FD:-${DOTFILES_EVENT_FD:-}}"
REPLY_FD="${TUI_REPLY_FD:-${DOTFILES_REPLY_FD:-}}"
if [ "$WORKER_FLAG" = 1 ] && [ -n "$EVENT_FD" ] && [ -n "$REPLY_FD" ]; then
  TUI_MODE=1
fi

json_esc() {
  local s="$1"
  s="${s//\\/\\\\}"
  s="${s//\"/\\\"}"
  s="${s//$'\t'/\\t}"
  s="${s//$'\r'/\\r}"
  s="${s//$'\n'/\\n}"
  printf '%s' "$s"
}

emit() {
  [ "$TUI_MODE" = 1 ] || return 0
  eval "printf '%s\n' \"\$1\" >&$EVENT_FD"
}

MANUAL_TITLES=()
MANUAL_STEPS=()

add_manual() {
  local title="$1" step_text="$2" verify="${3:-}"
  MANUAL_TITLES+=("$title")
  MANUAL_STEPS+=("$step_text")
  if [ "$TUI_MODE" = 1 ]; then
    emit "{\"type\":\"manual_action\",\"title\":\"$(json_esc "$title")\",\"steps\":[\"$(json_esc "$step_text")\"],\"verify\":\"$(json_esc "$verify")\"}"
  fi
}

step_idx=-1
step() {
  step_idx=$((step_idx + 1))
  if [ "$TUI_MODE" = 1 ]; then
    emit "{\"type\":\"step\",\"index\":$step_idx,\"title\":\"$(json_esc "$1")\"}"
  else
    printf '\n==> %s\n' "$1"
  fi
}

task_start() { [ "$TUI_MODE" = 1 ] && emit "{\"type\":\"task_start\",\"name\":\"$(json_esc "$1")\"}" || printf '  • %s...\n' "$1"; }
task_done()  { [ "$TUI_MODE" = 1 ] && emit "{\"type\":\"task_done\",\"name\":\"$(json_esc "$1")\",\"note\":\"$(json_esc "${2:-}")\"}" || printf '  ✓ %s%s\n' "$1" "${2:+ ($2)}"; }
task_warn()  { [ "$TUI_MODE" = 1 ] && emit "{\"type\":\"task_warn\",\"name\":\"$(json_esc "$1")\",\"note\":\"$(json_esc "${2:-}")\"}" || printf '  ! %s%s\n' "$1" "${2:+ ($2)}"; }

# ---------------------------------------------------------------- Uninstall
if [ "$UNINSTALL_FLAG" = 1 ]; then
  printf '==> Uninstalling Pulse integrations\n'

  if [ -f "$PLIST_PATH" ]; then
    plist_port="$(/usr/libexec/PlistBuddy -c 'Print :EnvironmentVariables:PULSE_PORT' "$PLIST_PATH" 2>/dev/null || true)"
    if [ -n "$plist_port" ] && [ -z "${PULSE_PORT:-}" ]; then
      PORT="$plist_port"
      PULSE_URL="http://127.0.0.1:${PORT}/"
    fi
    launchctl bootout "gui/$(id -u)" "$PLIST_PATH" 2>/dev/null || true
    rm -f "$PLIST_PATH"
    printf '  ✓ Removed LaunchAgent %s\n' "$PLIST_LABEL"
  fi

  for link in \
    "$CONFIG_HOME/dotfiles/theme.d/pulse-theme" \
    "$CONFIG_HOME/dotfiles/doctor.d/pulse"; do
    if [ -L "$link" ]; then
      target="$(readlink "$link")"
      case "$target" in
        "$REPO_DIR"/*) rm -f "$link"; printf '  ✓ Removed %s\n' "$link" ;;
      esac
    fi
  done

  if command -v defaults >/dev/null 2>&1; then
    cur_hp="$(defaults read "$CHROME_DOMAIN" HomepageLocation 2>/dev/null || true)"
    if [ "$cur_hp" = "$PULSE_URL" ] || [ "$cur_hp" = "http://127.0.0.1:${PORT}" ]; then
      defaults delete "$CHROME_DOMAIN" HomepageLocation 2>/dev/null || true
      defaults delete "$CHROME_DOMAIN" HomepageIsNewTabPage 2>/dev/null || true
      defaults delete "$CHROME_DOMAIN" ShowHomeButton 2>/dev/null || true
      printf '  ✓ Cleared Pulse HomepageLocation from %s\n' "$CHROME_DOMAIN"
    fi

    cur_nt="$(defaults read "$CHROME_DOMAIN" NewTabPageLocation 2>/dev/null || true)"
    if [ "$cur_nt" = "$PULSE_URL" ] || [ "$cur_nt" = "http://127.0.0.1:${PORT}" ]; then
      defaults delete "$CHROME_DOMAIN" NewTabPageLocation 2>/dev/null || true
      printf '  ✓ Cleared Pulse NewTabPageLocation from %s\n' "$CHROME_DOMAIN"
    fi

    cur_startup="$(defaults read "$CHROME_DOMAIN" RestoreOnStartupURLs 2>/dev/null || true)"
    case "$cur_startup" in
      *"http://127.0.0.1:${PORT}"*)
        defaults delete "$CHROME_DOMAIN" RestoreOnStartup 2>/dev/null || true
        defaults delete "$CHROME_DOMAIN" RestoreOnStartupURLs 2>/dev/null || true
        printf '  ✓ Cleared Pulse startup URLs from %s\n' "$CHROME_DOMAIN"
        ;;
    esac
  fi

  printf '\nDone. Restart Google Chrome (Cmd+Q) if it was open.\n'
  exit 0
fi

if [ "$TUI_MODE" = 1 ]; then
  emit '{"type":"init","title":"pulse","subtitle":"Personal Browser Start Page","steps":["Runtime & Assets","Local Background Service","Google Chrome Homepage","Dotfiles Bonding Hooks"]}'
fi

# ---------------------------------------------------------------- 1. Runtime & Assets
step "Runtime & Assets"
task_start "Check Python 3 runtime"
PYTHON_BIN="$(command -v python3 || true)"
if [ -z "$PYTHON_BIN" ]; then
  task_warn "Check Python 3 runtime" "python3 not found in PATH"
  exit 1
fi
task_done "Check Python 3 runtime" "$("$PYTHON_BIN" --version 2>&1)"

task_start "Verify Pulse files & extension config"
for f in index.html styles.css app.js data.js bin/pulse-server.py; do
  if [ ! -f "$REPO_DIR/$f" ]; then
    task_warn "Verify Pulse files & extension config" "Missing $f"
    exit 1
  fi
done
chmod +x "$REPO_DIR/bin/pulse-server.py" "$REPO_DIR/bin/pulse-theme" "$REPO_DIR/bin/pulse-doctor"
mkdir -p "$REPO_DIR/chrome-extension"
cat > "$REPO_DIR/chrome-extension/config.json" <<JSONEOF
{
  "url": "${PULSE_URL}"
}
JSONEOF
task_done "Verify Pulse files & extension config" "$PULSE_URL"

# ---------------------------------------------------------------- 2. Local Background Service
step "Local Background Service"
if [ "$SKIP_LAUNCHD" = 1 ]; then
  task_done "LaunchAgent" "skipped (--skip-launchd)"
else
  task_start "Install & start LaunchAgent (127.0.0.1:${PORT})"
  mkdir -p "$HOME/Library/LaunchAgents" "$STATE_HOME/pulse"
  cat > "$PLIST_PATH" <<PLISTEOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>${PLIST_LABEL}</string>
  <key>ProgramArguments</key>
  <array>
    <string>${PYTHON_BIN}</string>
    <string>${REPO_DIR}/bin/pulse-server.py</string>
    <string>--port</string>
    <string>${PORT}</string>
  </array>
  <key>WorkingDirectory</key>
  <string>${REPO_DIR}</string>
  <key>EnvironmentVariables</key>
  <dict>
    <key>PULSE_PORT</key>
    <string>${PORT}</string>
  </dict>
  <key>RunAtLoad</key>
  <true/>
  <key>KeepAlive</key>
  <true/>
  <key>ThrottleInterval</key>
  <integer>5</integer>
  <key>LimitLoadToSessionType</key>
  <string>Aqua</string>
  <key>StandardOutPath</key>
  <string>${STATE_HOME}/pulse/stdout.log</string>
  <key>StandardErrorPath</key>
  <string>${STATE_HOME}/pulse/stderr.log</string>
</dict>
</plist>
PLISTEOF
  launchctl bootout "gui/$(id -u)" "$PLIST_PATH" 2>/dev/null || true
  launchctl enable "gui/$(id -u)/${PLIST_LABEL}" 2>/dev/null || true
  launchctl bootstrap "gui/$(id -u)" "$PLIST_PATH"

  healthy=0
  for _ in 1 2 3 4 5 6; do
    if curl -fsS --max-time 2 "http://127.0.0.1:${PORT}/api/health" >/dev/null 2>&1; then
      healthy=1
      break
    fi
    sleep 0.5
  done

  if [ "$healthy" = 1 ]; then
    task_done "Install & start LaunchAgent (127.0.0.1:${PORT})" "running"
  else
    task_warn "Install & start LaunchAgent (127.0.0.1:${PORT})" "check $STATE_HOME/pulse/stderr.log"
  fi
fi

# ---------------------------------------------------------------- 3. Google Chrome Homepage
step "Google Chrome Homepage"
if [ "$SKIP_CHROME" = 1 ]; then
  task_done "Google Chrome homepage" "skipped (--skip-chrome)"
else
  task_start "Check Google Chrome installation"
  if [ -d "/Applications/Google Chrome.app" ] || [ -d "$HOME/Applications/Google Chrome.app" ]; then
    task_done "Check Google Chrome installation" "found"
  else
    task_warn "Check Google Chrome installation" "Google Chrome.app not found in /Applications (writing defaults anyway)"
  fi

  task_start "Set Chrome homepage & Home button (${PULSE_URL})"
  defaults write "$CHROME_DOMAIN" HomepageLocation -string "$PULSE_URL"
  defaults write "$CHROME_DOMAIN" HomepageIsNewTabPage -bool false
  defaults write "$CHROME_DOMAIN" ShowHomeButton -bool true
  task_done "Set Chrome homepage & Home button (${PULSE_URL})" "HomepageLocation + ShowHomeButton"

  if [ "$SET_STARTUP_URLS" = 1 ]; then
    task_start "Set Chrome startup page (${PULSE_URL})"
    defaults write "$CHROME_DOMAIN" RestoreOnStartup -int 4
    defaults write "$CHROME_DOMAIN" RestoreOnStartupURLs -array "$PULSE_URL"
    task_done "Set Chrome startup page (${PULSE_URL})" "RestoreOnStartup=4"
  else
    task_done "Set Chrome startup page" "skipped (--no-startup-urls)"
  fi

  if [ "$SET_NEWTAB_POLICY" = 1 ]; then
    task_start "Set Chrome NewTabPageLocation policy"
    defaults write "$CHROME_DOMAIN" NewTabPageLocation -string "$PULSE_URL"
    task_done "Set Chrome NewTabPageLocation policy" "$PULSE_URL"
  fi

  if pgrep -x "Google Chrome" >/dev/null 2>&1; then
    add_manual "Restart Google Chrome" "Quit Google Chrome completely (Cmd+Q) and reopen it so HomepageLocation and startup settings reload. Note: on unmanaged Macs, if Chrome ignores local defaults (check chrome://policy), paste ${PULSE_URL} in Chrome Settings -> Appearance -> Show home button and On startup." "defaults read com.google.Chrome HomepageLocation"
  else
    add_manual "Verify Pulse in Google Chrome" "Open Google Chrome and click the Home button to confirm ${PULSE_URL} loads. On unmanaged Macs, if Chrome ignores local defaults (check chrome://policy), set ${PULSE_URL} once in Chrome Settings -> Appearance -> Show home button." "defaults read com.google.Chrome HomepageLocation"
  fi

  add_manual "Optional: open Pulse on every New Tab (Cmd+T)" "Open chrome://extensions -> enable Developer mode -> click 'Load unpacked' -> select ${REPO_DIR}/chrome-extension" "ls ${REPO_DIR}/chrome-extension/manifest.json"
fi

# ---------------------------------------------------------------- 4. Dotfiles Bonding Hooks
step "Dotfiles Bonding Hooks"
task_start "Register dotfiles theme.d & doctor.d hooks"
mkdir -p "$CONFIG_HOME/dotfiles/theme.d" "$CONFIG_HOME/dotfiles/doctor.d"
ln -sfn "$REPO_DIR/bin/pulse-theme" "$CONFIG_HOME/dotfiles/theme.d/pulse-theme"
ln -sfn "$REPO_DIR/bin/pulse-doctor" "$CONFIG_HOME/dotfiles/doctor.d/pulse"
task_done "Register dotfiles theme.d & doctor.d hooks" "theme.d + doctor.d"

if [ "$OPEN_AFTER" = 1 ] && [ -d "/Applications/Google Chrome.app" ]; then
  open -a "Google Chrome" "$PULSE_URL" >/dev/null 2>&1 || true
fi

if [ "$TUI_MODE" = 1 ]; then
  emit '{"type":"done","next":"pulse ready at '"$PULSE_URL"'"}'
else
  if [ "${#MANUAL_TITLES[@]}" -gt 0 ] 2>/dev/null; then
    printf '\n\033[1;33m┏━━ ▲ Manual Steps Remaining ━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓\033[0m\n'
    i=0
    while [ "$i" -lt "${#MANUAL_TITLES[@]}" ]; do
      printf '\033[33m┃\033[0m \033[1m%d. %s\033[0m\n' "$((i + 1))" "${MANUAL_TITLES[$i]}"
      printf '\033[33m┃\033[0m    • %s\n' "${MANUAL_STEPS[$i]}"
      i=$((i + 1))
    done
    printf '\033[1;33m┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛\033[0m\n'
  fi
  printf '\n✦ Pulse ready at %s\n' "$PULSE_URL"
fi
