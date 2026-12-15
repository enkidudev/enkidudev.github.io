"""Prepare the public reader from the offline edition without altering the download."""
from pathlib import Path
from shutil import rmtree
from zipfile import ZipFile

root = Path("public/field-manual/reader")
prefix = "The Field Manual/"
policy = (
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; "
    "img-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'none'; frame-src 'none'"
)
meta = f'<meta http-equiv="Content-Security-Policy" content="{policy}">'
with ZipFile("public/documents/field-manual-ui-refined.zip") as archive:
    if root.exists():
        rmtree(root)
    for entry in archive.infolist():
        if entry.is_dir() or not entry.filename.startswith(prefix):
            continue
        dest = root / entry.filename.removeprefix(prefix)
        if not dest.resolve().is_relative_to(root.resolve()):
            raise ValueError("Unexpected path in reader archive")
        dest.parent.mkdir(parents=True, exist_ok=True)
        data = archive.read(entry)
        if dest.suffix == ".html":
            html = data.decode("utf-8")
            if "<head>" not in html:
                raise ValueError(f"Missing head in {dest}")
            html = html.replace('data-theme="nocturne"', 'data-theme="paper"', 1)
            for asset in ("site.css", "site.js"):
                html = html.replace(f"assets/{asset}\"", f"assets/{asset}?v=atelier5\"")
            data = html.replace("<head>", "<head>" + meta, 1).encode()
        dest.write_bytes(data)
if len(list(root.rglob("*.html"))) != 313:
    raise ValueError("Unexpected reader page count")

# Keep the offline download byte-for-byte intact; theme only the extracted web reader.
theme = Path("src/styles/manual-atelier.css").read_text(encoding="utf-8") + "\n" + Path("src/styles/botanical-controls.css").read_text(encoding="utf-8")
stylesheet = root / "assets/site.css"
with stylesheet.open("a", encoding="utf-8") as output:
    output.write("\n" + theme + "\n")
reader_script = root / "assets/site.js"
script = reader_script.read_text(encoding="utf-8")
old = "if (localStorage.getItem('field-manual-theme') === 'paper') root.dataset.theme = 'paper';"
new = "root.dataset.theme = localStorage.getItem('field-manual-theme-atelier2') === 'nocturne' ? 'nocturne' : 'paper';"
if script.count(old) != 1:
    raise ValueError("Reader theme initialisation changed; review the web theme patch")
reader_script.write_text(script.replace(old, new, 1).replace("localStorage.setItem(\'field-manual-theme\'", "localStorage.setItem(\'field-manual-theme-atelier2\'"), encoding="utf-8")

with reader_script.open("a", encoding="utf-8") as output:
    output.write(Path("src/scripts/manual-motion.js").read_text(encoding="utf-8"))
