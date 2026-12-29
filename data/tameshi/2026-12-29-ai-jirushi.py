"""AI画像の印（C2PAの署名と、XMPのDigitalSourceType）が、画像の加工で残るかを調べる。
使い方: python 2026-12-29-ai-jirushi.py <作業フォルダ>
作業フォルダに要るもの: npm i sharp exiftool-vendored playwright、c2pa-python の試験用証明書 es256_certs.pem と es256_private.key
Python: c2pa-python, pillow。ほかに ffmpeg、ImageMagick(convert)、php(GD)
"""
import json, os, shutil, subprocess, sys, random
from pathlib import Path
import c2pa
from PIL import Image, ImageFilter
W = Path(sys.argv[1]).resolve(); O = W/'out'
shutil.rmtree(O, ignore_errors=True); O.mkdir(parents=True); os.chdir(W)
ET = ['perl', str(next(W.glob('node_modules/exiftool-vendored.pl/bin/exiftool')))]
DST = 'http://cv.iptc.org/newscodes/digitalsourcetype/trainedAlgorithmicMedia'

def run(*a): 
    r = subprocess.run([str(x) for x in a], capture_output=True, text=True)
    if r.returncode: raise RuntimeError((r.stderr or r.stdout)[-400:])
    return r.stdout

def sign(src, dst, fmt, ingredient=None):
    info = c2pa.C2paSignerInfo(b'es256', (W/'es256_certs.pem').read_bytes(), (W/'es256_private.key').read_bytes(), None)
    act = {'action': 'c2pa.created', 'digitalSourceType': DST}
    m = {'claim_generator_info': [{'name': 'jirushi-test', 'version': '1'}], 'format': fmt, 'title': 'test',
         'assertions': [{'label': 'c2pa.actions', 'data': {'actions': [act]}}]}
    if ingredient:
        m['assertions'][0]['data']['actions'] = [{'action': 'c2pa.opened', 'parameters': {'ingredientIds': ['moto']}}, {'action': 'c2pa.resized'}]
    b = c2pa.Builder(m)
    if ingredient:
        with open(ingredient, 'rb') as f:
            b.add_ingredient({'title': 'original', 'relationship': 'parentOf', 'label': 'moto'}, 'image/' + Path(ingredient).suffix[1:].replace('jpg', 'jpeg'), f)
    b.sign_file(src, dst, c2pa.Signer.from_info(info))

def look(p):
    t = json.loads(run(*ET, '-j', '-XMP-iptcExt:DigitalSourceType', '-n', p))[0].get('DigitalSourceType')
    x = 'あり' if t and 'trainedAlgorithmicMedia' in t else 'なし'
    try:
        j = json.loads(c2pa.Reader(str(p)).json())
        bad = [s['code'] for s in j.get('validation_status', [])]
        c = f"{j.get('validation_state')} {bad} 署名{len(j['manifests'])}個"
    except Exception as e:
        c = 'なし' if 'ManifestNotFound' in str(e) or 'JumbfNotFound' in str(e) or 'no JUMBF' in str(e) else f'読めない: {str(e)[:120]}'
    return x, c

# 元の画像。XMPを書いてから署名する
random.seed(1)
im = Image.effect_noise((1600, 1200), 60).filter(ImageFilter.GaussianBlur(3)).convert('RGB')
im = Image.blend(im, Image.linear_gradient('L').resize((1600, 1200)).convert('RGB'), .6)
for ext, fmt in (('jpg', 'image/jpeg'), ('png', 'image/png'), ('webp', 'image/webp')):
    im.save(O/f'nama.{ext}', quality=92)
    run(*ET, '-overwrite_original', f'-XMP-iptcExt:DigitalSourceType={DST}', '-n', O/f'nama.{ext}')
    sign(O/f'nama.{ext}', O/f'moto.{ext}', fmt)

def node(js): run('node', '-e', js)
def sharp(chain): return lambda s, d: node(f"require('sharp')({json.dumps(str(s))}).resize(800){chain}.toFile({json.dumps(str(d))}).catch(e=>{{console.error(e);process.exit(1)}})")
def php(s, d):
    r = 'png' if s.suffix == '.png' else 'jpeg'
    run('php', '-r', f"$i=imagescale(imagecreatefrom{r}('{s}'),800);{'imagewebp' if d.suffix=='.webp' else 'imagepng' if d.suffix=='.png' else 'imagejpeg'}($i,'{d}');")
def canvas(s, d):
    (W/'c.js').write_text("""const {chromium}=require('playwright');const fs=require('fs');(async()=>{const [s,d]=process.argv.slice(2);const m=x=>'image/'+x.split('.').pop().replace('jpg','jpeg');
const b=await chromium.launch();const p=await b.newPage();const r=await p.evaluate(async([u,t])=>{const i=new Image();i.src=u;await i.decode();const c=document.createElement('canvas');c.width=800;c.height=600;c.getContext('2d').drawImage(i,0,0,800,600);return c.toDataURL(t,.9)},['data:'+m(s)+';base64,'+fs.readFileSync(s,'base64'),m(d)]);
fs.writeFileSync(d,Buffer.from(r.split(',')[1],'base64'));await b.close()})().catch(e=>{console.error(e);process.exit(1)})""")
    run('node', 'c.js', s, d)
def shot(s, d):
    (W/'s.js').write_text("""const {chromium}=require('playwright');(async()=>{const [s,d]=process.argv.slice(2);const b=await chromium.launch();const p=await b.newPage();await p.goto('file://'+s);await p.screenshot({path:d});await b.close()})().catch(e=>{console.error(e);process.exit(1)})""")
    run('node', 's.js', s, d)
def pil(s, d, **k): Image.open(s).resize((800, 600)).save(d, **k)
def pilx(s, d):
    i = Image.open(s); x = i.info.get('xmp'); i.resize((800, 600)).save(d, xmp=x)
def xmp_after(s, d):
    sharp('')(s, d); run(*ET, '-overwrite_original', '-TagsFromFile', s, '-XMP:all', d)
def xmp_only_dst(s, d):
    sharp('')(s, d); run(*ET, '-overwrite_original', '-n', f'-XMP-iptcExt:DigitalSourceType={DST}', d)
def resign(s, d):
    t = d.with_name('tmp-' + d.name); xmp_after(s, t); sign(t, d, 'image/' + d.suffix[1:].replace('jpg', 'jpeg'), s)
def exif_edit(s, d): shutil.copy(s, d); run(*ET, '-overwrite_original', '-XMP-dc:Title=x', d)
def zipit(s, d):
    z = O/'z.zip'; z.unlink(missing_ok=True); run(sys.executable, '-m', 'zipfile', '-c', z, s); run(sys.executable, '-m', 'zipfile', '-e', z, O/'zz'); shutil.move(O/'zz'/s.name, d)

ops = [('コピーして名前を変える', shutil.copy), ('ZIPにして戻す', zipit),
 ('ImageMagick -resize', lambda s, d: run('convert', s, '-resize', '800x', d)),
 ('ImageMagick -resize -strip', lambda s, d: run('convert', s, '-resize', '800x', '-strip', d)),
 ('Pillow resize→save', pil), ('Pillow xmp= を渡す', pilx),
 ('sharp 標準', sharp('')), ('sharp keepMetadata()', sharp('.keepMetadata()')), ('sharp keepXmp()', sharp('.keepXmp()')),
 ('ffmpeg scale', lambda s, d: run('ffmpeg', '-y', '-loglevel', 'error', '-i', s, '-vf', 'scale=800:-1', d)),
 ('PHP GD', php), ('ブラウザーのcanvas', canvas), ('画面の撮影', shot),
 ('直し方A 縮小後にExifToolでXMPを写す', xmp_after), ('直し方B 縮小後に印だけ書く', xmp_only_dst), ('直し方C Aの後に署名し直す', resign),
 ('ExifToolで題名を書き足す', exif_edit)]
print('| 加工 | 入 | 出 | DigitalSourceType | C2PA |\n| --- | --- | --- | --- | --- |')
for e in ('jpg', 'png', 'webp'): print(f'| 元の画像 | {e} | {e} |', ' | '.join(look(O/f'moto.{e}')), '|')
n = 0
for name, f in ops:
    for a, b in (('jpg', 'jpg'), ('png', 'png'), ('png', 'jpg'), ('png', 'webp'), ('jpg', 'webp')):
        if a != b and name in ('コピーして名前を変える', 'ZIPにして戻す', 'ExifToolで題名を書き足す', '画面の撮影'): continue
        n += 1; d = O/f'{n:03}.{b}'
        try: f(O/f'moto.{a}', d); r = look(d)
        except Exception as x: r = ('失敗', str(x).replace('\n', ' ')[-150:])
        print(f'| {name} | {a} | {b} |', ' | '.join(r), '|')
