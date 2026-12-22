#!/bin/bash
# Builds the Windows game and puts it in build/The-Ninth-Breath-Windows.zip
set -e; cd "$(dirname "$0")/.."; rm -rf build/win build/*.zip; mkdir -p "build/win/The Ninth Breath"
godot --headless --path . --import > /dev/null 2>&1 || true
godot --headless --path . --export-release Windows "build/win/The Ninth Breath/The Ninth Breath.exe" 2>&1 | grep -E "WARNING|ERROR" || true
godot --headless --path . -s tools/licenses.gd -- "$PWD/build/win/The Ninth Breath/GODOT-LICENSES.txt" > /dev/null 2>&1
for f in READ-ME CREDITS; do sed 's/$/\r/' $f.txt > "build/win/The Ninth Breath/$f.txt"; done
cd build/win; zip -9 -q -r ../The-Ninth-Breath-Windows.zip "The Ninth Breath"; ls -la "The Ninth Breath"; ls -la ..
