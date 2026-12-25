import { expect, test } from '@playwright/test';

test.describe('SpaceSync core workflows', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => window.localStorage.clear());
    await page.reload();
    await expect(page.getByRole('heading', { name: '场地广场与即时预约' })).toBeVisible();
  });

  test('流程 1：冲突检测拦截 → 一键切换空闲时段 → 提交 → 管理员审批锁定', async ({ page }) => {
    await page.screenshot({ path: 'docs/screenshots/01-explore-desktop.png', fullPage: true });

    await page.getByRole('button', { name: '新建预约' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();

    // 默认 A301 已有 09:30-11:00 预约，选 10:00-11:30 应触发实时冲突提示
    await page.getByLabel('开始时间').selectOption('10:00');
    await page.getByLabel('结束时间').selectOption('11:30');
    await expect(page.getByText('检测到以下冲突或规则限制')).toBeVisible();
    await expect(page.getByText('一键切换推荐空闲时段')).toBeVisible();

    await page.screenshot({ path: 'docs/screenshots/02-booking-conflict-modal.png' });

    // 点击第一条推荐空闲时段
    await page.getByRole('dialog').getByRole('button', { name: /–/ }).first().click();
    await expect(page.getByText('时段可用且无冲突')).toBeVisible();

    await page.getByLabel('预约主题').fill('E2E 流程验证讨论会');
    await page.getByRole('button', { name: '提交预约' }).click();
    await expect(page.getByText('预约申请已提交')).toBeVisible();

    // 访问多场地对比时间轴截图
    await page.getByRole('link', { name: '对比时间轴' }).click();
    await expect(page.getByRole('heading', { name: '多场地横向对比时间轴' })).toBeVisible();
    await page.screenshot({ path: 'docs/screenshots/03-timeline-desktop.png', fullPage: true });

    // 访问我的预约截图
    await page.getByRole('link', { name: '我的预约' }).click();
    await expect(page.getByRole('heading', { name: '我的预约' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'E2E 流程验证讨论会' })).toBeVisible();
    await page.screenshot({ path: 'docs/screenshots/04-bookings-desktop.png', fullPage: true });

    // 切换到管理员并审批通过
    await page.getByRole('link', { name: /审批与看板/ }).click();
    await page.getByRole('button', { name: '一键切换管理员（张明远）' }).click();
    await expect(page.getByRole('heading', { name: 'E2E 流程验证讨论会' })).toBeVisible();
    await page.getByRole('button', { name: '通过并锁定' }).first().click();
    await expect(page.getByText('已审批通过')).toBeVisible();
    await page.waitForTimeout(300);
    await page.screenshot({
      path: 'docs/screenshots/05-admin-dashboard-desktop.png',
      fullPage: true,
    });
  });

  test('流程 2：签到错码拦截、超时自动释放与故障注入反馈', async ({ page }) => {
    // 验证我的预约页签到弹窗在窗口外给出清晰提示且拦截错误核销码
    await page.getByRole('link', { name: '我的预约' }).click();
    await page.getByRole('button', { name: '签到核销' }).first().click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.getByLabel('4 位签到核销码').fill('0000');
    await page.getByRole('button', { name: '确认核销签到' }).click();
    await expect(page.getByRole('alert').first()).toBeVisible();
    await page.getByRole('dialog').getByRole('button', { name: '取消' }).click();

    await page.getByRole('link', { name: /审批与看板/ }).click();
    await expect(page.getByRole('heading', { name: '审批中心与运营看板' })).toBeVisible();

    // 10:00 时 res-1001（09:30）与 res-1006（08:00）均已超宽限期，一键扫描自动释放
    await page.getByRole('button', { name: /扫描超时释放/ }).click();
    await expect(page.getByText(/已自动释放/)).toBeVisible();

    // 开启故障注入，验证刷新数据时显示错误反馈且不崩溃
    await page.getByRole('button', { name: '打开演示控制工具' }).click();
    await page.getByRole('button', { name: '模拟接口 500' }).click();
    await page.getByRole('button', { name: '刷新数据' }).click();
    await expect(page.getByRole('alert').filter({ hasText: '500' }).first()).toBeVisible();

    // 关闭故障注入并重试恢复正常
    await page.getByRole('button', { name: '关闭故障注入' }).click();
    await page.getByRole('button', { name: '重新加载' }).click();
    await expect(page.getByRole('heading', { name: /待审批队列/ })).toBeVisible();
  });

  test('响应式：移动端 390px 宽度下无水平溢出且导航可用', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await expect(page.getByRole('heading', { name: '场地广场与即时预约' })).toBeVisible();
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(hasOverflow).toBe(false);
    await page.screenshot({ path: 'docs/screenshots/06-explore-mobile.png', fullPage: true });
  });
});
