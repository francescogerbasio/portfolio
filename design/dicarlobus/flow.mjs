// node ~/.claude/skills/mobile-studio/scripts/check.mjs public/prototypes/dicarlobus/index.html --flow design/dicarlobus/flow.mjs
import assert from 'node:assert/strict';
const go = (p, h) => p.evaluate((x) => { location.hash = x; }, h);
const rows = (p) => p.locator('main ul li b').allTextContents();
const fill = async (p) => { await p.getByLabel('Nome e cognome').fill('Prova <i>'); await p.getByLabel('Email per la ricevuta').fill('prova@example.com'); };
export async function ticket(page, shot) {
  await go(page, '#/prenota'); assert.deepEqual(await rows(page), ['11:55 – 15:00', '03:30 – 06:25', '05:45 – 09:10']);
  await page.getByRole('button', { name: '1 passeggero' }).tap(); await page.getByRole('button', { name: 'Aggiungi un passeggero' }).tap(); await shot('people'); await page.getByRole('button', { name: 'Fatto' }).tap();
  await page.getByRole('link', { name: 'Acquista 39,80 €' }).tap();
  const pay = page.getByRole('button', { name: 'Paga 39,80 €' });
  await pay.tap(); await page.getByText('Scrivi il nome di chi viaggia.').waitFor(); assert.equal(await page.evaluate(() => document.activeElement.id), 'name'); await shot('errors');
  await fill(page); assert.equal(await page.locator('.err').count(), 0); await shot('checkout');
  await pay.tap(); await page.getByText('DEMO 042', { exact: true }).waitFor(); await page.getByText('Prova <i> e un’altra persona').waitFor(); await shot('ticket');
  await page.getByRole('link', { name: 'Cambia corsa' }).tap(); await page.getByRole('button', { name: /Martedì 29 dicembre/ }).tap(); await page.getByRole('button', { name: 'sabato 2 gennaio' }).tap(); await shot('change');
  await page.getByRole('button', { name: /^07:25/ }).tap(); await page.getByRole('heading', { name: '07:25 – 10:45' }).waitFor(); await shot('changed');
  await page.getByRole('button', { name: 'Annulla' }).tap(); await page.getByRole('heading', { name: '10:15 – 13:40' }).waitFor();
  await go(page, '#/viaggi'); assert.deepEqual(await rows(page), ['Pescara – Fiumicino']);
}
export async function passFlow(page, shot) {
  await go(page, '#/prenota'); await page.getByRole('button', { name: 'Abbonamenti' }).tap(); await page.getByText('12:30 – 13:00').waitFor(); await page.getByText('Parte tra 2 h 49 min').waitFor(); await shot('blue');
  await page.getByRole('link', { name: 'Scegli l’abbonamento' }).tap(); await shot('choose'); await page.getByLabel(/Settimanale/).tap();
  await page.getByRole('link', { name: 'Vai al pagamento' }).tap(); await page.getByText('sabato 2 gennaio').waitFor(); await fill(page); await page.getByRole('button', { name: 'Paga 10,20 €' }).tap(); await page.getByText('DEMO 042', { exact: true }).waitFor(); await shot('pass');
  await go(page, '#/prenota'); await page.getByRole('link', { name: 'Mostra l’abbonamento' }).waitFor(); await go(page, '#/viaggi'); await shot('mine');
}
export async function timetable(page, shot) {
  await go(page, '#/prenota'); await page.getByRole('button', { name: 'Abbonamenti' }).tap(); await page.getByRole('link', { name: /^20:30/ }).tap();
  await page.locator('li.end', { hasText: '21:00' }).waitFor(); assert.equal(await page.locator('ol li').first().innerText().then((s) => s.includes('20:30')), true); await shot('stops');
  await page.getByRole('button', { name: 'Indietro' }).tap(); await page.getByRole('button', { name: 'Inverti partenza e arrivo' }).tap();
  await page.getByText('14:30 – 14:50').waitFor(); // no school on 29 December: run 4, not 4A
  await page.getByRole('button', { name: /mar 29 dic/ }).tap(); assert.equal(await page.getByRole('button', { name: 'domenica 3 gennaio' }).isDisabled(), true); await shot('calendar');
  await page.getByRole('button', { name: 'giovedì 7 gennaio' }).tap(); assert.deepEqual(await rows(page), ['06:55 – 07:25', '15:00 – 15:30', '15:15 – 15:40', '18:30 – 18:50', '22:55 – 23:25']);
}
export async function sunday(page, shot) {
  await go(page, '#/prenota'); await page.getByRole('button', { name: /mar 29 dic/ }).tap(); await page.getByRole('button', { name: 'domenica 3 gennaio' }).tap(); assert.equal((await rows(page)).length, 5);
  await page.getByRole('button', { name: 'Abbonamenti' }).tap(); await page.getByText('Nessuna corsa domenica 3 gennaio').waitFor(); await shot('none');
  await page.getByRole('button', { name: 'Vedi lunedì 4 gennaio' }).tap(); assert.equal((await rows(page)).length, 5);
}
export async function stops(page, shot) {
  await go(page, '#/prenota'); await page.getByRole('link', { name: /^a Fiumicino/ }).tap(); await shot('pick'); await page.getByRole('button', { name: /^Roma/ }).tap();
  await page.getByText('Orari non inclusi nel prototipo').waitFor(); await shot('missing'); await page.getByRole('button', { name: /^Torna a Pescara/ }).tap();
  await page.getByRole('link', { name: /^da Pescara/ }).tap(); await page.getByRole('button', { name: /^Fiumicino/ }).tap(); await page.getByRole('link', { name: /^da Fiumicino/ }).waitFor(); await page.getByText('11:00 – 14:15').waitFor();
}
export async function payError(page, shot) {
  await page.evaluate(() => { q.set('state', 'payerror'); location.hash = '#/acquista/2026-12-30/05:45'; }); await fill(page); const pay = page.getByRole('button', { name: 'Paga 19,90 €' });
  await pay.tap(); await page.getByText('Non ti abbiamo addebitato niente').waitFor(); await shot('failed'); await pay.tap(); await page.getByText('DEMO 042', { exact: true }).waitFor();
}
