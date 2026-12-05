#!/bin/bash
set -e

export NVM_DIR="$HOME/.nvm"
[ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"
nvm use 22

export ANDROID_HOME=~/Android/Sdk
export PATH=$PATH:$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator
export JAVA_HOME=/usr/lib/jvm/java-17-openjdk-amd64
export PATH=$PATH:$JAVA_HOME/bin

echo "=== Starting Backend ==="
cd /home/mea/weway
docker compose up -d
cd Multi-User-Map
npm run dev &
SERVER_PID=$!

echo "=== Starting Emulator ==="
~/Android/Sdk/emulator/emulator -avd Pixel_8_Pro \
  -no-window -no-audio -no-boot-anim \
  -gpu swiftshader_indirect -memory 512 &
sleep 45

echo "=== Starting Metro ==="
cd /home/mea/weway/mobile
npx expo start --dev-client

# Cleanup on exit
trap "kill $SERVER_PID; pkill -f 'emulator.*Pixel_8_Pro'" EXIT
wait
