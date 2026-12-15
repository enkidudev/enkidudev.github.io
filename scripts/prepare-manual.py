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
            data = html.replace("<head>", "<head>" + meta, 1).encode()
        dest.write_bytes(data)
if len(list(root.rglob("*.html"))) != 313:
    raise ValueError("Unexpected reader page count")
