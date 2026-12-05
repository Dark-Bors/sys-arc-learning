#!/usr/bin/env sh
# Copy the Pyodide runtime into site/assets/pyodide/ (not committed: ~20 MB).
# The artifact viewer blocks fetches to other hosts and serves no archives, so the published
# course ships the runtime itself and the standard library as plain-text JSON
# (course.js packs it back into the zip Pyodide expects).
set -e
cd "$(dirname "$0")/.."
tmp=$(mktemp -d)
(cd "$tmp" && npm pack pyodide@0.27.2 >/dev/null && tar xzf pyodide-0.27.2.tgz && mkdir std && cd std && unzip -q ../package/python_stdlib.zip)
mkdir -p site/assets/pyodide
for f in pyodide.js pyodide.asm.js pyodide.asm.wasm pyodide-lock.json; do cp "$tmp/package/$f" site/assets/pyodide/; done
python3 -I -c 'import os,json,sys
b=sys.argv[1]
d={os.path.relpath(os.path.join(r,f),b):open(os.path.join(r,f),encoding="utf-8").read() for r,_,fs in os.walk(b) for f in fs}
json.dump(d,open(sys.argv[2],"w"),ensure_ascii=False,separators=(",",":"))' "$tmp/std" site/assets/pyodide/stdlib.json
rm -rf "$tmp"
echo "Pyodide copied to site/assets/pyodide/"
