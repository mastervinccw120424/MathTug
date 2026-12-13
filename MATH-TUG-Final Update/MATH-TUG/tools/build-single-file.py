"""Optional: packs the whole game into one HTML file (MATH-TUG.html).
Run from anywhere:  python tools/build-single-file.py
Only needed after you edit the source files."""
import base64, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def read(path):
    with open(os.path.join(ROOT, path), encoding='utf-8') as f:
        return f.read()

def uri(path, mime):
    with open(os.path.join(ROOT, path), 'rb') as f:
        return 'data:%s;base64,%s' % (mime, base64.b64encode(f.read()).decode())

images = {n: uri('assets/images/%s.svg' % n, 'image/svg+xml') for n in ('scene', 'field', 'icon')}

def inline_images(text):
    for name, data in images.items():
        text = text.replace('../assets/images/%s.svg' % name, data).replace('assets/images/%s.svg' % name, data)
    return text

sounds = ','.join('%s:"%s"' % (f[:-4], uri('assets/sounds/' + f, 'audio/wav'))
                  for f in sorted(os.listdir(os.path.join(ROOT, 'assets/sounds'))))

html = read('index.html')
html = re.sub(r'<link rel="stylesheet" href="([^"]+)">',
              lambda m: '<style>\n' + inline_images(read(m.group(1))) + '</style>', html)
html = re.sub(r'<script src="([^"]+)"></script>',
              lambda m: '<script>\n' + inline_images(read(m.group(1))) + '</script>', html)
html = html.replace('<script>', '<script>window.MT={soundData:{%s}};</script>\n<script>' % sounds, 1)
html = inline_images(html)
licences = ''.join(read('assets/fonts/' + f) for f in sorted(os.listdir(os.path.join(ROOT, 'assets/fonts'))))
html = html.replace('</body>', '<!--\nFont licences\n' + licences.replace('--', '- -') + '\n-->\n</body>')

out = os.path.join(ROOT, 'MATH-TUG.html')
with open(out, 'w', encoding='utf-8') as f:
    f.write(html)
print('Wrote', out, round(os.path.getsize(out) / 1024), 'KB')
