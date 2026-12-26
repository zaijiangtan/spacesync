# SpaceSync · 校园场地预约

> Web 编程期末大作业（题目Ⅰ · 完整型）— React 19 + TypeScript + Vite + Tailwind CSS + Zustand + Mock API

- **在线访问地址**：https://zaijiangtan.github.io/spacesync/
- **代码仓库**：https://github.com/zaijiangtan/spacesync

## 核心功能

- **场地预约（`/`）**：按楼宇、类型、容量、关键词与“仅看可约”筛选；支持**按时段反查空房**（选定起止时间后仅展示该时段无冲突且开放的场地，点击预约自动带入）；卡片展示建筑平面线稿头图、当日占用条与饱和度，顶部同步展示个人进行中配额（如 `3 / 4`）。
- **场地详情与单日时间轴（`/rooms/:id`）**：展示场地参数、开放时段、当日预约记录（含隐私脱敏）与可拖拽选时的半小时时间槽。
- **日程总览（`/timeline`）**：同屏横向对比 6 间场地全天占用，支持鼠标/触控拖拽连续多个空白格一键带入预约弹窗，并标示当前时间竖线。
- **我的预约（`/bookings`）**：覆盖 5 种预约状态筛选（全部 / 已预约 / 使用中 / 已结束 / 逾期释放 / 已取消），支持改期（排除自身冲突并换发新签到码）、专属签到码核销、结束使用、取消释放、**一键导出日历（`.ics`，不含签到码）**与终态记录**再次预约**。预约创建或改期成功后自动跳转至 `/bookings?status=approved`。
- **场地管理（`/admin`，仅管理员可见）**：内置路由守卫拦截普通用户；支持场地维护/恢复开放切换、查看每笔待签预约的独立 4 位签到码、Recharts 当日使用率柱状图与状态分布环形图、以及操作日志导出 CSV。
- **账号切换与测试工具（右上角头像菜单）**：支持切换体验身份（林知夏 / 陈宇航 / 张明远），展开「时间与异常测试」后可快进时钟（`+10 分钟` / `+30 分钟`）、开启 500 故障注入与重置初始数据。

## 核心业务规则

- **即约即生效（5 状态生命周期）**：`approved`（已预约）→ `checked_in`（使用中）→ `completed`（已结束），或流转至 `cancelled`（已取消）/ `expired_released`（逾期释放）。
- **冲突检测口径**：按场地 × 单日 × 左闭右开区间 `[start, end)` 检测冲突，仅占位状态（`approved` / `checked_in`）参与冲突判定；紧邻边界（如 `10:00–11:00` 与 `11:00–12:00`）不冲突；冲突时自动推荐距期望时间最近的**未来**可用时段。
- **跨场地个人冲突与防占坑配额**：同一用户不可在不同场地预约重叠时段（系统会拦截并跳过个人重叠推荐空闲时段）；普通用户同时最多持有 **4 条**进行中预约（已预约 / 使用中），管理员不受限。
- **预约时间约束**：仅开放含今天在内的连续 **3 天**（今天 / 明天 / 后天）；按 30 分钟粒度对齐，单次时长 30–240 分钟，不得早于当前系统时间，不得超出场地开放时间与容纳人数。
- **隐私保护**：非管理员用户在列表、详情、时间轴及冲突提示中仅可查看自己预约的主题与申请人信息，他人占用统一脱敏为“已被占用 / 使用中”。
- **专属签到码与逾期自动释放**：每笔预约创建时生成同场地同日不重复的 4 位数字签到码（改期后作废旧码并重新生成）；用户侧界面不直接回显签到码，仅管理员可在「场地管理」核验。签到窗口为开始前 30 分钟至开始后 15 分钟；读取数据、创建/改期/签到及推进时钟时均会自动结算并释放逾期未签到预约。

## 本地运行与工程命令

```bash
npm install          # 安装依赖
npm run dev          # 启动本地开发服务器
npm run typecheck    # TypeScript 类型检查
npm run lint         # ESLint 静态检查
npm run format:check # Prettier 格式检查
npm run build        # 生产构建
npm test             # 运行 Vitest 单元测试
npm run test:e2e     # 运行 Playwright 端到端脚本测试
```

## Mock API 接口说明

统一请求封装位于 `src/api/client.ts`（支持超时控制、AbortSignal、故障注入与错误标准化），数据持久化至 `localStorage`（`spacesync.db.v5`）。后续对接真实后端时仅需替换 `src/api/services.ts` 中的适配器实现。

| 方法（`spaceApi.*`）                      | 语义                                      | 入参                                                      | 返回值 / 主要错误码                                                                                           |
| :---------------------------------------- | :---------------------------------------- | :-------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------ |
| `bootstrap()`                             | 获取全量快照并结算逾期预约                | `RequestOptions?`                                         | `{ version, rooms, reservations, logs, demoDate, demoTime }`                                                  |
| `listRooms()`                             | 查询全部场地                              | `RequestOptions?`                                         | `Room[]`                                                                                                      |
| `getRoom(roomId)`                         | 查询单间场地详情                          | `roomId: string`                                          | `Room` / `404 ROOM_NOT_FOUND`                                                                                 |
| `listReservations()`                      | 查询全部预约并自动结算逾期                | `RequestOptions?`                                         | `Reservation[]`                                                                                               |
| `listLogs()`                              | 查询操作审计日志（最多 100 条）           | `RequestOptions?`                                         | `ReservationLog[]`                                                                                            |
| `createReservation(draft, actor)`         | 原子校验并创建即时预约（生成专属签到码）  | `BookingDraft, User`                                      | `Reservation` / `400 VALIDATION_FAILED`, `409 TIME_CONFLICT`                                                  |
| `rescheduleReservation(id, draft, actor)` | 排除自身后校验改期并重新签发签到码        | `string, Omit<BookingDraft,'excludeReservationId'>, User` | `Reservation` / `403 FORBIDDEN`, `404 NOT_FOUND`, `409 INVALID_STATUS/TIME_CONFLICT`                          |
| `cancelReservation(id, actor)`            | 取消预约并释放时间槽                      | `string, User`                                            | `Reservation` / `403 FORBIDDEN`, `409 INVALID_STATUS`                                                         |
| `checkInReservation(id, code, actor)`     | 校验本人权限、签到窗口与专属 4 位码后核销 | `string, string, User`                                    | `Reservation` / `400 INVALID_CHECK_IN_CODE`, `403 FORBIDDEN`, `409 ALREADY_CHECKED_IN/CHECK_IN_WINDOW_CLOSED` |
| `completeReservation(id, actor)`          | 结束“使用中”预约并归档                    | `string, User`                                            | `Reservation` / `403 FORBIDDEN`, `409 INVALID_STATUS`                                                         |
| `updateRoomStatus(roomId, status, actor)` | 切换场地开放 / 维护状态（仅管理员）       | `string, 'available'\|'maintenance', User`                | `Room` / `403 FORBIDDEN`, `404 ROOM_NOT_FOUND`                                                                |
| `updateDemoClock(date, time)`             | 调整系统基准时钟并自动释放逾期预约        | `string, string`                                          | `{ demoDate, demoTime, releasedCount }`                                                                       |
| `resetDemo()`                             | 重置演示数据库为初始种子数据              | `RequestOptions?`                                         | `MockDatabaseState`                                                                                           |

## 目录结构

- `src/types/domain.ts`：核心领域模型与错误/校验结果类型定义
- `src/config/rules.ts`：业务规则常量、5 状态元信息与体验账号配置
- `src/lib/`：时间工具、冲突检测引擎（`conflictEngine.ts`）、统计口径（`stats.ts`）、日历导出（`ics.ts`）、CSV 导出
- `src/api/`：统一请求层（`client.ts`）、持久化数据库（`mockDb.ts`）、原子 Mock 服务端（`mockServer.ts`）、接口门面（`services.ts`）
- `src/store/useSpaceStore.ts`：Zustand 全局状态、异步 action 与乐观更新回滚
- `src/components/`：定制 UI 原语（含纯自定义 `Select` listbox）、布局骨架、建筑线稿头图、拖拽时间轴、预约/签到弹窗、图表组件
- `src/pages/`：5 个业务页面（`AdminDashboardPage` 按路由懒加载）
- `src/__tests__/`：Vitest 单元测试
- `e2e/`：Playwright 端到端自动化测试

## 部署说明

项目通过 `.github/workflows/deploy.yml` 自动构建并发布至 GitHub Pages。构建后自动将 `dist/index.html` 预复制到 `dist/timeline/index.html`、`dist/bookings/index.html`、`dist/admin/index.html`，确保所有子路由直达与刷新均直接返回 HTTP 200。
