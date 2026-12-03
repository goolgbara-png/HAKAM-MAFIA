#!/usr/bin/env python3
"""Static quality checks for the HAKAM MAFIA static PWA."""
from __future__ import annotations

import json
import re
import subprocess
import tempfile
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
html = (ROOT / "index.html").read_text(encoding="utf-8")
errors: list[str] = []

class MarkupAudit(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.ids: set[str] = set()
        self.links: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        values = dict(attrs)
        element_id = values.get("id")
        if element_id:
            if element_id in self.ids:
                errors.append(f"Duplicate HTML id: {element_id}")
            self.ids.add(element_id)
        if tag == "link" and values.get("href"):
            self.links.append(values["href"])

audit = MarkupAudit()
audit.feed(html)
audit.close()

for required in ('rel="manifest"', 'id="app"', 'aria-live="polite"', 'serviceWorker.register'):
    if required not in html:
        errors.append(f"Missing required app markup or feature: {required}")

for href in audit.links:
    if href.startswith(("https://", "http://", "data:", "#")):
        continue
    relative = href.split("?", 1)[0].split("#", 1)[0]
    path = (ROOT / relative).resolve()
    if ROOT.resolve() not in path.parents and path != ROOT.resolve():
        errors.append(f"Local link escapes repository: {href}")
    elif not path.exists():
        errors.append(f"Broken local link: {href}")

try:
    manifest = json.loads((ROOT / "manifest.webmanifest").read_text(encoding="utf-8"))
    for key in ("name", "short_name", "start_url", "scope", "display", "icons"):
        if key not in manifest:
            errors.append(f"Manifest is missing {key}")
    if manifest.get("lang") != "ar" or manifest.get("dir") != "rtl":
        errors.append("Manifest language/direction must be Arabic RTL")
    for icon in manifest.get("icons", []):
        path = (ROOT / icon["src"].removeprefix("./")).resolve()
        if ROOT.resolve() not in path.parents or not path.is_file():
            errors.append(f"Manifest icon is missing or outside repository: {icon.get('src')}")
except Exception as exc:
    errors.append(f"Invalid web app manifest: {exc}")

scripts = re.findall(r"<script\b[^>]*>([\s\S]*?)</script\s*>", html, flags=re.IGNORECASE)
if len(scripts) != 1:
    errors.append(f"Expected one inline application script, found {len(scripts)}")
else:
    with tempfile.NamedTemporaryFile("w", suffix=".js", encoding="utf-8", delete=False) as temp:
        temp.write(scripts[0])
        script_path = Path(temp.name)
    try:
        result = subprocess.run(["node", "--check", str(script_path)], capture_output=True, text=True)
        if result.returncode:
            errors.append("Inline JavaScript syntax check failed:\n" + result.stderr.strip())
    except FileNotFoundError:
        errors.append("Node.js is required to run the JavaScript syntax check")
    finally:
        script_path.unlink(missing_ok=True)

sw_path = ROOT / "sw.js"
if not sw_path.is_file():
    errors.append("Service worker file is missing")
else:
    result = subprocess.run(["node", "--check", str(sw_path)], capture_output=True, text=True)
    if result.returncode:
        errors.append("Service worker syntax check failed:\n" + result.stderr.strip())

if errors:
    print("Quality checks failed:")
    for error in errors:
        print(f" - {error}")
    raise SystemExit(1)

print(f"Quality checks passed. HTML size: {len(html.encode('utf-8')):,} bytes; unique IDs: {len(audit.ids)}.")
