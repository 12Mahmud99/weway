#!/bin/bash
# weway — Single-command full stack runner
# Usage: ./run-weway.sh

set -euo pipefail

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

log() { echo -e "${GREEN}[weway]${NC} $*"; }
warn() { echo -e "${YELLOW}[weway]${NC} $*"; }
err() { echo -e "${RED}[weway]${NC} $*" >&2; }

# --- Config ---
PROJECT_ROOT="/home/mea/weway"
MOBILE_DIR="$PROJECT_ROOT/mobile"
SERVER_DIR="$PROJECT_ROOT/Multi-User-Map/server"
DOCKER_DIR="$PROJECT_ROOT/Multi-User-Map"
ANDROID_HOME="$HOME/Android/Sdk"
JAVA_HOME="/usr/lib/jvm/java-17-openjdk-amd64"
NVM_DIR="$HOME/.nvm"
AVD_NAME="Pixel_8_Pro"
EMULATOR_RAM="2048"
METRO_PORT="8081"
SERVER_PORT="4000"

# --- Cleanup on exit ---
cleanup() {
    log "Shutting down..."
    pkill -f "expo start" 2>/dev/null || true
    pkill -f "tsx watch" 2>/dev/null || true
    pkill -f "emulator.*$AVD_NAME" 2>/dev/null || true
    # Don't kill docker - keep DB running
}
trap cleanup EXIT INT TERM

# --- Prerequisites ---
log "Checking prerequisites..."

# KVM
if [[ ! -c /dev/kvm ]] || [[ ! -r /dev/kvm ]] || [[ ! -w /dev/kvm ]]; then
    err "/dev/kvm not accessible. Run: sudo modprobe kvm_intel && sudo usermod -aG kvm \$USER && reboot"
    exit 1
fi

# NVM + Node 22
if [[ ! -s "$NVM_DIR/nvm.sh" ]]; then
    err "nvm not found. Install: curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.7/install.sh | bash"
    exit 1
fi
source "$NVM_DIR/nvm.sh"
nvm use 22 >/dev/null
log "Node: $(node --version)"

# Android SDK
if [[ ! -d "$ANDROID_HOME/platform-tools" ]]; then
    err "Android SDK not found at $ANDROID_HOME"
    exit 1
fi

# Mapbox token
if ! grep -q "^EXPO_PUBLIC_MAPBOX_TOKEN=pk\." "$MOBILE_DIR/.env" 2>/dev/null; then
    warn "Mapbox token not set in $MOBILE_DIR/.env"
    warn "Get one at https://account.mapbox.com/access-tokens/"
    warn "Add: EXPO_PUBLIC_MAPBOX_TOKEN=pk.your_token"
fi

export ANDROID_HOME
export JAVA_HOME
export PATH="$PATH:$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$JAVA_HOME/bin"

# --- Kill existing Metro/Server ---
lsof -ti:$METRO_PORT | xargs kill -9 2>/dev/null || true
lsof -ti:$SERVER_PORT | xargs kill -9 2>/dev/null || true

# --- Terminal 1: Backend (background) ---
log "Starting backend..."
cd "$DOCKER_DIR"
docker compose up -d
cd "$SERVER_DIR"
npm run dev > "$PROJECT_ROOT/server.log" 2>&1 &
SERVER_PID=$!
log "Server PID: $SERVER_PID (logs: $PROJECT_ROOT/server.log)"

# Wait for server
for i in {1..30}; do
    if curl -sf "http://localhost:$SERVER_PORT/api/health" >/dev/null 2>&1; then
        log "Server ready on :$SERVER_PORT"
        break
    fi
    sleep 1
done

# --- Terminal 2: Emulator (background) ---
log "Starting emulator..."
pkill -f "emulator.*$AVD_NAME" 2>/dev/null || true
sleep 2
cd "$PROJECT_ROOT"
~/Android/Sdk/emulator/emulator -avd "$AVD_NAME" \
    -no-window -no-audio -no-boot-anim \
    -gpu swiftshader_indirect -memory "$EMULATOR_RAM" -read-only \
    > "$PROJECT_ROOT/emulator.log" 2>&1 &
EMULATOR_PID=$!
log "Emulator PID: $EMULATOR_PID (logs: $PROJECT_ROOT/emulator.log)"

# Wait for emulator boot
log "Waiting for emulator boot..."
for i in {1..60}; do
    if adb devices | grep -q "emulator-5554.*device"; then
        log "Emulator ready"
        break
    fi
    sleep 2
done

# Extra wait for full boot completion
log "Waiting for boot completion..."
for i in {1..30}; do
    if adb shell getprop sys.boot_completed 2>/dev/null | grep -q "1"; then
        log "Boot completed"
        break
    fi
    sleep 2
done

# --- Ensure local.properties ---
echo "sdk.dir=$ANDROID_HOME" > "$MOBILE_DIR/android/local.properties"

# --- Terminal 3: Metro (background) ---
log "Starting Metro..."
cd "$MOBILE_DIR"
npx expo start --dev-client --port "$METRO_PORT" > "$PROJECT_ROOT/metro.log" 2>&1 &
METRO_PID=$!
log "Metro PID: $METRO_PID (logs: $PROJECT_ROOT/metro.log)"

# Wait for Metro
for i in {1..30}; do
    if curl -sf "http://localhost:$METRO_PORT" >/dev/null 2>&1; then
        log "Metro ready on :$METRO_PORT"
        break
    fi
    sleep 1
done

# --- Forward Metro port to emulator ---
log "Forwarding Metro port..."
adb reverse "tcp:$METRO_PORT" "tcp:$METRO_PORT"

# --- Install/Launch App ---
log "Installing app..."
if [[ -f "$MOBILE_DIR/android/app/build/outputs/apk/debug/app-debug.apk" ]]; then
    adb install -r "$MOBILE_DIR/android/app/build/outputs/apk/debug/app-debug.apk" >/dev/null
else
    warn "APK not found, building..."
    cd "$MOBILE_DIR"
    npx expo run:android --no-dev-client --no-bundler > "$PROJECT_ROOT/build.log" 2>&1
    adb install -r "$MOBILE_DIR/android/app/build/outputs/apk/debug/app-debug.apk" >/dev/null
fi

log "Launching app..."
adb shell monkey -p com.weway.weway -c android.intent.category.LAUNCHER 1 >/dev/null

# --- Summary ---
echo
log "=== weway is running ==="
echo "  Backend:  http://localhost:$SERVER_PORT (logs: tail -f $PROJECT_ROOT/server.log)"
echo "  Metro:    http://localhost:$METRO_PORT (logs: tail -f $PROJECT_ROOT/metro.log)"
echo "  Emulator: $AVD_NAME (logs: tail -f $PROJECT_ROOT/emulator.log)"
echo "  App:      com.weway.weway"
echo
log "Test flow:"
echo "  1. Sign up with @username + email"
echo "  2. Check server.log for verification link → click it"
echo "  3. Sign in (not sign up)"
echo "  4. Add friend by exact @username"
echo "  5. Map → Toggle 'Share Location'"
echo "  6. Call screen → start voice call"
echo
log "View logs in separate terminals:"
echo "  tail -f $PROJECT_ROOT/server.log"
echo "  tail -f $PROJECT_ROOT/metro.log"
echo "  tail -f $PROJECT_ROOT/emulator.log"
echo "  adb logcat | grep -i weway"
echo
log "Press Ctrl+C to stop all (except Docker)"

# Wait for user interrupt
wait $METRO_PID $SERVER_PID $EMULATOR_PID