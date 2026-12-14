#!/usr/bin/env python3
"""Writes the list of app files and their fingerprints into sw.js. Run after changing any app file."""
import hashlib, json, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FILES = ['index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png',
         'k/worker.js', 'k/kokoro.js', 'k/g2p.js', 'k/lexicon/us_gold.json', 'k/lexicon/us_silver.json',
         'k/ort.js', 'k/ort.wasm.gz', 'k/lame.js', 'k/jszip.js', 'k/pdf.js', 'k/pdf.worker.js',
         'k/model/config.json', 'k/model/tokenizer.json', 'k/model/tokenizer_config.json']
def fp(p):
    with open(os.path.join(ROOT, p), 'rb') as f:
        return hashlib.sha256(f.read()).hexdigest()[:12]
m = {p: fp(p) for p in FILES}
sw = os.path.join(ROOT, 'sw.js')
s = open(sw, encoding='utf-8').read()
s, n = re.subn(r'const FILES = \{.*?\};', 'const FILES = ' + json.dumps(m, separators=(',', ':')) + ';', s, flags=re.S)
assert n == 1
open(sw, 'w', encoding='utf-8').write(s)
print(len(m), 'files stamped')
