"""Bundle all local assets into a double-clickable HTML game."""
import base64, json, re
from pathlib import Path
root = Path(__file__).parent
def read(file):
    return (root / file).read_text()
def encoded(data):
    return base64.b64encode(data).decode()
def module(file):
    code = re.sub(r"""from (['"])\./""", r"""from \1clover/""", read(file))
    return 'data:text/javascript;base64,' + encoded(code.encode())
html = re.sub(r'<script>if\(location.protocol.*?</script>', '', read('index.html'))
font = 'data:font/woff2;base64,' + encoded((root / 'vendor/nunito.woff2').read_bytes())
css = read('style.css').replace('vendor/nunito.woff2',font)
html = html.replace('<link rel="stylesheet" href="style.css">','<style>'+css+'</style>')
deps = {'three':module('vendor/three.module.js'),'three/addons/utils/BufferGeometryUtils.js':module('vendor/BufferGeometryUtils.js')}
for file in root.glob('*.js'):
    deps['clover/'+file.name] = module(file.name)
html = re.sub('<script type="importmap">.*?</script>', '<script type="importmap">'+json.dumps({'imports':deps})+'</script>', html)
html = html.replace('<script type="module" src="game.js"></script>',"""<script type="module">import 'clover/game.js'</script>""")
html += '<!--\n' + read('vendor/LICENSE') + read('vendor/Nunito-OFL.txt') + '\n-->'
(root / 'Clover Valley.html').write_text(html)
