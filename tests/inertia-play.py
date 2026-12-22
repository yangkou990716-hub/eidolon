"""Replay the offline blockout without game hooks. Requires Playwright Chromium."""
import os
from time import monotonic
from pathlib import Path
from playwright.sync_api import sync_playwright

url = Path('dist/index.html').resolve().as_uri() + '#inertia'
routes = ['2','2咬3','12翻3','12逆13','21122','1133離112','122翻23123','113逆23翻132']
# 手動選定的誤判。每條都要實際停在斷開的岸前，再從暫停選單重走。
misses = [
    ['1'], ['23','2咬1112'], ['13','22'], ['1213','21逆13'],
    ['3112','22121'], ['1133112','11離33112'], ['12111','122翻31'],
    ['211','113逆23翻123']
]
walk = {'咬':'走到離合臺','翻':'走上鉸橋','離':'走到離合臺','逆':'走到逆齒廊'}
actions = {'咬':'咬合輪軸','翻':'翻橋','離':'分離輪軸','逆':'轉動逆齒'}
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),
        args=['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
    page = browser.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type=='error' else None)
    page.goto(url)
    dock = page.locator('#dock')
    dock.locator('button').first.wait_for()
    save = page.evaluate("localStorage.getItem('eidolon.infinite.3')")

    def tap(text):
        dock.get_by_role('button',name=text,exact=True).tap()

    def finish_action():
        page.wait_for_function("!document.querySelector('#dock').childElementCount")
        page.wait_for_function("document.querySelector('#dock').childElementCount>0")

    def touch(kind,*points):
        cdp.send('Input.dispatchTouchEvent',dict(type='touch'+kind,
            touchPoints=[dict(x=x,y=y,id=i) for i,(x,y) in enumerate(points)]))

    # Long press with actual touch events, then cancel without moving the platform.
    cdp = page.context.new_cdp_session(page)
    button = dock.get_by_text('推二段').bounding_box()
    touch('Start',(button['x']+22,button['y']+20))
    page.get_by_text('預演',exact=True).wait_for()
    touch('End')
    page.get_by_text('預演',exact=True).wait_for(state='hidden')
    assert '走向對岸' not in dock.inner_text()
    tap('推二段')
    finish_action()
    assert '走向對岸' in dock.inner_text()
    page.locator('#undo').tap()
    page.wait_for_function("!document.querySelector('#dock').textContent.includes('走向對岸')")
    page.locator('#pause').tap()
    page.get_by_text('繼續走').tap()

    def follow(path):
        for command in path:
            if command.isdigit():
                tap('推'+'一二三'[int(command)-1]+'段')
                finish_action()
            else:
                tap(walk[command])
                tap(actions[command])
                finish_action()
                tap('走回轉臺')
                dock.get_by_text('推一段',exact=True).wait_for()

    for stage,path in enumerate(routes,1):
        page.wait_for_function("n=>document.querySelector('#number').innerText.includes('臺　'+n+' ／')",arg=stage)
        if stage==3:
            page.set_viewport_size(dict(width=844,height=390))
            page.locator('#overview').tap()
            page.locator('#overview').tap()
        if stage==4:
            page.set_viewport_size(dict(width=320,height=568))
        if stage==6:
            page.set_viewport_size(dict(width=390,height=844))
            touch('Start',(145,420),(245,420))
            touch('Move',(105,420),(285,420))
            touch('End')
            touch('Start',(200,400))
            touch('Move',(250,415))
            touch('End')
            page.keyboard.press('r')
        start = monotonic()
        for i,attempt in enumerate(misses[stage-1]):
            follow(attempt)
            assert '走向對岸' not in dock.inner_text(), (stage,attempt)
            if stage>1:
                meter = page.locator('#meter')
                assert '刻' in meter.inner_text()
                assert meter.bounding_box()['x']+meter.bounding_box()['width']<=page.viewport_size['width']
            if i==0 and os.getenv('QA'):
                page.screenshot(path=Path(os.environ['QA'],str(stage)+'.png'))
            page.locator('#pause').tap()
            page.get_by_text('重走本題',exact=True).tap()
            dock.get_by_text('推一段',exact=True).wait_for()
        follow(path)
        if stage==1:
            stick = page.locator('#stick').bounding_box()
            x,y = stick['x']+stick['width']/2,stick['y']+stick['height']/2
            touch('Start',(x,y))
            touch('Move',(x+40,y))
            page.wait_for_function("document.querySelector('#number').innerText.includes('臺　2')")
            touch('End')
        else:
            tap('走向對岸')
        if stage<8:
            page.wait_for_function("n=>document.querySelector('#number').innerText.includes('臺　'+n+' ／')",arg=stage+1)
        else:
            dock.get_by_text('回到標題',exact=True).wait_for()
        print(stage,path,'實耗秒數',round(monotonic()-start,1),'試錯',len(misses[stage-1]),flush=True)
    page.get_by_text('水面上，多了一點燈光。',exact=True).wait_for()
    assert not page.get_by_text('對岸的燈還沒亮。',exact=True).count()
    assert page.evaluate("localStorage.getItem('eidolon.infinite.3')")==save
    assert not errors,errors
    browser.close()
