// Run against the local production preview on port 4400, like qa-fit.mjs.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
try {
  for (const [width, reducedMotion] of [[320, 'reduce'], [390, 'no-preference'], [1440, 'no-preference']]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion, hasTouch: width < 768 });
    if (width >= 768) await page.addInitScript(() => sessionStorage.setItem('qa-seen', '1'));
    await page.goto('http://127.0.0.1:4400/');
    await page.evaluate(() => document.fonts.ready);
    if (width < 768) assert.equal(await page.locator('#loader').isVisible(), false);
    const heading = page.getByRole('heading', { level: 1 });
    assert.equal(await heading.count(), 1);
    assert.equal(await heading.getAttribute('aria-label'), 'I design interfaces. I break them, too.');
    const inspect = page.getByRole('button', { name: 'Inspect', exact: true });
    await inspect.click();
    assert.equal(await inspect.getAttribute('aria-pressed'), 'true');
    const live = page.locator('.qa-tag--live:visible');
    if (await live.count()) {
      assert.ok(width >= 768, 'live annotation must not overlap phone navigation');
      const { x, width: tagWidth } = await live.boundingBox();
      assert.ok(x + tagWidth <= width, 'live annotation fits the viewport');
    }
    await inspect.click();
    assert.equal(await page.locator('.project__link').count(), 5);
    const sections = await page.locator('main > section[aria-labelledby]').evaluateAll(
      nodes => nodes.map(node => node.getAttribute('aria-labelledby'))
    );
    assert.deepEqual(sections, ['work-title', 'ai-work-title', 'credits-title', 'facts-title', 'tester-title', 'playground-title']);

    await page.getByRole('link', { name: 'Try the QA demo' }).click();
    const demo = page.locator('#playground');
    await page.waitForFunction(() => document.querySelector('#playground').getBoundingClientRect().top <= 90, null, { timeout: 5000 });
    const { y, height } = await demo.boundingBox();
    const footer = await page.getByRole('contentinfo').boundingBox();
    assert.ok(Math.abs(footer.y - (y + height)) < 1, 'demo meets the footer without a blank strip');
    assert.ok(await demo.evaluate(el => el.scrollWidth <= el.clientWidth), 'demo fits the viewport');
    const fit = demo.getByRole('checkbox', { name: 'Fit to text' });
    assert.ok(await demo.getByRole('radio', { name: 'Italian' }).isChecked());
    const clips = () => demo.locator('.sample:visible').evaluate(el => el.scrollWidth > el.clientWidth);
    for (const [language, label, overflow] of [
      ['Italian', 'Riprendi la partita', true],
      ['English', 'Resume game', false],
      ['Spanish', 'Reanudar partida', true],
    ]) {
      await demo.getByRole('radio', { name: language }).check();
      assert.equal(await demo.locator('.sample:visible').innerText(), label);
      assert.equal(await clips(), overflow, language);
      assert.match(await demo.getByRole('status').innerText(), overflow ? /clipped/i : /fits/i);
      await fit.focus();
      await page.keyboard.press('Space');
      assert.equal(await clips(), false, language);
      assert.ok(await demo.evaluate(el => el.scrollWidth <= el.clientWidth), 'expanded button fits');
      assert.match(await demo.getByRole('status').innerText(), /fits/i);
      await page.keyboard.press('Space');
      assert.equal(await clips(), overflow);
    }
    if (width >= 768) {
      const cover = page.locator('[data-preview-box]');
      await page.locator('.credit[data-preview]').first().hover();
      await cover.waitFor({ state: 'visible', timeout: 2000 });
      await page.mouse.move(1, 1);
      assert.equal(await cover.isVisible(), false, 'the cover only belongs over a credit');
    }
    await page.close();
    console.log(`Home: ${width}px passed`);
  }
} finally {
  await browser.close();
}
