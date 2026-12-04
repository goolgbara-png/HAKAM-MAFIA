#!/usr/bin/env python3
"""Static quality checks for the modular HAKAM MAFIA PWA."""
from __future__ import annotations

import json
import re
import subprocess
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
HTML = ROOT / "index.html"
html = HTML.read_text(encoding="utf-8")
errors: list[str] = []

class MarkupAudit(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.ids: set[str] = set()
        self.assets: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        values = dict(attrs)
        element_id = values.get("id")
        if element_id:
            if element_id in self.ids:
                errors.append(f"Duplicate static HTML id: {element_id}")
            self.ids.add(element_id)
        if tag == "link" and values.get("href"):
            self.assets.append(values["href"])
        if tag in {"script", "img"} and values.get("src"):
            self.assets.append(values["src"])

audit = MarkupAudit()
audit.feed(html)
audit.close()

required = (
    'rel="manifest"',
    'id="app"',
    'aria-live="polite"',
    'href="./css/app.css"',
    'href="./css/premium.css"',
    'src="./js/app.js"',
    'src="./js/judge.js"',
    'src="./js/backup.js"',
    'src="./js/ui.js"',
    'src="./js/interactions.js"',
    'src="./js/rooms.js"',
)
for feature in required:
    if feature not in html:
        errors.append(f"Missing feature or asset reference: {feature}")

app_js = (ROOT / "js/app.js").read_text(encoding="utf-8")
if "serviceWorker.register" not in app_js:
    errors.append("Service Worker registration missing from js/app.js")

for asset in audit.assets:
    if asset.startswith(("https://", "http://", "data:", "#")):
        continue
    relative = asset.split("?", 1)[0].split("#", 1)[0]
    path = (ROOT / relative).resolve()
    if ROOT.resolve() not in path.parents and path != ROOT.resolve():
        errors.append(f"Local asset escapes repository: {asset}")
    elif not path.is_file():
        errors.append(f"Missing local asset: {asset}")

try:
    manifest = json.loads((ROOT / "manifest.webmanifest").read_text(encoding="utf-8"))
    if manifest.get("lang") != "ar" or manifest.get("dir") != "rtl":
        errors.append("Manifest language/direction must be Arabic RTL")
    for key in ("name", "short_name", "start_url", "scope", "display", "icons"):
        if key not in manifest:
            errors.append(f"Manifest is missing {key}")
    for icon in manifest.get("icons", []):
        icon_path = (ROOT / icon["src"].removeprefix("./")).resolve()
        if ROOT.resolve() not in icon_path.parents or not icon_path.is_file():
            errors.append(f"Manifest icon is missing or outside repository: {icon.get('src')}")
except Exception as exc:
    errors.append(f"Invalid manifest: {exc}")

script_tags = re.findall(r"<script\b([^>]*)>", html, flags=re.IGNORECASE)
if any(not re.search(r"\bsrc\s*=", attrs, flags=re.IGNORECASE) for attrs in script_tags):
    errors.append("Inline script found; application JavaScript must be external")
if re.search(r"<style\b", html, flags=re.IGNORECASE):
    errors.append("Inline style block found; application CSS must be external")

for relative in ("js/app.js", "js/judge.js", "js/backup.js", "js/ui.js", "js/interactions.js", "js/rooms.js", "sw.js"):
    path = ROOT / relative
    if not path.is_file():
        errors.append(f"Missing JavaScript file: {relative}")
        continue
    result = subprocess.run(
        ["node", "--check", str(path)],
        capture_output=True,
        text=True,
        check=False,
    )
    if result.returncode:
        errors.append(f"JavaScript syntax error in {relative}:\n{result.stderr.strip()}")

worker_result = subprocess.run(
    ["node", "--input-type=module", "--check"],
    input=(ROOT / "worker/index.js").read_text(encoding="utf-8"),
    capture_output=True,
    text=True,
    check=False,
)
if worker_result.returncode:
    errors.append(f"JavaScript syntax error in worker/index.js:\n{worker_result.stderr.strip()}")

if errors:
    print("Quality checks failed:")
    for error in errors:
        print(f" - {error}")
    raise SystemExit(1)

print(f"Quality checks passed. HTML: {len(html.encode('utf-8')):,} bytes; scripts checked: 7 + room Worker; unique IDs: {len(audit.ids)}.")
