"""Pone una versión nueva a la web: python3 tools/version.py  (antes de publicar cualquier cambio)

El navegador puede guardar los .js y .css hasta 4 horas (lo fija Cloudflare) y juntar la página nueva con piezas
antiguas. Por eso cada enlace a shared/ lleva ?v=N: al cambiar N, se piden todas las piezas nuevas a la vez.
Regenera también f/index.html, y cambia B (index.html) y V (wf-sw.js)."""
import hashlib, pathlib, re, subprocess, sys
R = pathlib.Path(__file__).resolve().parent.parent
sw = (R / 'wf-sw.js').read_text()
n = int(re.search(r"const N = (\d+)", sw)[1]) + 1
subprocess.run([sys.executable, str(R / 'tools/build-cloud.py')], check=True)

def pon(nombre, *cambios):
    p = R / nombre; s = p.read_text()
    for patron, nuevo in cambios:
        s, k = re.subn(patron, nuevo, s)
        assert k, (nombre, patron)
    p.write_text(s)

ENLACE = (r"""(["'])((?:\./|\.\./)?shared/[\w/.-]+\.(?:js|css))(?:\?v=\d+)?\1""", rf"\1\2?v={n}\1")
for f in ['crear/index.html', 'v/index.html', 'privacidad/index.html', 'f/index.html']: pon(f, ENLACE)
pon('index.html', ENLACE, (r"const B='p\d+'", f"const B='p{n}'"))
for f in ['shared/wayfold.js', 'shared/perfil.js']: pon(f, (r"""(from ')(\./[\w-]+\.js)(?:\?v=\d+)?'""", rf"\1\2?v={n}'"))
pon('wf-sw.js', (r"const N = \d+", f"const N = {n}"))
f = R / 'f/index.html'; s = f.read_text()
f.write_text(re.sub(r"const B='[0-9a-f]{12}'", "const B='" + hashlib.sha256(s.encode()).hexdigest()[:12] + "'", s, count=1))
print('versión', n)
