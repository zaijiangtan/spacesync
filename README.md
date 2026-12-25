# SpaceSync · 校园场地冲突检测预约系统

> Web 编程期末大作业（题目Ⅰ · 完整型）— React + TypeScript + Vite + Tailwind CSS + Zustand + Mock API

## 核心功能

- **场地广场（`/`）**：按楼宇、类型、容量、关键词与可约状态筛选，实时显示饱和度与占用条。
- **场地详情与日视图时间轴（`/rooms/:id`）**：展示场地参数、开放时段与交互式半小时时间槽。
- **多场地横向对比时间轴（`/timeline`）**：同屏查看 6 间场地全天占用，支持点击空白槽快捷预约。
- **我的预约（`/bookings`）**：覆盖 7 种状态筛选、改期（自动排除自身冲突）、签到码核销与取消释放。
- **审批与运营看板（`/admin`）**：管理员审批/驳回（必填原因）、超时未签到一键扫描自动释放、Recharts 使用率与状态分布图、操作审计日志导出 CSV。
- **演示工具栏（右上角头像入口）**：支持切换 Mock 身份（林知夏 / 陈宇航 / 张明远）、快进演示时钟（+30 分）、模拟接口 500 故障注入、一键重置数据。

## 核心业务规则

- 开放时段按场地独立配置（默认 `08:00–22:00`），30 分钟粒度对齐，单次 30–240 分钟。
- 采用左闭右开区间 `[start, end)` 检测冲突，`10:00–11:00` 与 `11:00–12:00` 紧邻不冲突。
- 仅占位状态（`pending` / `approved` / `checked_in`）参与冲突判定；`rejected` / `cancelled` / `expired_released` / `completed` 不占位。
- 改期校验通过 `excludeReservationId` 排除自身，并在 Mock 服务端执行原子二次复核。
- 签到窗口为开始前 30 分钟至开始后 15 分钟；超过宽限期可通过系统巡检自动释放。

## 本地运行与工程命令

```bash
npm install          # 安装依赖
npm run dev          # 启动开发服务器
npm run typecheck    # TypeScript 类型检查
npm run lint         # ESLint 静态检查
npm run format:check # Prettier 格式检查
npm run build        # 生产构建
npm test             # 运行 Vitest 单元测试
npm run test:e2e     # 运行 Playwright 端到端脚本测试
```

## 目录结构

- `src/types/domain.ts`：核心领域模型定义
- `src/config/rules.ts`：业务规则常量、状态元信息、Mock 角色
- `src/lib/`：时间工具、冲突检测引擎（`conflictEngine.ts`）、统计口径（`stats.ts`）、CSV 导出
- `src/api/`：统一请求层（`client.ts`）、持久化数据库（`mockDb.ts`）、原子 Mock 服务端（`mockServer.ts`）、接口门面（`services.ts`）
- `src/store/useSpaceStore.ts`：Zustand 全局状态与异步 action
- `src/components/`：设计系统 UI 组件、布局骨架、场地/预约/看板业务组件
- `src/pages/`：5 个业务页面
- `src/__tests__/`：Vitest 单元测试
- `e2e/`：Playwright 浏览器自动化测试
