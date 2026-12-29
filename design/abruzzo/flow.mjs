// node ~/.agents/skills/mobile-studio/scripts/check.mjs public/prototypes/abruzzo/index.html --flow design/abruzzo/flow.mjs
import assert from 'node:assert/strict';
const names = (p) => p.locator('main h2:visible a, main h3:visible').allTextContents();
const go = (p, h) => p.evaluate((x) => { location.hash = x; }, h);
export async function start(page, shot) {
  await go(page, '#/benvenuto'); await page.getByLabel('Concerti').tap(); await shot('welcome');
  await page.getByRole('link', { name: 'Vedi gli eventi' }).tap();
  await page.getByRole('heading', { name: 'Sabato 24 agosto' }).waitFor();
  assert.equal((await names(page)).length, 4);
  await page.getByRole('button', { name: /^Mare/ }).tap(); assert.deepEqual(await names(page), ['Papà ti salvo io']);
  await page.getByRole('button', { name: /^Mare/ }).tap();
}
export async function detailAndBack(page, shot) {
  await go(page, '#/eventi'); await page.getByRole('link', { name: 'Festival del Peperone Dolce' }).tap();
  await page.getByText('Navetta per il centro', { exact: false }).waitFor();
  await page.getByRole('button', { name: 'Salva', exact: true }).tap(); await page.getByRole('button', { name: 'Salvato' }).waitFor(); await shot('detail');
  await page.getByRole('button', { name: 'Indietro' }).tap(); await page.getByRole('heading', { name: 'Sabato 24 agosto' }).waitFor();
}
export async function calendar(page, shot) {
  await go(page, '#/eventi'); await page.getByRole('button', { name: 'Scegli un altro giorno' }).tap(); await shot('calendar');
  await page.getByRole('button', { name: /^Lunedì 26 agosto/ }).tap(); await page.getByText('Achille Lauro e Rose Villain').waitFor();
  await page.getByRole('button', { name: /^Mare/ }).tap(); await page.getByText('Niente al mare').waitFor(); await shot('zone-empty');
  await page.getByRole('button', { name: 'Mostra tutta la regione' }).tap(); assert.equal((await names(page)).length, 2);
}
export async function savedUndo(page, shot) {
  await go(page, '#/salvati'); await page.getByRole('heading', { name: 'Salvati' }).waitFor();
  const n = (await names(page)).length;
  await page.getByRole('button', { name: 'Salva Veneralia' }).tap(); assert.equal((await names(page)).length, n - 1); await shot('undo');
  await page.getByRole('button', { name: 'Annulla' }).tap(); assert.equal((await names(page)).length, n);
  for (let i = 0; i < n; i++) await page.locator('main [data-save]').first().tap();
  await page.getByText('Non hai ancora salvato niente').waitFor(); await shot('empty');
}
export async function search(page, shot) {
  await go(page, '#/cerca'); await page.getByLabel('Evento, paese o tipo').fill('aquila'); assert.equal((await names(page)).length, 2); await shot('results');
  await page.getByLabel('Evento, paese o tipo').fill('<b>x'); await page.getByText('Nessun risultato per “<b>x”').waitFor(); await shot('none');
}
export async function publish(page, shot) {
  await go(page, '#/pubblica'); const send = page.getByRole('button', { name: 'Pubblica evento' });
  await send.tap(); await page.getByText('Scegli una zona.').waitFor(); assert.equal(await page.evaluate(() => document.activeElement.id), 'name'); await shot('errors');
  await page.getByLabel('Nome dell’evento').fill('Prova <i>'); await page.getByLabel('Paese o città').fill('Vasto');
  await page.getByLabel('Mare', { exact: true }).tap(); await page.getByLabel('Giorno').fill('2024-08-25'); await page.getByLabel('Inizio').fill('20:00'); assert.equal(await page.locator('.err').count(), 0);
  await send.tap(); await page.getByRole('heading', { name: 'Domenica 25 agosto' }).waitFor(); await page.getByText('Prova <i>').waitFor(); await shot('published');
}
