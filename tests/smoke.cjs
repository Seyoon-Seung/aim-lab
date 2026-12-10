/* 스모크 테스트 — 실행: npm test  (Playwright + Chromium 필요)
   정적 서버를 직접 띄워 PC·모바일 화면에서 전 모드 실행, 반응 측정 완주,
   서비스 워커/매니페스트/오프라인 재로드, 콘솔 오류·404 여부를 검사한다. */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium, devices } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };

const server = http.createServer((req, res) => {
  const rel = decodeURIComponent(req.url.split('?')[0]);
  const file = path.join(ROOT, rel.endsWith('/') ? rel + 'index.html' : rel);
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': (TYPES[path.extname(file)] || 'application/octet-stream') + '; charset=utf-8' });
  fs.createReadStream(file).pipe(res);
});

let failed = 0;
const check = (ok, msg) => { console.log((ok ? 'PASS ' : 'FAIL ') + msg); if (!ok) failed++; };

(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();

  for (const [name, opts] of [['PC', { viewport: { width: 1280, height: 800 } }], ['iPhone 13', { ...devices['iPhone 13'] }], ['폰 가로', { ...devices['iPhone 13 landscape'] }]]) {
    const ctx = await browser.newContext(opts);
    const page = await ctx.newPage();
    const errors = [], notFound = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    page.on('response', (r) => r.status() >= 400 && notFound.push(r.status() + ' ' + r.url()));

    // 손상된 저장 설정에도 앱이 떠야 한다
    await page.addInitScript(() => { if (!localStorage.getItem('seeded')) { localStorage.setItem('seeded', '1'); localStorage.setItem('settings', '{"difficulty":"zzz","duration":999}'); } });
    await page.goto(url);
    await page.waitForFunction(() => navigator.serviceWorker.ready.then(() => true));
    check(await page.isVisible('.mode-grid'), `${name}: 홈 화면 표시`);

    // 플릭·그리드샷·트래킹: 난이도별로 시작 → 카운트다운 후 중단
    for (const mode of ['flick', 'grid', 'tracking']) {
      for (const diff of ['쉬움', '보통', '어려움']) {
        await page.click(`[data-mode=${mode}]`);
        await page.click(`.seg-group[data-opt=difficulty] button >> text=${diff}`);
        await page.click('#btn-start');
        await page.waitForTimeout(3700);
        const box = await page.locator('#canvas').boundingBox();
        await page.mouse.click(box.x + 60, box.y + 60);
        await page.click('#btn-stop');
      }
    }
    check(true, `${name}: 3개 모드 × 3개 난이도 실행`);

    // 시각 반응 5라운드 완주 → 결과 화면
    await page.click('[data-mode=reaction]');
    await page.click('.seg-group[data-opt=rounds] button >> text=5');
    await page.click('#btn-start');
    for (let i = 0; i < 5; i++) {
      await page.waitForSelector('#reaction-box[data-s=go]', { timeout: 6000 });
      await page.waitForTimeout(150);
      await page.dispatchEvent('#reaction-box', 'pointerdown', { button: 0 });
      if (i < 4) { await page.waitForTimeout(450); await page.dispatchEvent('#reaction-box', 'pointerdown', { button: 0 }); }
    }
    await page.waitForSelector('#result:not(.hidden)');
    check(await page.isVisible('.gauge'), `${name}: 반응 결과·게이지 표시`);

    // PWA: 매니페스트 + 오프라인 재로드
    const manifest = await page.evaluate(() => fetch(document.querySelector('link[rel=manifest]').href).then((r) => r.json()));
    check(manifest.short_name === 'AIM LAB', `${name}: 매니페스트`);
    await ctx.setOffline(true);
    await page.reload();
    check(await page.isVisible('.mode-grid'), `${name}: 오프라인 재로드`);
    await ctx.setOffline(false);

    check(errors.length === 0, `${name}: 콘솔 오류 없음 ${errors.join(' | ')}`);
    check(notFound.length === 0, `${name}: 4xx/5xx 없음 ${notFound.join(' | ')}`);
    await ctx.close();
  }

  await browser.close();
  server.close();
  console.log(failed ? `\n${failed}개 실패` : '\n모두 통과');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
