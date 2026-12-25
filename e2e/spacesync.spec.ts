import { expect, test } from '@playwright/test';

test.describe('SpaceSync core workflows', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => window.localStorage.clear());
    await page.reload();
    await expect(page.getByRole('heading', { name: '场地预约' })).toBeVisible();
    await expect(page.getByText('致知楼 A301 研讨室')).toBeVisible();
  });

  test('普通用户不显示审批管理入口，直接访问 /admin 被守卫拦截', async ({ page }) => {
    await expect(page.getByRole('link', { name: '审批管理' })).toHaveCount(0);
    await page.goto('/admin');
    await expect(page.getByRole('heading', { name: '仅管理员可访问' })).toBeVisible();
  });

  test('流程 1：冲突提示与隐私 → 推荐未来时段 → 提交 → 管理员审批', async ({ page }) => {
    await page.screenshot({ path: 'docs/screenshots/01-explore-desktop.png', fullPage: true });
    await page.getByRole('button', { name: '新建预约' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();

    // 通过纯自定义下拉组件选择 10:00–11:30
    await page.getByLabel('开始时间').click();
    await page.getByRole('option', { name: '10:00', exact: true }).click();
    await page.getByLabel('结束时间').click();
    await page.getByRole('option', { name: '11:30', exact: true }).click();
    await expect(page.getByText('当前时段暂不可约')).toBeVisible();
    await expect(page.getByText('附近可约时段')).toBeVisible();
    // 确认不会推荐早于当前 10:00 的过期时段（如 08:00–09:30）
    await expect(page.getByRole('dialog').getByRole('button', { name: '08:00–09:30' })).toHaveCount(
      0,
    );
    await page.screenshot({ path: 'docs/screenshots/02-booking-conflict-modal.png' });

    await page.getByRole('dialog').getByRole('button', { name: /–/ }).first().click();
    await expect(page.getByText('当前时段可约')).toBeVisible();

    await page.getByLabel('预约主题').fill('E2E 流程验证讨论会');
    await page.getByRole('button', { name: '提交申请' }).click();
    await expect(page.getByText('已提交审核')).toBeVisible();
    // 提交后自动跳转至「我的预约 - 待审核」
    await expect(page).toHaveURL(/\/bookings\?status=pending/);
    await expect(page.getByRole('heading', { name: 'E2E 流程验证讨论会' })).toBeVisible();

    // 日程总览截图（验证普通用户隐私脱敏）
    await page
      .getByRole('navigation', { name: '主导航' })
      .getByRole('link', { name: '日程总览' })
      .click();
    await expect(page.getByRole('heading', { name: '日程总览' })).toBeVisible();
    await page.screenshot({ path: 'docs/screenshots/03-timeline-desktop.png', fullPage: true });

    // 从右上角切换管理员账号，出现「审批管理」入口
    await page.getByRole('button', { name: '打开账号与设置菜单' }).click();
    await page.getByRole('button', { name: /张明远/ }).click();
    await page.getByRole('link', { name: /审批管理/ }).click();
    await expect(page.getByRole('heading', { name: 'E2E 流程验证讨论会' })).toBeVisible();
    await page.getByRole('button', { name: '通过' }).first().click();
    await expect(page.getByText('已通过审批')).toBeVisible();
    // 验证场地维护/恢复开放开关可用
    await page.getByRole('button', { name: '恢复开放' }).click();
    await expect(page.getByText('A305 已恢复开放')).toBeVisible();
    await page.waitForTimeout(350);
    await page.screenshot({
      path: 'docs/screenshots/05-admin-dashboard-desktop.png',
      fullPage: true,
    });
  });

  test('流程 2：签到错码拦截、释放逾期预约与网络异常恢复', async ({ page }) => {
    await page
      .getByRole('navigation', { name: '主导航' })
      .getByRole('link', { name: '我的预约' })
      .click();
    await page.getByRole('button', { name: '签到' }).first().click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.getByLabel('4 位签到码').fill('0000');
    await page.getByRole('button', { name: '确认签到' }).click();
    await expect(page.getByRole('alert').first()).toBeVisible();
    await page.getByRole('dialog').getByRole('button', { name: '取消' }).click();

    await page.getByRole('button', { name: '打开账号与设置菜单' }).click();
    await page.getByRole('button', { name: /张明远/ }).click();
    await page.getByRole('link', { name: /审批管理/ }).click();
    await expect(page.getByRole('heading', { name: '审批管理' })).toBeVisible();

    await page.getByRole('button', { name: /释放逾期预约/ }).click();
    await expect(page.getByText('已释放 2 条逾期预约')).toBeVisible();

    // 模拟网络异常（500）
    await page.getByRole('button', { name: '打开账号与设置菜单' }).click();
    await page.getByRole('button', { name: '时间与异常测试' }).click();
    await page.getByRole('button', { name: '模拟网络异常（500）' }).click();
    await page.getByRole('button', { name: '打开账号与设置菜单' }).click();
    await page.getByRole('button', { name: '刷新' }).click();
    await expect(page.getByRole('heading', { name: '加载失败' })).toBeVisible();

    await page.getByRole('button', { name: '打开账号与设置菜单' }).click();
    await page.getByRole('button', { name: '关闭网络异常模拟' }).click();
    await page.getByRole('button', { name: '打开账号与设置菜单' }).click();
    await page.getByRole('button', { name: '重试' }).click();
    await expect(page.getByRole('heading', { name: /待审核/ })).toBeVisible();
  });

  test('响应式：移动端 390px 宽度下无水平溢出', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await expect(page.getByText('致知楼 A301 研讨室')).toBeVisible();
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(hasOverflow).toBe(false);
  });

  test('日程总览支持拖拽多格选中时段并带入预约弹窗', async ({ page }) => {
    await page
      .getByRole('navigation', { name: '主导航' })
      .getByRole('link', { name: '日程总览' })
      .click();
    await expect(page.getByRole('heading', { name: '日程总览' })).toBeVisible();

    const row = page.locator('[data-room-row="room-d402"]');
    const startCell = row.locator('[data-slot="11:00"]');
    const endCell = row.locator('[data-slot="12:30"]');
    const startBox = (await startCell.boundingBox())!;
    const endBox = (await endCell.boundingBox())!;

    await page.mouse.move(startBox.x + startBox.width / 2, startBox.y + startBox.height / 2);
    await page.mouse.down();
    await page.mouse.move(endBox.x + endBox.width / 2, endBox.y + endBox.height / 2, { steps: 6 });
    await expect(page.getByTestId('drag-selection-preview')).toContainText('11:00–13:00');
    await page.mouse.up();

    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByLabel('开始时间')).toContainText('11:00');
    await expect(dialog.getByLabel('结束时间')).toContainText('13:00');
  });
});
