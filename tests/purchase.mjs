// Run against the built preview. The wallet is mocked so no actual balance changes.
import { chromium } from 'playwright'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

const rules = JSON.parse(await readFile(new URL('../math/fixtures/rules.json', import.meta.url), 'utf8'))
const browser = await chromium.launch({ channel: 'msedge', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage()
  const bets = []
  const errors = []
  let balance = 90000
  page.setDefaultTimeout(12000)
  page.on('pageerror', error => errors.push(error.message))
  await page.route('**/demo/*', async route => {
    const path = new URL(route.request().url()).pathname
    const wallet = { balance, round: null }
    if (path === '/demo/auth') {
      Object.assign(wallet, rules, { session: 'purchase-test', currency: 'CR', decimals: 2, levels: [100, 200] })
    } else if (path === '/demo/play') {
      const { mode, bet } = route.request().postDataJSON()
      bets.push(mode)
      balance -= rules.costs[mode] * bet
      wallet.balance = balance
      wallet.round = { mode, bet, payout: 0, events: [{ type: 'finalWin', amount: 0, presentation: 'return' }] }
    }
    await route.fulfill({ json: wallet })
  })
  await page.goto(process.env.VIGIL_PREVIEW || 'http://127.0.0.1:5188')
  const buy = page.locator('.buy')
  const spin = page.locator('.spin[aria-label="Spin"]:enabled')
  const feature = page.locator('.option').filter({ hasText: 'Feature Spin' })
  const reset = page.getByRole('button', { name: 'Return to base', exact: true })
  const idle = async () => spin.waitFor()
  await idle()
  for (const [width, height] of [[1366, 768], [390, 844], [568, 320]]) {
    await page.setViewportSize({ width, height })
    await buy.click()
    assert.equal(await page.locator('.option').count(), 5)
    assert.equal(await page.locator('.option').filter({ hasText: 'Regular Bonus' }).locator('.s9').count(), 3)
    assert.equal(await page.locator('.option').filter({ hasText: 'Super Bonus' }).locator('.s9').count(), 4)
    assert.equal(await page.locator('.option').last().isDisabled(), true)
    assert.match(await feature.innerText(), /20\.00 CR/)
    assert.ok(await page.locator('dialog').evaluate(d => d.scrollWidth <= d.clientWidth))
    await feature.click()
    assert.equal(await page.locator('dialog').count(), 0)
    assert.match(await buy.innerText(), /20\.00 CR/)
    assert.equal(await page.getByRole('button', { name: 'Autoplay' }).isDisabled(), true)
    const cancel = await reset.boundingBox()
    const button = await spin.boundingBox()
    assert.ok((cancel.x >= button.x + button.width || cancel.y >= button.y + button.height) && cancel.x + cancel.width <= width+1 && cancel.x >= width / 2, 'Cancel and Spin must not overlap')
    await reset.click()
    assert.equal(await reset.count(), 0)
  }
  await buy.click()
  await page.locator('.option').filter({ hasText: 'Super Bonus' }).click()
  assert.match(await buy.innerText(), /250\.00 CR/)
  await page.getByRole('button', { name: 'Raise bet' }).click()
  assert.equal(await reset.count(), 0)
  await buy.click()
  assert.match(await feature.innerText(), /40\.00 CR/)
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Lower bet' }).click()
  assert.deepEqual(bets, [])
  await buy.click()
  await feature.click()
  for (let i = 0; i < 2; i++) {
    await spin.click()
    await idle()
    assert.equal(bets.length, i + 1)
    assert.match(await buy.innerText(), /20\.00 CR/)
  }
  await buy.click()
  await page.keyboard.press('Escape')
  assert.match(await buy.innerText(), /20\.00 CR/)
  await reset.click()
  await spin.click()
  await idle()
  assert.deepEqual(bets, ['feature', 'feature', 'base'])
  assert.deepEqual(errors, [])
  console.log('Selection, cost preview, repeat Spin, insufficient funds, cancel and return to base passed.')
} finally {
  await browser.close()
}
