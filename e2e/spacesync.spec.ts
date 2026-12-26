import { expect, test } from '@playwright/test';

test.describe('SpaceSync core workflows', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => window.localStorage.clear());
    await page.reload();
    await expect(page.getByRole('heading', { name: '场地预约' })).toBeVisible();
    await expect(page.getByText('致知楼 A301 研讨室')).toBeVisible();
  });

  test('普通用户不显示场地管理入口，直接访问 /admin 被守卫拦截', async ({ page }) => {
    await expect(page.getByRole('link', { name: '场地管理' })).toHaveCount(0);
    await page.goto('/admin');
    await expect(page.getByRole('heading', { name: '仅管理员可访问' })).toBeVisible();
  });

  test('流程 1：冲突检测与隐私 → 推荐未来时段 → 一键预约即生效 → 跳转已预约', async ({ page }) => {
    await page.getByRole('button', { name: '新建预约' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();

    await page.getByLabel('开始时间').click();
    await page.getByRole('option', { name: '10:00', exact: true }).click();
    await page.getByLabel('结束时间').click();
    await page.getByRole('option', { name: '11:30', exact: true }).click();
    await expect(page.getByText('当前时段暂不可约')).toBeVisible();
    await expect(page.getByText('附近可约时段')).toBeVisible();
    await expect(page.getByRole('dialog').getByRole('button', { name: '08:00–09:30' })).toHaveCount(
      0,
    );

    await page.getByRole('dialog').getByRole('button', { name: /–/ }).first().click();
    await expect(page.getByText('当前时段可约')).toBeVisible();

    await page.getByLabel('预约主题').fill('E2E 即约即得验证会');
    await page.getByRole('button', { name: '确认预约' }).click();
    await expect(page.getByText('预约成功')).toBeVisible();
    await expect(page).toHaveURL(/\/bookings\?status=approved/);
    await expect(page.getByRole('heading', { name: 'E2E 即约即得验证会' })).toBeVisible();
  });

  test('流程 2：每笔预约独立签到码防剧透、错码拦截、核销成功与管理端恢复开放', async ({ page }) => {
    // 管理员在「场地管理」可核验各笔待签预约的专属签到码（互不重复）
    await page.getByRole('button', { name: '打开账号与设置菜单' }).click();
    await page.getByRole('button', { name: /张明远/ }).click();
    await page.getByRole('link', { name: '场地管理' }).click();
    await expect(page.getByRole('heading', { name: /待签到预约签到码/ })).toBeVisible();
    await expect(page.getByText('4821').first()).toBeVisible();
    await expect(page.getByText('6392').first()).toBeVisible();

    // 切回普通用户验证卡片与弹窗不剧透签到码
    await page.getByRole('button', { name: '打开账号与设置菜单' }).click();
    await page.getByRole('button', { name: /林知夏/ }).click();
    await page
      .getByRole('navigation', { name: '主导航' })
      .getByRole('link', { name: '我的预约' })
      .click();
    await expect(page.getByText('4821')).toHaveCount(0);

    // 10:00 时 res-1001 (A301 10:00–11:30) 正处签到窗口内，输错码拦截，输对专属码 4821 成功
    const activeCard = page.locator('div').filter({ hasText: '可签到（截止 10:15）' }).last();
    await page
      .getByRole('heading', { name: 'Web 编程课程汇报彩排' })
      .locator('xpath=ancestor::div[3]')
      .getByRole('button', { name: '签到' })
      .click();
    await expect(activeCard).toBeVisible();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.getByRole('dialog')).not.toContainText('4821');
    await page.getByLabel('4 位专属签到码').fill('0000');
    await page.getByRole('button', { name: '确认签到' }).click();
    await expect(page.getByRole('alert').first()).toContainText('不正确');
    await page.getByLabel('4 位专属签到码').fill('4821');
    await page.getByRole('button', { name: '确认签到' }).click();
    await expect(page.getByText('签到成功')).toBeVisible();

    // 管理员视角：恢复维护中场地 A305、并测试异常恢复
    await page.getByRole('button', { name: '打开账号与设置菜单' }).click();
    await page.getByRole('button', { name: /张明远/ }).click();
    await page.getByRole('link', { name: '场地管理' }).click();
    await page.getByRole('button', { name: '恢复开放' }).click();
    await expect(page.getByText('A305 已恢复开放')).toBeVisible();

    // 模拟网络异常（500）及恢复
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
    await expect(page.getByRole('heading', { name: '场地开放状态' })).toBeVisible();
  });

  test('快进时间：连点两次 +10 分钟越过截止点自动释放逾期预约', async ({ page }) => {
    await page.getByRole('button', { name: '打开账号与设置菜单' }).click();
    await page.getByRole('button', { name: '时间与异常测试' }).click();
    await page.getByRole('button', { name: '+10 分钟' }).click();
    await page.getByRole('button', { name: '+10 分钟' }).click();
    await expect(page.getByText(/已自动释放 1 条逾期预约/)).toBeVisible();
  });

  test('日程总览支持拖拽多格选中时段并带入预约弹窗', async ({ page }) => {
    await page
      .getByRole('navigation', { name: '主导航' })
      .getByRole('link', { name: '日程总览' })
      .click();
    await expect(page.getByRole('heading', { name: '日程总览' })).toBeVisible();

    const row = page.locator('[data-room-row="room-d402"]');
    const startBox = (await row.locator('[data-slot="11:00"]').boundingBox())!;
    const endBox = (await row.locator('[data-slot="12:30"]').boundingBox())!;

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

  test('按时段找空房、并发配额展示、跨场地冲突拦截与再次预约', async ({ page }) => {
    // 首页展示当前用户配额 3 / 4
    await expect(page.getByText('我的进行中预约')).toBeVisible();
    await expect(page.getByText('/ 4')).toBeVisible();

    // 按时段反查：当天 10:00 时不能再选过往时段 08:00
    await page.getByLabel('目标开始时段').click();
    await expect(page.getByRole('option', { name: '08:00', exact: true })).toHaveCount(0);
    // 选定 14:00 后自动顺延结束时间为 15:00，再改为 16:00
    await page.getByRole('option', { name: '14:00', exact: true }).click();
    await expect(page.getByLabel('目标结束时段')).toContainText('15:00');
    await page.getByLabel('目标结束时段').click();
    await page.getByRole('option', { name: '16:00', exact: true }).click();
    await expect(page.getByText('14:00–16:00 可约')).toBeVisible();
    await expect(page.getByText('致知楼 A301 研讨室')).toHaveCount(0);
    await expect(page.getByText('创新中心 B204 路演厅')).toHaveCount(0);
    await expect(page.getByText('致知楼 A305 讨论室')).toHaveCount(0);
    await expect(page.getByText('工学院 D402 会议室')).toBeVisible();

    // 点「预约」应自动带入目标时段，且触发林知夏本人 14:00–16:00 在 B204 的跨场地冲突拦截
    await page
      .getByRole('link', { name: '工学院 D402 会议室' })
      .locator('xpath=ancestor::div[2]')
      .getByRole('button', { name: '预约' })
      .click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.getByLabel('开始时间')).toContainText('14:00');
    await expect(page.getByLabel('结束时间')).toContainText('16:00');
    await expect(page.getByRole('dialog')).toContainText('B204');
    await expect(page.getByRole('dialog')).toContainText('不能同时占用多间场地');
    await page.getByRole('dialog').getByRole('button', { name: '取消' }).click();

    // 我的预约页：展示配额、日历导出按钮与已结束记录的「再次预约」
    await page
      .getByRole('navigation', { name: '主导航' })
      .getByRole('link', { name: '我的预约' })
      .click();
    await expect(page.getByText('进行中 3 / 4')).toBeVisible();
    await expect(page.getByRole('button', { name: '日历' }).first()).toBeVisible();
    await page.getByRole('button', { name: '再次预约' }).first().click();
    await expect(page.getByRole('heading', { name: '再次预约' })).toBeVisible();
    await expect(page.getByLabel('预约主题')).not.toHaveValue('');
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
});
