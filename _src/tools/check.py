"""배포 전 자동 점검. 실패가 하나라도 있으면 종료 코드 1 → 배포 중단.
- 모든 페이지 PC(1280)·폰(390): 열림, 본문 있음, 자바스크립트 오류 없음, 가로 넘침 없음, 깨진 내부 링크 없음
- 체크·숙제·퀴즈 기록이 다른 페이지로 가도 남는지
- 경쟁 사이트 이름(금지어) 없는지
사용: python3 tools/check.py dist [--shots 폴더]"""
import asyncio, os, re, sys, threading, functools, http.server, socketserver, glob
from playwright.async_api import async_playwright

OUT = sys.argv[1] if len(sys.argv) > 1 else 'dist'
SHOTS = sys.argv[sys.argv.index('--shots') + 1] if '--shots' in sys.argv else None
PORT = 8833; PFX = os.environ.get('PREFIX', ''); U = f'http://127.0.0.1:{PORT}' + PFX
BAN = ['mumuplayer', '\ubba4\ubba4\ud50c\ub808\uc774\uc5b4']  # 경쟁 · 참고 사이트 이름 (출처로도 쓰지 않음)
fails = []

def serve():
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    socketserver.TCPServer.allow_reuse_address = True
    s = socketserver.ThreadingTCPServer(('127.0.0.1', PORT), functools.partial(Q, directory=OUT))
    threading.Thread(target=s.serve_forever, daemon=True).start(); return s

def paths():
    r = []
    for f in glob.glob(os.path.join(OUT, '**', 'index.html'), recursive=True):
        rel = os.path.relpath(os.path.dirname(f), OUT)
        if PFX: rel = os.path.relpath(rel, PFX.strip('/')) if rel.startswith(PFX.strip('/')) else None
        if rel is None: continue
        r.append('/' if rel == '.' else '/' + rel + '/')
    return sorted(r)

def banned():
    for f in glob.glob(os.path.join(OUT, '**', '*'), recursive=True):
        if os.path.isfile(f) and f.endswith(('.html', '.js', '.xml', '.txt', '.json', '.webmanifest')):
            t = open(f, encoding='utf-8', errors='ignore').read().lower()
            for x in BAN:
                if x.lower() in t: fails.append(f'금지어 「{x}」: {f}')
            if f.endswith('.js') and re.search(r'(?<![\w.])(alert|prompt|confirm)\(', t): fails.append(f'팝업창(alert/prompt/confirm) 사용: {f}')

async def main():
    banned()
    srv = serve(); ps = paths(); known = set(ps)
    root = os.path.join(OUT, PFX.strip('/')) if PFX else OUT
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for w, h in [(1280, 860), (390, 844)]:
            ctx = await b.new_context(viewport={'width': w, 'height': h}, timezone_id='Asia/Seoul', locale='ko-KR', device_scale_factor=1 if w > 500 else 2, is_mobile=w < 500, has_touch=w < 500)
            await ctx.route(re.compile(r'^https?://(?!127\.0\.0\.1)'), lambda r: r.abort())
            pg = await ctx.new_page(); errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)[:160]))
            for u in ps:
                errs.clear()
                await pg.goto(U + u); await pg.wait_for_timeout(350)
                info = await pg.evaluate("({t:document.querySelector('main').innerText.length,sw:document.documentElement.scrollWidth,h1:!!document.querySelector('h1'),links:[...document.querySelectorAll('a[href^=\"/\"]')].map(a=>a.getAttribute('href'))})")
                if info['t'] < 200: fails.append(f'[{w}] {u}: 본문이 너무 짧음 {info["t"]}')
                if not info['h1']: fails.append(f'[{w}] {u}: h1 없음')
                if info['sw'] > w + 1: fails.append(f'[{w}] {u}: 가로 넘침 {info["sw"]}px')
                for l in info['links']:
                    l2 = l.split('#')[0]
                    if PFX and l2.startswith(PFX): l2 = l2[len(PFX):] or '/'
                    if l2 and l2 not in known and not os.path.exists(os.path.join(root, l2.lstrip('/'))): fails.append(f'[{w}] {u}: 깨진 링크 {l}')
                if errs: fails.append(f'[{w}] {u}: JS 오류 {errs}')
                if SHOTS:
                    os.makedirs(SHOTS, exist_ok=True)
                    await pg.screenshot(path=os.path.join(SHOTS, f'{w}{u.strip("/").replace("/", "-") or "home"}.png'), full_page=True)
            # 기록 유지: 체크 → 다른 페이지 → 돌아와도 남아 있는지
            await pg.goto(U + '/start/'); await pg.click('.chk[data-id="s_cls"]'); await pg.goto(U + '/now/'); await pg.goto(U + '/start/')
            if not await pg.evaluate("document.querySelector('.chk[data-id=\"s_cls\"]').classList.contains('done')"): fails.append(f'[{w}] 체크 기록이 페이지 이동 후 사라짐')
            await pg.goto(U + '/homework/'); await pg.click('.chk.hw >> nth=0'); await pg.goto(U + '/'); await pg.goto(U + '/homework/')
            if not await pg.evaluate("document.querySelector('.chk.hw').classList.contains('done')"): fails.append(f'[{w}] 숙제 기록이 사라짐')
            await pg.click('#hwAddC'); await pg.fill('#hwName input', '부캐테스트'); await pg.click('#hwName button.btn:not(.ghost)')
            if '부캐테스트' not in await pg.evaluate("document.querySelector('#hwChars').innerText"): fails.append(f'[{w}] 숙제 캐릭터 추가 안 됨')
            await pg.goto(U + '/daily/')
            for i in range(5):
                await pg.click('.qopt >> nth=0'); await pg.click('#qn')
            if not await pg.evaluate("!!document.querySelector('#qShare')"): fails.append(f'[{w}] 퀴즈 결과 화면이 안 나옴')
            await pg.goto(U + '/classes/test/')
            for i in range(6): await pg.click('.qopt >> nth=1')
            if not await pg.evaluate("!!document.querySelector('#tShare')"): fails.append(f'[{w}] 직업 테스트 결과가 안 나옴')
            await pg.goto(U + '/enhance/'); await pg.wait_for_timeout(300)
            k = await pg.evaluate("[document.querySelector('#kTry').textContent,document.querySelector('#kOk').textContent]")
            if '-' in k[0] or '%' not in k[1]: fails.append(f'[{w}] 강화 계산 결과 없음 {k}')
            for i in range(3): await pg.click('#enTry')
            await pg.goto(U + '/summon/'); await pg.wait_for_timeout(200)
            if await pg.evaluate("document.querySelector('#sm1').textContent") != '19.8%': fails.append(f'[{w}] 소환 계산 틀림')
            if errs: fails.append(f'[{w}] 상호작용 중 JS 오류 {errs}')
            if SHOTS:
                await pg.goto(U + '/'); await pg.wait_for_timeout(300); await pg.screenshot(path=os.path.join(SHOTS, f'{w}home-used.png'), full_page=True)
            await ctx.close()
        await b.close()
    srv.shutdown()
    print(f'점검 {len(ps)}페이지 × 2화면')
    if fails:
        print('\n'.join('✗ ' + f for f in fails)); sys.exit(1)
    print('✓ 모두 통과')

asyncio.run(main())
