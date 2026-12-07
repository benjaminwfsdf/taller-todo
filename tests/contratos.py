"""Comprueba rutas y sintaxis, y compara las URL originales contra main."""
import json
import re
import subprocess
from html.parser import HTMLParser
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import urlsplit

GAS = r"https://script\.google\.com/macros/s/[\w-]+/exec"
BASE = "eadcbceb2613ca67fe0233d8b3aa295a80f49ed1"
PREVIOUS_STAGE = "d38a000814ddd642a7aa8b614107dd42c56b0eb3"
root = Path(".")


class Links(HTMLParser):
    def __init__(self, file):
        super().__init__()
        self.file = file

    def handle_starttag(self, tag, attrs):
        for name, value in attrs:
            if name not in ("href", "src", "action") or not value:
                continue
            url = urlsplit(value)
            if (url.scheme or url.netloc) and url.netloc != "taller-todo.vercel.app":
                continue
            if not url.path or url.path == "/":
                continue
            target = root / url.path.lstrip("/")
            assert target.exists(), (self.file.name, value)


def git(*args):
    return subprocess.check_output(["git", *args], text=True)


pages = sorted(root.glob("*.html"))
original_paths = {Path(name) for name in git("ls-tree", "--name-only", BASE).splitlines()}
for file in pages:
    source = file.read_text()
    if file in original_paths:
        original = git("show", f"{BASE}:{file}")
        assert set(re.findall(GAS, original)) == set(re.findall(GAS, source)), file
    previous = git("show", f"{PREVIOUS_STAGE}:{file}")
    assert set(re.findall(GAS, previous)) == set(re.findall(GAS, source)), file
    assert not re.search(r"""type\s*=\s*['"]password['"]|PasswordCredential|PASS_HASH|CLAVE_HASH""",
                         source, re.IGNORECASE), file
    Links(file).feed(source)

# Los archivos de integración se comprueban por igualdad con Git.
assert not git("diff", BASE, "--", "api", "package.json").strip()
for file in ("informes.html", "informe_dl.html"):
    def print_rules(source):
        return [css for css in re.findall(r"<style>(.*?)</style>", source, re.DOTALL)
                if "@media print" in css.lower()]

    original = git("show", f"{BASE}:{file}")
    if file == "informes.html":
        original = original.replace("      #auth-overlay { display: none !important; }\n", "")
    assert print_rules(original) == print_rules(Path(file).read_text()), file
html_sources = {path: path.read_text() for path in pages}
manifest = json.loads(Path("manifest.json").read_text())
for item in manifest["icons"] + [{"src": manifest["start_url"]}] + [
    {"src": shortcut["url"]} for shortcut in manifest["shortcuts"]
]:
    assert (root / item["src"].lstrip("/")).is_file(), item

with TemporaryDirectory() as folder:
    check = Path(folder) / "inline.js"
    blocks = 0
    for file, source in html_sources.items():
        scripts = re.findall(r"<script\b([^>]*)>(.*?)</script>", source, re.IGNORECASE | re.DOTALL)
        for attributes, script in scripts:
            if re.search(r"\b(?:type|src)\s*=", attributes) or not script.strip():
                continue
            check.write_text(script)
            result = subprocess.run(["node", "--check", check], capture_output=True, text=True)
            assert result.returncode == 0, (file.name, result.stderr)
            blocks += 1
    for file in [*root.glob("*.js"), *Path("js").glob("*.js")]:
        subprocess.run(["node", "--check", file], check=True)

print(f"Rutas verificadas en {len(pages)} páginas y el manifiesto. Sintaxis de {blocks} bloques JS y scripts compartidos.")
print("URL de Apps Script por página histórica e integración api/ conservadas.")
