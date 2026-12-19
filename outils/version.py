"""Met le même numéro de version sur tous les fichiers chargés par le site.

GitHub Pages garde les fichiers 10 minutes en cache : sans numéro de version, le
navigateur peut mélanger d'anciens et de nouveaux fichiers après une mise à jour.
Usage : python3 outils/version.py 4
"""
import pathlib
import re
import sys

version = sys.argv[1]
racine = pathlib.Path(__file__).resolve().parent.parent

for fichier in [racine / "index.html", *sorted((racine / "js").rglob("*.js"))]:
    texte = fichier.read_text(encoding="utf-8")
    nouveau = re.sub(r'((?:href|src)="[^"]+\.(?:css|js)|from "\.{1,2}/[^"]+\.js)(\?v=[^"]*)?"', rf'\1?v={version}"', texte)
    if nouveau != texte:
        fichier.write_text(nouveau, encoding="utf-8")
        print("version", version, "->", fichier.relative_to(racine))

# Le service worker change de nom de cache à chaque version, pour jeter les anciens fichiers.
sw = racine / "sw.js"
texte = sw.read_text(encoding="utf-8")
sw.write_text(re.sub(r'const VERSION = "[^"]*";', f'const VERSION = "{version}";', texte), encoding="utf-8")
