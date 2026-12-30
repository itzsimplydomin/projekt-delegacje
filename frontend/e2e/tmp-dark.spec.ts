import { test } from '@playwright/test';
import { loginAs } from './helpers';
import { ADMIN } from './mockApi';

async function pixels(page: import('@playwright/test').Page, buf: Buffer, pts: [number, number][]) {
  const p2 = await page.context().newPage();
  await p2.goto('about:blank');
  const out = await p2.evaluate(async ({ b64, pts }) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const g = c.getContext('2d')!; g.drawImage(img, 0, 0);
    return pts.map(([x, y]) => Array.from(g.getImageData(x, y, 1, 1).data.slice(0, 3)));
  }, { b64: buf.toString('base64'), pts });
  await p2.close();
  return out;
}

for (const theme of ['dark'] as const) {
  test(`tile color over time ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.addInitScript((v) => localStorage.setItem('delegacje.theme', v), theme);
    await loginAs(page, ADMIN);
    await page.waitForTimeout(1500);
    await page.getByRole('link', { name: 'Ustawienia' }).first().click();
    await page.waitForTimeout(1500);
    await page.getByRole('link', { name: 'Delegacje' }).first().click();
    const pts: [number, number][] = [[900, 340], [900, 480], [700, 640], [150, 300]]; // toolbar, kafelek sumy, tabela, sidebar
    const log: string[] = [];
    let elapsed = 0;
    for (const t of [50, 150, 250, 350, 450, 600, 800, 1000, 1400, 2000]) {
      await page.waitForTimeout(t - elapsed); elapsed = t;
      const buf = await page.screenshot();
      log.push(`${t}ms ${JSON.stringify(await pixels(page, buf, pts))}`);
    }
    console.log(theme + '\n' + log.join('\n'));
  });
}
