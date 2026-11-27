"""공유 이미지(1200x630)와 앱 아이콘을 만든다. 사용: python3 tools/gen_og.py dist"""
import json, os, sys, glob, random
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'dist')
SERIF = '/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc'
SANS = '/usr/share/fonts/opentype/noto/NotoSansCJK-Black.ttc'
def F(p, s, i=1):
    try: return ImageFont.truetype(p, s, index=i)  # index 1 = KR
    except Exception: return ImageFont.truetype(p, s)
os.makedirs(os.path.join(OUT, 'img', 'og'), exist_ok=True)

def base(w=1200, h=630):
    im = Image.new('RGB', (w, h), (10, 10, 12)); d = ImageDraw.Draw(im)
    # 달
    glow = Image.new('L', (w, h), 0); ImageDraw.Draw(glow).ellipse((w-430, 40, w-130, 340), fill=120); glow = glow.filter(ImageFilter.GaussianBlur(60))
    im.paste((214, 178, 110), (0, 0), glow)
    d.ellipse((w-380, 90, w-180, 290), fill=(236, 211, 163))
    # 산 세 겹
    random.seed(7)
    for layer, (col, y0, amp) in enumerate([((46, 46, 54), 380, 110), ((30, 30, 36), 450, 80), ((18, 18, 21), 520, 50)]):
        pts = [(0, h)]; x = 0
        while x <= w:
            pts.append((x, y0 - random.random() * amp)); x += random.randint(60, 120)
        pts += [(w, y0), (w, h)]; d.polygon(pts, fill=col)
    return im, d

pages = []
for f in sorted(glob.glob(os.path.join(ROOT, 'src', 'pages', '*.html'))):
    m = json.loads(open(f, encoding='utf-8').readline()); m['k'] = os.path.basename(f)[:-5]; pages.append(m)

def wrap(d, text, font, maxw):
    lines, cur = [], ''
    for ch in text:
        if d.textlength(cur + ch, font=font) > maxw and cur:
            sp = cur.rfind(' ')
            if sp > 0: lines.append(cur[:sp]); cur = cur[sp+1:] + ch
            else: lines.append(cur); cur = ch
        else: cur += ch
    lines.append(cur); return lines

for m in pages:
    im, d = base()
    # 낙관
    d.rounded_rectangle((70, 70, 140, 140), 10, fill=(210, 64, 47))
    d.text((105, 106), '江湖', font=F(SERIF, 26), fill=(255, 244, 230), anchor='mm')
    d.text((160, 88), '강호노트', font=F(SERIF, 34), fill=(239, 232, 218))
    d.text((160, 128), '천상비M2 비공식 팬 사이트', font=F(SANS, 20, 1), fill=(141, 135, 123))
    t = m['title'].split(' | ')[0].split(' — ')
    main = t[0] if m['k'] != 'home' else '천상비M2'
    fm = F(SERIF, 76 if len(main) < 14 else 60)
    y = 230
    for ln in wrap(d, main, fm, 760)[:2]:
        d.text((70, y), ln, font=fm, fill=(255, 246, 230)); y += fm.size + 16
    sub = t[1] if len(t) > 1 else ('12월 8일 오후 3시 정식 출시' if m['k'] == 'home' else m.get('sub', ''))
    fs = F(SANS, 30, 1)
    for ln in wrap(d, sub, fs, 760)[:2]:
        d.text((70, y + 8), ln, font=fs, fill=(214, 178, 110)); y += 44
    d.rectangle((70, 572, 200, 576), fill=(210, 64, 47))
    im.save(os.path.join(OUT, 'img', 'og', m['k'] + '.png'), optimize=True)

for s in (180, 192, 512):
    im = Image.new('RGB', (s, s), (10, 10, 12)); d = ImageDraw.Draw(im)
    p = int(s * .14); d.rounded_rectangle((p, p, s-p, s-p), int(s*.12), fill=(210, 64, 47))
    d.text((s/2, s/2+s*.02), '江湖', font=F(SERIF, int(s*.3)), fill=(255, 244, 230), anchor='mm')
    im.save(os.path.join(OUT, 'img', f'icon-{s}.png'))
print('og', len(pages))
