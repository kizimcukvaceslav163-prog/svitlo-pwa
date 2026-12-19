const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const {readFile} = require('node:fs/promises');
const http = require('node:http');
const path = require('node:path');
const {test} = require('node:test');
const {chromium} = require('playwright');

const root = path.resolve(__dirname, '..');
const types = {'.html':'text/html', '.css':'text/css', '.js':'text/javascript',
  '.webmanifest':'application/manifest+json','.png':'image/png'};
const baselineApp = process.env.BASELINE_REF
  ? execFileSync('git', ['show',process.env.BASELINE_REF+':app.js'], {cwd:root}) : null;

test('saved group survives a partial feed and PWA opens from cache with no network', {timeout: 35_000}, async t => {
  const server = http.createServer(async (req,res) => {
    const url = new URL(req.url, 'http://localhost');
    const name = url.pathname === '/svitlo/' ? 'index.html' : url.pathname.slice('/svitlo/'.length);
    if (!/^(?:[\w.-]+|icons\/\d+\.png)$/.test(name)) {res.writeHead(404);res.end();return;}
    try {
      const body = name === 'app.js' && baselineApp ? baselineApp : await readFile(path.join(root,name));
      res.writeHead(200,{'Content-Type':types[path.extname(name)]});res.end(body);
    } catch {res.writeHead(404);res.end();}
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>server.close());
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? {executablePath:process.env.CHROMIUM_PATH} : {});
  t.after(()=>browser.close());
  const context = await browser.newContext({locale:'uk-UA'});
  const page = await context.newPage();
  let showSaved = true;
  let requests = 0;
  const hours = type => Object.fromEntries(Array.from({length:24},(_,i)=>[i+1,type]));
  const now = new Date().toLocaleDateString('en-CA',{timeZone:'Europe/Kyiv'});
  const day = Date.parse(now+'T12:00:00Z')/1000;
  await context.route('https://raw.githubusercontent.com/**/kyiv-region.json',route=>{
    requests++;
    const groups = {'GPV1.1':hours('yes')};
    if(showSaved) groups['GPV2.2']=hours('no');
    return route.fulfill({json:{regionId:'kyiv-region',lastUpdateStatus:{ok:true},fact:{data:{[day]:groups}}}});
  });
  await page.goto('http://127.0.0.1:'+server.address().port+'/svitlo/');
  const status = page.locator('#status');
  const expectText = (selector, value) => page.waitForFunction(
    ([sel,text])=>document.querySelector(sel)?.textContent===text,[selector,value],{timeout:3500});
  const refresh = async () => {
    const before=requests;
    await page.locator('#refresh').click();
    await page.waitForFunction(()=>document.querySelector('#refresh')?.disabled===false);
    assert.ok(requests>before);
  };
  await expectText('#status','За графіком світло є');
  await page.locator('#settingsButton').click();
  await page.locator('#group').selectOption('2.2');
  await page.locator('#done').click();
  await expectText('#status','За графіком відключення');

  showSaved=false;
  await refresh();
  assert.match(await page.locator('#location').textContent(), /2\.2$/);
  assert.equal(await status.textContent(),'Немає графіка для збереженої групи');
  assert.equal(await page.locator('#next').textContent(),'');
  assert.equal(await page.locator('#cells b').evaluateAll(bars=>bars.every(b=>b.dataset.slot==='0')),true);
  await page.locator('#settingsButton').click();
  assert.equal(await page.locator('#group').inputValue(),'2.2');
  assert.equal(await page.locator('#group option[value="2.2"]').getAttribute('disabled'),'');
  await page.locator('#done').click();

  showSaved=true;
  await refresh();
  await expectText('#status','За графіком відключення');
  await page.evaluate(()=>navigator.serviceWorker.ready);
  await page.waitForFunction(()=>navigator.serviceWorker.controller!==null);
  const keys = await page.evaluate(()=>caches.keys());
  assert.equal(keys.some(key=>key.endsWith('/svitlo/|2')),true);

  await context.unroute('https://raw.githubusercontent.com/**/kyiv-region.json');
  await context.setOffline(true);
  await page.reload({waitUntil:'domcontentloaded'});
  await expectText('#status','Джерело недоступне');
  assert.match(await page.locator('#location').textContent(), /2\.2$/);
  assert.match(await page.locator('#cached').textContent(),/Збережено/);
  assert.equal(await page.locator('#cells b').evaluateAll(bars=>bars.every(b=>b.dataset.slot==='2')),true);
});
