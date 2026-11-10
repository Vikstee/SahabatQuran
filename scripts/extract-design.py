"""Extract the supplied, licensed design assets without modifying the reference."""
import base64
import json
import re
from pathlib import Path

root = Path(__file__).resolve().parents[1]
source = (root / "Sahabat-Quran/Sahabat-Quran.html").read_text(encoding="utf-8")
assets = root / "public/assets"
assets.mkdir(parents=True, exist_ok=True)
data = json.loads(re.search(r'<script[^>]*id="sq-data"[^>]*>([\s\S]*?)</script>', source)[1])
print("Screens:", [(s["id"], s.get("title")) for s in data["screens"]])
print("Images:", list(data["images"]))

for name, value in data["images"].items():
    if isinstance(value, dict):
        print(name, list(value))
        continue
    mime, encoded = value.split(",", 1)
    extension = {"image/jpeg": "jpg", "image/png": "png", "image/webp": "webp"}.get(mime[5:].split(";")[0], "png")
    (assets / f"{name}.{extension}").write_bytes(base64.b64decode(encoded))
    source = source.replace(value, f"/assets/{name}.{extension}")

font_count = 0
def extract_font(match):
    global font_count
    font_count += 1
    name = "jakarta.ttf" if font_count == 1 else "amiri-quran.ttf"
    (assets / name).write_bytes(base64.b64decode(match[1]))
    return f"/assets/{name}"

source = re.sub(r"data:font/ttf;base64,([A-Za-z0-9+/=]+)", extract_font, source)
styles = re.findall(r"<style[^>]*>([\s\S]*?)</style>", source)
(root / ".reference").mkdir(exist_ok=True)
(root / ".reference/design.css").write_text("\n".join(styles), encoding="utf-8")
(root / ".reference/templates.json").write_text(json.dumps(data["templates"], ensure_ascii=False, indent=2), encoding="utf-8")
for name in ["04", "07", "12", "13", "14", "19", "25"]:
    (root / f".reference/screen-{name}.html").write_text(data["templates"][name], encoding="utf-8")
print("Extracted", font_count, "fonts,", len(styles), "style blocks; reference preserved.")
