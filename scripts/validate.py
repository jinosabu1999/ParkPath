#!/usr/bin/env python3
"""ParkPath structural validator.

Checks that a broken build can never ship:
  1. <style> block brace balance
  2. inline JS passes `node --check`
  3. every $('#id') the JS reaches for exists in the markup
  4. SVG sprite integrity (every <use href="#..."> has a <symbol>)
  5. single-file architecture (no external stylesheet/script tags)
  6. repo assets present (manifest/sw/icon) — hard error in CI, warning
     locally because the workspace intentionally omits sw.js + icon.png
"""
import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
html = (ROOT / "index.html").read_text(encoding="utf-8")
errors: list[str] = []
warns: list[str] = []

# 1. CSS balance ------------------------------------------------------------
css_m = re.search(r"<style>(.*?)</style>", html, re.S)
if not css_m:
    errors.append("no <style> block found")
else:
    css = css_m.group(1)
    opens, closes = css.count("{"), css.count("}")
    if opens != closes:
        errors.append(f"CSS braces unbalanced: {opens} open vs {closes} close")

# 2. JS syntax --------------------------------------------------------------
scripts = re.findall(r"<script>(.*?)</script>", html, re.S)
js = scripts[0] if scripts else ""
if not js:
    errors.append("no inline <script> block found")
else:
    with tempfile.NamedTemporaryFile(
        "w", suffix=".js", delete=False, encoding="utf-8"
    ) as f:
        f.write(js)
        tmp = f.name
    proc = subprocess.run(
        ["node", "--check", tmp], capture_output=True, text=True
    )
    os.unlink(tmp)
    if proc.returncode != 0:
        errors.append("JS syntax error:\n" + (proc.stderr or proc.stdout))

# 3. id wiring --------------------------------------------------------------
ids_used = set(re.findall(r"\$\('#([A-Za-z0-9_-]+)'", js))
missing = sorted(i for i in ids_used if f'id="{i}"' not in html)
if missing:
    errors.append("JS references missing ids: " + ", ".join(missing))

# 4. sprite integrity -------------------------------------------------------
uses = set(re.findall(r'use href="#(i-[a-z]+)"', html))
syms = set(re.findall(r'<symbol id="(i-[a-z]+)"', html))
undef = sorted(uses - syms)
if undef:
    errors.append("sprite <use> with no <symbol>: " + ", ".join(undef))

# 5. single-file architecture ----------------------------------------------
if re.search(r"<link[^>]+rel=[\"']stylesheet", html):
    errors.append("external stylesheet link found — app must stay single-file")
if re.search(r"<script[^>]+src=", html):
    errors.append("external <script src> found — app must stay single-file")

# 6. repo assets ------------------------------------------------------------
for asset in ("manifest.json", "sw.js", "icon.png"):
    if not (ROOT / asset).exists():
        msg = f"missing repo asset: {asset}"
        if os.environ.get("CI"):
            errors.append(msg)
        else:
            warns.append(msg + " (warning locally: workspace-only deletion)")

# report --------------------------------------------------------------------
for w in warns:
    print(f"WARN  {w}")
for e in errors:
    print(f"ERROR {e}")
if errors:
    sys.exit(1)
print(f"validate.py: all checks passed ({len(warns)} warning(s))")
