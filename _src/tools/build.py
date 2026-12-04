"""강호노트 빌드: src/pages/*.html → dist/<경로>/index.html (페이지마다 제목·설명·canonical·OG·구조화 데이터).
사용: python3 tools/build.py [출력폴더]"""
import json, os, re, sys, html, hashlib, shutil, datetime, glob

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'src')
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'dist')
BASE = os.environ.get('SITE_BASE', 'https://ganghonote.com').rstrip('/')
SITE = '천상비M2 강호노트'
ADS = 'ca-pub-7676256918707971'
GSC = os.environ.get('GSC_META', '')        # 서치 콘솔 확인 메타 값
NAVER = os.environ.get('NAVER_META', '')
TODAY = datetime.date.today().isoformat()
E = html.escape

D = json.load(open(os.path.join(SRC, 'data.json'), encoding='utf-8'))
MENU = [('준비', ['start', 'rewards', 'name', 'pc', 'now']), ('공략', ['classes', 'classes/test', 'systems', 'faq']),
        ('도구', ['homework', 'enhance', 'summon', 'daily', 'vote', 'backup']), ('소식', ['talk', 'schedule', 'about', 'contact'])]

# ── 페이지 읽기 ──
pages = {}
for f in sorted(glob.glob(os.path.join(SRC, 'pages', '*.html'))):
    raw = open(f, encoding='utf-8').read()
    head, body = raw.split('\n', 1)
    m = json.loads(head)
    k = os.path.basename(f)[:-5]
    m['k'] = k
    m['path'] = m.get('path', '' if k == 'home' else k)
    m['u'] = '/' + (m['path'] + '/' if m['path'] else '')
    m['body'] = body
    pages[m['path']] = m

def chk(id, t, s='', extra='', link=''):
    sub = (s or '') + (f' <a href="{link}">바로 가기 →</a>' if link else '')
    return (f'<button type="button" class="chk" data-id="{E(id)}" aria-pressed="false"><span class="bx"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>'
            f'<span class="tx"><b>{E(t)}</b>{"<small>"+sub+"</small>" if sub else ""}</span>{extra}</button>')

def r_start():
    o = []
    for g in D['start']:
        o.append(f'<div class="card" data-grp="{E(g["g"])}"><div class="row" style="justify-content:space-between;margin-bottom:10px"><div><h3 style="margin:0">{E(g["g"])}</h3><small class="mute">{E(g["d"])}</small></div><span class="gstat tag">0 / {len(g["items"])}</span></div>')
        o += [chk(i['id'], i['t'], E(i.get('s', '')), link=i.get('link', '')) for i in g['items']]
        o.append('</div>')
    return '\n'.join(o)

def r_rewards():
    o = []
    for r in D['rewards']:
        s = f'<span class="tag" style="margin-right:6px">{E(r["src"])}</span>' + ' · '.join(E(x) for x in r['items']) + f'<br><span style="color:var(--mute)">{E(r["how"])}</span>'
        im = f'<img class="rw-img" src="{OFF}{r["img"]}" alt="" loading="lazy" onerror="if(!this.dataset.f&&this.src.indexOf(\'_hit\')>0){{this.dataset.f=1;this.src=this.src.replace(\'_hit\',\'\')}}else{{this.remove()}}">' if r.get('img') else ''
        o.append(chk(r['id'], r['name'], s, f'{im}<span class="tag {"j" if r["tag"]=="달성" else "g"}">{E(r["tag"])}</span>'))
    return '\n'.join(o)

def r_coupons():
    if not D['coupons']:
        return (f'<div class="row" style="gap:14px"><span class="ic">券</span><div><b>공식 공개 쿠폰 코드: 아직 없음</b><br><span class="small mute">{int(D["asOf"][5:7])}월 {int(D["asOf"][8:])}일 확인. 출시 전후로 공개되면 이 자리에 바로 올리고 복사 버튼을 붙입니다.</span></div></div>')
    return '\n'.join(f'<div class="row" style="justify-content:space-between"><code class="serif" style="font-size:20px">{E(c["code"])}</code><span class="small mute">{E(c.get("r",""))} · ~{E(c.get("until",""))}</span></div>' for c in D['coupons'])

WP = {'sword': '<path d="M32 4l4 6v30h-8V10z"/><path d="M20 40h24v4H20z"/><path d="M30 44h4v12h-4z"/><circle cx="32" cy="58" r="3"/>',
      'blade': '<path d="M26 6c10 4 14 14 12 34h-10z"/><path d="M20 40h24v4H20z"/><path d="M30 44h4v12h-4z"/><circle cx="32" cy="58" r="3"/>',
      'spear': '<path d="M32 2l6 12-6 6-6-6z"/><path d="M30 20h4v42h-4z"/><path d="M26 20h12v3H26z"/>',
      'claw': '<path d="M18 30c0-8 4-20 6-24 1 8 1 16 2 24z"/><path d="M28 30c0-10 3-22 5-26 1 9 1 18 2 26z"/><path d="M38 30c0-8 3-18 6-22 0 8 0 15 0 22z"/><rect x="16" y="30" width="30" height="14" rx="4"/><path d="M20 44h22l-3 14H23z"/>'}
def wpn(k, sz=''): return f'<svg class="wpn" viewBox="0 0 64 64" fill="currentColor" aria-hidden="true"{sz}>{WP[k]}</svg>'

OFF = D.get('off', '')
def r_classcards(link_prefix=''):
    return '\n'.join(f'<a class="cl" data-k="{c["k"]}" href="/classes/#{c["k"]}"><span class="glyph">{c["h"]}</span><img class="cl-img" src="{OFF}{c["img"]}" alt="천상비M2 {E(c["n"])} 캐릭터" loading="lazy" onerror="this.remove()"><span class="cl-txt"><h3>{E(c["n"])}</h3><span class="mg">{E(c["mg"])}</span><p>{E(c["one"])}</p></span></a>' for c in D['classes'])
def r_rtg():
    return '\n'.join(f'<div class="rt"><span class="rt-h serif">{r["h"]}</span><b class="serif">{E(r["n"])}</b><p><span class="mute">오를 때</span> {E(r["up"])}</p><p><span class="mute">효과</span> {E(r["eff"])}</p></div>' for r in D['rtg'])
def r_gallery():
    return '\n'.join(f'<figure><img src="{OFF}{g["f"]}" alt="천상비M2 {E(g["c"])}" loading="lazy" onerror="this.closest(\'figure\').remove()"><figcaption>{E(g["c"])}</figcaption></figure>' for g in D['gallery'])

def r_classdetail():
    o = []
    for c in D['classes']:
        o.append(f'<article class="card cd-class" id="{c["k"]}"><img class="cdc-img" src="{OFF}{c["img"]}" alt="" loading="lazy" onerror="this.remove()"><div class="row" style="gap:16px;margin-bottom:8px"><span class="ic" style="width:52px;height:52px;font-size:24px">{c["h"]}</span><div><h2 style="margin:0">{E(c["n"])} <small class="mute serif" style="font-size:16px">· {E(c["one"])}</small></h2><div style="color:var(--red);font-weight:800;font-size:14px">대표 무공 · {E(c["mg"])}</div></div></div>'
                 f'<p>{E(c["d"])}</p><div class="row">' + ''.join(f'<span class="tag">{E(x)}</span>' for x in c['fit']) + '</div>'
                 f'<p class="note">스킬 목록 · 추천 장비 · 성장 순서는 출시 후 확인되는 대로 이 카드에 추가합니다.</p></article>')
    return '\n'.join(o)

ST = {'공식': 'j', 'CBT 확인': 'g', '이름 공개': '', '전작 기준': 'r'}
def r_systems():
    return '\n'.join(f'<article class="card" id="{s["k"]}"><div class="row" style="justify-content:space-between;margin-bottom:8px"><div class="row" style="gap:12px"><span class="ic">{s["h"]}</span><h3 style="margin:0">{E(s["n"])}</h3></div><span class="tag {ST[s["st"]]}">{E(s["st"])}</span></div><p style="margin:0">{E(s["d"])}</p></article>' for s in D['systems'])

def r_timeline():
    return '\n'.join(f'<li data-d="{t["d"]}"><time datetime="{t["d"]}">{int(t["d"][5:7])}월 {int(t["d"][8:])}일</time><b>{E(t["t"])}</b><p>{E(t["p"])}</p></li>' for t in D['timeline'])

R = {'RTG': r_rtg, 'GALLERY': r_gallery, 'START': r_start, 'REWARDS': r_rewards, 'COUPONS': r_coupons, 'CLASSCARDS': r_classcards, 'CLASSDETAIL': r_classdetail, 'SYSTEMS': r_systems, 'TIMELINE': r_timeline}

# ── 자산 ──
if os.path.exists(OUT):
    for x in os.listdir(OUT):
        if x in ('.git', 'CNAME'): continue
        p = os.path.join(OUT, x); shutil.rmtree(p) if os.path.isdir(p) else os.remove(p)
os.makedirs(os.path.join(OUT, 'assets'), exist_ok=True)
PL = [{'k': m['k'], 'u': m['u'], 'h': m['h'], 'sub': m.get('sub', ''), 'ic': m.get('ic', ''), 'g': m.get('g', ''), 'nomenu': m.get('nomenu', 0), 'kw': m['title']} for m in pages.values()]
js = 'window.D=' + json.dumps({k: D[k] for k in D}, ensure_ascii=False, separators=(',', ':')) + ';window.P=' + json.dumps(PL, ensure_ascii=False, separators=(',', ':')) + ';window.SITE_BASE=' + json.dumps(BASE) + ';\n' + open(os.path.join(SRC, 'app.js'), encoding='utf-8').read()
css = open(os.path.join(SRC, 'app.css'), encoding='utf-8').read()
def put(name, data):
    h = hashlib.sha1(data.encode()).hexdigest()[:8]
    fn = name.replace('.', f'.{h}.')
    open(os.path.join(OUT, 'assets', fn), 'w', encoding='utf-8').write(data)
    return '/assets/' + fn
JS, CSS = put('app.js', js), put('app.css', css)

# ── 공통 틀 ──
def menu_html():
    o = []
    for g, ks in MENU:
        o.append(f'<div class="dd"><button type="button" aria-haspopup="true">{g}</button><div class="ddm">' + ''.join(
            f'<a href="{pages[k]["u"]}"><span class="ic">{pages[k].get("ic","")}</span><span>{E(pages[k]["h"])}<small>{E(pages[k].get("sub",""))}</small></span></a>' for k in ks) + '</div></div>')
    return ''.join(o)
def drawer_html():
    return ''.join(f'<h4>{g}</h4>' + ''.join(f'<a href="{pages[k]["u"]}"><span class="ic">{pages[k].get("ic","")}</span><span>{E(pages[k]["h"])}<small>{E(pages[k].get("sub",""))}</small></span></a>' for k in ks) for g, ks in MENU)

SV = lambda d: f'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{d}</svg>'
I_HOME = SV('<path d="M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6h-6v6H4a1 1 0 01-1-1z"/>')
I_NOW = SV('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>')
I_HW = SV('<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>')
I_RW = SV('<rect x="3" y="8" width="18" height="13" rx="1"/><path d="M12 8v13M3 12h18M12 8S10 3 7.5 4 9 8 12 8zm0 0s2-5 4.5-4S15 8 12 8z"/>')
I_TALK = SV('<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>')
I_MENU = SV('<path d="M4 6h16M4 12h16M4 18h16"/>')
I_SEARCH = SV('<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>')

def ld(m):
    url = BASE + m['u']
    if m['k'] == 'home':
        d = [{"@context": "https://schema.org", "@type": "WebSite", "name": SITE, "alternateName": ["강호노트", "천상비M2 강호노트"], "url": BASE + '/', "inLanguage": "ko"},
             {"@context": "https://schema.org", "@type": "VideoGame", "name": "천상비M2", "genre": ["MMORPG", "무협"], "gamePlatform": ["Android", "iOS", "PC"], "publisher": {"@type": "Organization", "name": "세시소프트"}, "author": {"@type": "Organization", "name": "지앤아이소프트"}, "datePublished": "2026-12-08", "url": "https://cheonsangbim2.sesisoft.com/"}]
    else:
        d = [{"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "강호노트", "item": BASE + '/'}, {"@type": "ListItem", "position": 2, "name": m['h'], "item": url}]}]
    if m['k'] == 'faq':
        qa = re.findall(r'<summary>(.*?)</summary><div>(.*?)</div>', m['body'])
        d.append({"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": re.sub('<[^>]+>', '', a)}} for q, a in qa]})
    if m['k'] == 'schedule':
        d.append({"@context": "https://schema.org", "@type": "Event", "name": "천상비M2 정식 출시", "startDate": D['t']['launch'], "eventAttendanceMode": "https://schema.org/OnlineEventAttendanceMode", "eventStatus": "https://schema.org/EventScheduled", "location": {"@type": "VirtualLocation", "url": "https://cheonsangbim2.sesisoft.com/"}, "organizer": {"@type": "Organization", "name": "세시소프트", "url": "https://cheonsangbim2.sesisoft.com/"}})
    return '<script type="application/ld+json">' + json.dumps(d, ensure_ascii=False) + '</script>'

BANNER = {'start':'screenshot_landscape_02.jpg','name':'screenshot_highland_01.jpg','rewards':'screenshot_landscape_03.jpg','pc':'screenshot_city_01.jpg','now':'screenshot_training_02.jpg','classes':'screenshot_landscape_01.jpg','classes/test':'screenshot_training_01.jpg','systems':'screenshot_highland_01.jpg','schedule':'screenshot_city_01.jpg','homework':'screenshot_training_02.jpg','enhance':'screenshot_training_01.jpg','summon':'screenshot_landscape_03.jpg','daily':'screenshot_highland_01.jpg','vote':'screenshot_landscape_02.jpg','faq':'screenshot_city_01.jpg','backup':'screenshot_highland_01.jpg','about':'screenshot_landscape_01.jpg','contact':'screenshot_landscape_03.jpg','talk':'screenshot_city_01.jpg'}
def page_html(m):
    body = m['body']
    if m['path'] in BANNER:
        body = body.replace('<div class="ph">', f'<div class="ph banner" style="--b:url({OFF}{BANNER[m["path"]]})">', 1)
    for k, fn in R.items():
        body = body.replace('{{' + k + '}}', fn())
    url = BASE + m['u']
    og = f'{BASE}/img/og/{m["k"]}.png'
    verify = (f'<meta name="google-site-verification" content="{GSC}">' if GSC else '') + (f'<meta name="naver-site-verification" content="{NAVER}">' if NAVER else '')
    rel = ''
    if m['k'] not in ('home', 'privacy', 'terms'):
        sib = [k for g, ks in MENU for k in ks if m['path'] in ks for _ in [0]]
        rec = [x for x in ['enhance', 'rewards', 'classes/test', 'homework', 'start', 'summon'] if x != m['path']][:3]
        rel = '<div class="wrap" style="margin-top:30px"><div class="sh"><div><span class="k">MORE</span><h2 style="font-size:22px">같이 보면 좋은 페이지</h2></div></div><div class="grid">' + ''.join(
            f'<a class="tile" href="{pages[k]["u"]}"><span class="ic">{pages[k].get("ic","")}</span><div><h3>{E(pages[k]["h"])}</h3><p>{E(pages[k].get("sub",""))}</p></div></a>' for k in rec) + '</div></div>'
    return f'''<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{E(m["title"])}</title>
<meta name="description" content="{E(m["desc"])}">
<link rel="canonical" href="{url}">
{verify}
<meta name="theme-color" content="#0a0a0c">
<meta property="og:type" content="website"><meta property="og:site_name" content="{SITE}"><meta property="og:locale" content="ko_KR">
<meta property="og:title" content="{E(m["title"])}"><meta property="og:description" content="{E(m["desc"])}"><meta property="og:url" content="{url}"><meta property="og:image" content="{og}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/img/icon-180.png"><link rel="manifest" href="/manifest.webmanifest">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Serif+KR:wght@700;900&display=swap">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">
<link rel="stylesheet" href="{CSS}">
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client={ADS}" crossorigin="anonymous"></script>
{ld(m)}
</head>
<body data-page="{m["k"]}">
<a class="sr" href="#main">본문 바로 가기</a>
<header class="top"><div class="tin">
 <a class="brand" href="/" aria-label="강호노트 홈"><span class="seal">江湖</span><span><b>강호노트</b><small>천상비M2 팬 사이트</small></span></a>
 <nav class="menu" aria-label="주 메뉴">{menu_html()}</nav>
 <button class="tbtn" type="button" data-search aria-label="검색">{I_SEARCH}</button>
 <button class="tbtn" type="button" id="burger" aria-label="메뉴" aria-expanded="false">{I_MENU}</button>
</div></header>
<nav class="drawer" id="drawer" aria-label="전체 메뉴">{drawer_html()}</nav>
<div class="sov" id="sov" role="dialog" aria-label="페이지 검색"><div class="sbox"><input type="text" id="sq" placeholder="찾을 페이지 (예: 쿠폰, 숙제, 창)" autocomplete="off"><div class="sres" id="sres"></div></div></div>
<main id="main">
{body}
{rel}
</main>
<footer><div class="wrap">
 <div class="row" style="gap:12px"><span class="seal" style="width:30px;height:30px;font-size:11px">江湖</span><b class="serif" style="color:var(--ink)">강호노트</b><span>천상비M2 비공식 팬 사이트</span></div>
 <div class="fl"><a href="/about/">사이트 소개</a><a href="/contact/">문의 · 제보</a><a href="/privacy/">개인정보처리방침</a><a href="/terms/">이용약관</a><a href="/backup/">기록 백업</a><a href="https://cheonsangbim2.sesisoft.com/" target="_blank" rel="noopener">천상비M2 공식 홈페이지 ↗</a></div>
 <p class="tiny" style="margin:0">천상비M2 및 관련 명칭의 권리는 NEOWIZ · SESISOFT · GNISOFT에 있습니다. 강호노트는 게임사와 관계없는 팬 사이트입니다. 마지막 업데이트 {TODAY}</p>
</div></footer>
<nav class="tabbar" aria-label="빠른 이동">
 <a href="/">{I_HOME}<span>홈</span></a>
 <a href="/now/">{I_NOW}<span>할 일</span></a>
 <a href="/homework/">{I_HW}<span>숙제</span></a>
 <a href="/rewards/">{I_RW}<span>보상</span><i data-badge="rw" style="display:none"></i></a>
 <a href="/talk/">{I_TALK}<span>광장</span></a>
 <a href="#" onclick="document.getElementById('burger').click();return false">{I_MENU}<span>메뉴</span></a>
</nav>
<script src="{JS}" defer></script>
</body>
</html>'''

for m in pages.values():
    d = os.path.join(OUT, m['path'])
    os.makedirs(d, exist_ok=True)
    open(os.path.join(d, 'index.html'), 'w', encoding='utf-8').write(page_html(m))

# 404
nf = dict(pages['about']); nf.update(k='404', title='페이지를 찾을 수 없어요 | 강호노트', desc='주소가 바뀌었거나 없는 페이지입니다.', h='404', path='404',
          body='<div class="wrap" style="text-align:center;padding:80px 16px"><div class="seal" style="width:80px;height:80px;font-size:26px;margin:0 auto 20px">迷</div><h1>길을 잃으셨군요, 대협</h1><p class="lead" style="margin:0 auto 20px">주소가 바뀌었거나 없는 페이지입니다.</p><a class="btn" href="/">강호노트 홈으로</a></div>')
open(os.path.join(OUT, '404.html'), 'w', encoding='utf-8').write(page_html(nf).replace(f'<link rel="canonical" href="{BASE}/404/">', '<meta name="robots" content="noindex">'))

# 사이트맵 · robots · 매니페스트 · 서비스워커 · 파비콘 · ads.txt
pr = {'': '1.0', 'enhance': '0.9', 'pc': '0.9', 'summon': '0.8', 'rewards': '0.9', 'start': '0.9', 'classes': '0.9', 'classes/test': '0.8', 'systems': '0.8', 'schedule': '0.8', 'faq': '0.8', 'homework': '0.8', 'daily': '0.7', 'now': '0.7', 'vote': '0.6'}
open(os.path.join(OUT, 'sitemap.xml'), 'w').write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join(
    f'<url><loc>{BASE}{m["u"]}</loc><lastmod>{TODAY}</lastmod><priority>{pr.get(m["path"], "0.4")}</priority></url>\n' for m in pages.values()) + '</urlset>\n')
open(os.path.join(OUT, 'robots.txt'), 'w').write(f'User-agent: *\nAllow: /\nDisallow: /__stat/\nSitemap: {BASE}/sitemap.xml\n')
open(os.path.join(OUT, 'ads.txt'), 'w').write('google.com, pub-7676256918707971, DIRECT, f08c47fec0942fa0\n')
open(os.path.join(OUT, '.nojekyll'), 'w').write('')
open(os.path.join(OUT, 'manifest.webmanifest'), 'w', encoding='utf-8').write(json.dumps({"name": SITE, "short_name": "강호노트", "start_url": "/", "display": "standalone", "background_color": "#0a0a0c", "theme_color": "#0a0a0c", "lang": "ko",
    "icons": [{"src": "/img/icon-192.png", "sizes": "192x192", "type": "image/png"}, {"src": "/img/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any maskable"}]}, ensure_ascii=False))
open(os.path.join(OUT, 'sw.js'), 'w').write("const C='gh-" + hashlib.sha1((JS + CSS).encode()).hexdigest()[:8] + "';self.addEventListener('install',e=>self.skipWaiting());self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));"
    "self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;e.respondWith(fetch(r).then(res=>{const c=res.clone();caches.open(C).then(x=>x.put(r,c));return res}).catch(()=>caches.match(r)))});\n")
open(os.path.join(OUT, 'favicon.svg'), 'w').write('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect x="4" y="4" width="56" height="56" rx="10" fill="#d2402f" transform="rotate(-4 32 32)"/><text x="32" y="43" font-family="serif" font-weight="900" font-size="30" text-anchor="middle" fill="#fff4e6">江</text></svg>')
if os.environ.get('CNAME', '1') == '1':
    open(os.path.join(OUT, 'CNAME'), 'w').write(BASE.split('//')[1] + '\n')
print('pages', len(pages), JS, CSS)

# ── 하위 경로 배포(예: github.io/ganghonote) 지원: PREFIX=/ganghonote ──
PREFIX = os.environ.get('PREFIX', '').rstrip('/')
if PREFIX:
    segs = sorted({m['path'].split('/')[0] for m in pages.values() if m['path']} | {'assets', 'img', 'favicon.svg', 'manifest.webmanifest', 'sw.js', 'sitemap.xml'}, key=len, reverse=True)
    alt = '|'.join(re.escape(s) for s in segs)
    for f in glob.glob(os.path.join(OUT, '**', '*'), recursive=True):
        if not f.endswith(('.html', '.js', '.webmanifest')) or not os.path.isfile(f): continue
        t = open(f, encoding='utf-8').read()
        t = re.sub(r'((?:href|src|action)=["\'])/(?!/)', r'\1' + PREFIX + '/', t)          # 속성
        t = re.sub(r'(["\'])/(' + alt + r')\b', r'\1' + PREFIX + r'/\2', t)                 # 문자열 속 경로
        t = t.replace('"u":"/', '"u":"' + PREFIX + '/').replace('"start_url": "/"', '"start_url": "' + PREFIX + '/"')
        t = t.replace("window.SITE_BASE=", "window.PREFIX=" + json.dumps(PREFIX) + ";window.SITE_BASE=")
        open(f, 'w', encoding='utf-8').write(t)
    print('prefix', PREFIX)
