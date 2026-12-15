"""Check the static output offline, including reader search and share cards."""
import json
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit
from xml.etree import ElementTree

dist = Path("dist")
origin = "https://www.armanmishra.in/"
links = []
anchors = {}
errors = []


class Document(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.path = path
        self.ids = Counter()
        self.policy = False

    def handle_starttag(self, tag, attrs):
        fields = dict(attrs)
        if "id" in fields:
            self.ids[fields["id"]] += 1
        if tag == "meta":
            if fields.get("property") == "og:image":
                links.append((self.path, fields["content"]))
            if fields.get("http-equiv", "").lower() == "content-security-policy":
                self.policy = True
        for key in ("href", "src", "poster"):
            if key in fields and tag != "use":
                links.append((self.path, fields[key]))
        for item in fields.get("srcset", "").split(","):
            if item.strip():
                links.append((self.path, item.split()[0]))


for page in dist.rglob("*.html"):
    document = Document(page)
    document.feed(page.read_text(encoding="utf-8"))
    document.close()
    anchors[page] = document.ids
    if not document.policy:
        errors.append(f"{page}: missing CSP")
    for anchor, count in document.ids.items():
        if count > 1:
            errors.append(f"{page}: duplicate ID {anchor}")

for xml in dist.glob("*.xml"):
    for node in ElementTree.parse(xml).iter():
        if node.tag.split("}")[-1] in ("link", "loc") and node.text:
            links.append((xml, node.text))

reader = dist / "field-manual/reader"
source = (reader / "assets/search-index.js").read_text(encoding="utf-8")
entries = json.loads(source.split("=", 1)[1].strip().rstrip(";"))
if len(entries) != 305:
    errors.append("Reader index count differs from the published edition")
for entry in entries:
    links.append((reader / "index.html", entry["url"]))

for page, href in links:
    url = urlsplit(urljoin(origin + page.relative_to(dist).as_posix(), href))
    if url.hostname != urlsplit(origin).hostname:
        continue
    target = dist / unquote(url.path.lstrip("/"))
    if target.is_dir():
        target /= "index.html"
    if not target.is_file() or (
        url.fragment and target in anchors and unquote(url.fragment) not in anchors[target]
    ):
        errors.append(f"{page}: broken reference {href}")

if errors:
    raise SystemExit("\n".join(errors))
print(f"Checked {len(anchors)} HTML files and {len(entries)} reader search entries.")

# The Pages uploader must include .well-known. Reject any other hidden output.
security_file = dist / ".well-known/security.txt"
if not security_file.is_file() or not security_file.read_text().startswith("Contact: mailto:"):
    raise SystemExit("Missing security contact")
for item in dist.rglob("*"):
    if item == reader / ".nojekyll" and item.is_file() and item.stat().st_size == 0:
        continue
    if item in (security_file, security_file.parent):
        continue
    if any(part.startswith(".") for part in item.relative_to(dist).parts):
        raise SystemExit(f"Unexpected hidden output: {item}")

# Web-only theme must be appended exactly once; preserve the original archive and
# every search index byte, and change only the explicit theme initialisation in JS.
from zipfile import ZipFile
with ZipFile("public/documents/field-manual-ui-refined.zip") as archive:
    prefix = "The Field Manual/assets/"
    original_css = archive.read(prefix + "site.css")
    original_js = archive.read(prefix + "site.js")
    original_index = archive.read(prefix + "search-index.js")
expected_css = original_css.decode("utf-8") + "\n" + Path("src/styles/manual-atelier.css").read_text(encoding="utf-8") + "\n" + Path("src/styles/botanical-controls.css").read_text(encoding="utf-8") + "\n"
if (reader / "assets/site.css").read_text(encoding="utf-8") != expected_css:
    raise SystemExit("Reader web theme does not match the expected overlay")
old_theme = b"if (localStorage.getItem('field-manual-theme') === 'paper') root.dataset.theme = 'paper';"
new_theme = b"root.dataset.theme = localStorage.getItem('field-manual-theme-atelier2') === 'nocturne' ? 'nocturne' : 'paper';"
if old_theme not in original_js or (reader / "assets/site.js").read_bytes() != original_js.replace(old_theme, new_theme, 1).replace(b"localStorage.setItem('field-manual-theme'", b"localStorage.setItem('field-manual-theme-atelier2'") + Path("src/scripts/manual-motion.js").read_bytes():
    raise SystemExit("Reader JavaScript changed beyond the theme preference")
if (reader / "assets/search-index.js").read_bytes() != original_index:
    raise SystemExit("Reader search index changed")
print("Verified reader theme overlay, unchanged search index and theme-only JavaScript patch.")

for page in reader.rglob("*.html"):
    markup = page.read_text(encoding="utf-8")
    if 'assets/site.css?v=atelier4"' not in markup or 'assets/site.js?v=atelier4"' not in markup or 'data-theme="paper"' not in markup:
        raise SystemExit(f"{page}: versioned reader assets or default theme missing")

# Decorative layer must never introduce duplicate IDs or alter the reader.
home_markup = (dist / "index.html").read_text(encoding="utf-8")
for marker in ("YGGDRASIL", "data-branch-start", "data-wood-grain", "data-motion-toggle"):
    if marker not in home_markup:
        raise SystemExit(f"Missing woodland component: {marker}")
class WoodlandMarkup(HTMLParser):
    def __init__(self):
        super().__init__()
        self.rails = 0
    def handle_starttag(self, tag, attrs):
        if tag == "div" and "data-branch-rail" in dict(attrs):
            self.rails += 1
home_tree = WoodlandMarkup()
home_tree.feed(home_markup)
manual_tree = WoodlandMarkup()
manual_tree.feed((dist / "field-manual/index.html").read_text(encoding="utf-8"))
if home_tree.rails != 1:
    raise SystemExit("Expected one actual woodland rail on homepage")
if manual_tree.rails:
    raise SystemExit("Decorative scroll rail must not overlap the embedded reader")
print("Woodland artwork and motion controls present; Field Manual isolated.")
