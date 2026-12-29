import { test, expect } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const now = new Date()
    const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
      now.getDate(),
    ).padStart(2, '0')}`
    localStorage.setItem('ai-atlas-ui-v1', JSON.stringify({ compareIds: [], alertMutedDate: date }))
  })
})

test('资源库支持组合筛选与清空筛选', async ({ page }) => {
  await page.goto('/models')
  await expect(page.getByRole('heading', { name: '资源库', level: 1 })).toBeVisible()
  await expect(page.locator('.result-count')).toHaveText('共 32 条')

  await page.getByLabel('搜索资源').fill('DeepSeek')
  await expect(page.locator('.result-count')).toHaveText('共 1 条')
  await expect(page.getByRole('link', { name: 'DeepSeek', exact: true })).toBeVisible()

  await page.getByRole('button', { name: '清空筛选' }).first().click()
  await expect(page.locator('.result-count')).toHaveText('共 32 条')

  await page.getByLabel('按类型筛选').selectOption('tool')
  await page.getByLabel('按分类筛选').selectOption('编程工具')
  await expect(page.locator('.result-count')).toHaveText('共 6 条')
  await expect(page.getByRole('link', { name: 'Cursor', exact: true })).toBeVisible()

  await page.getByLabel('按场景筛选').selectOption('编程')
  await expect(page.locator('.result-count')).toHaveText('共 6 条')

  await page.getByRole('button', { name: '清空筛选' }).first().click()
  await expect(page.locator('.result-count')).toHaveText('共 32 条')
  await expect(page.getByLabel('搜索资源')).toHaveValue('')
  await expect(page.getByLabel('按类型筛选')).toHaveValue('all')
  await expect(page.getByLabel('按分类筛选')).toHaveValue('all')
  await expect(page.getByLabel('按场景筛选')).toHaveValue('')
})

test('资源对比限制为三个资源并跳转到对比表', async ({ page }) => {
  await page.goto('/models')
  const search = page.getByLabel('搜索资源')
  for (const name of ['DeepSeek', 'Claude', 'ChatGPT']) {
    await search.fill(name)
    await page.getByRole('button', { name: `将 ${name} 加入对比` }).click()
  }
  await page.getByRole('button', { name: '清空筛选' }).first().click()
  await expect(page.locator('.compare-bar')).toContainText('已选 3 / 3')
  await expect(page.getByRole('button', { name: /^将 .+ 移出对比$/ })).toHaveCount(3)

  await page
    .getByRole('button', { name: /^将 .+ 加入对比$/ })
    .first()
    .click()
  await expect(page.getByRole('alert')).toHaveText('最多同时对比 3 个资源，请先移除一个。')
  await expect(page.locator('.compare-bar')).toContainText('已选 3 / 3')

  await page.getByRole('button', { name: '开始对比' }).click()
  await expect(page).toHaveURL(/\/compare\?ids=/)
  await expect(page.getByRole('heading', { name: '资源对比', level: 1 })).toBeVisible()
  await expect(page.locator('.compare-table thead h3')).toHaveCount(3)
  await expect(page.getByRole('link', { name: 'DeepSeek', exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Claude', exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: 'ChatGPT', exact: true })).toBeVisible()
})

test('对比链接会去重并截断到三个资源', async ({ page }) => {
  await page.goto('/compare?ids=r_deepseek,r_claude,r_chatgpt,r_grok,r_deepseek')
  await expect(page.locator('.compare-table thead h3')).toHaveCount(3)
  await expect(page.locator('.compare-table thead h3')).toHaveText([
    /DeepSeek/,
    /Claude/,
    /ChatGPT/,
  ])
  await expect(page.getByRole('link', { name: 'Grok', exact: true })).toHaveCount(0)
})

test('资源筛选与对比控件具备可访问名称和状态', async ({ page }) => {
  await page.goto('/models')
  const search = page.getByLabel('搜索资源')
  await expect(search).toBeVisible()
  const count = page.locator('.result-count')
  await expect(count).toHaveAttribute('role', 'status')
  await expect(count).toHaveText('共 32 条')
  await expect(count).toHaveAttribute('aria-live', 'polite')

  const compare = page.getByRole('button', { name: /^将 .+ 加入对比$/ }).first()
  await expect(compare).toHaveAttribute('aria-pressed', 'false')
  await compare.focus()
  await page.keyboard.press('Enter')
  const selected = page.getByRole('button', { name: /^将 .+ 移出对比$/ }).first()
  await expect(selected).toHaveAttribute('aria-pressed', 'true')
})
