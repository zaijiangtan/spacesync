import { TERMINAL_STATUSES } from '@/config/rules';
import {
  findExpiredUncheckedReservations,
  generateCheckInCode,
  getCheckInWindowState,
  validateBookingDraft,
} from '@/lib/conflictEngine';
import { loadDb, resetDb, saveDb, type MockDatabaseState } from '@/api/mockDb';
import type {
  ApiErrorShape,
  BookingDraft,
  LogAction,
  Reservation,
  ReservationLog,
  Room,
  User,
} from '@/types/domain';

export class ApiError extends Error implements ApiErrorShape {
  code: string;
  status: number;
  details?: Record<string, unknown>;

  constructor(shape: ApiErrorShape) {
    super(shape.message);
    this.name = 'ApiError';
    this.code = shape.code;
    this.status = shape.status;
    this.details = shape.details;
  }
}

function nowIso(date: string, time: string): string {
  return `${date}T${time}:00`;
}

function nextId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function appendLog(
  db: MockDatabaseState,
  reservation: Reservation,
  room: Room | undefined,
  action: LogAction,
  actor: Pick<User, 'name' | 'role'> | { name: string; role: 'system' },
  summary: string,
): ReservationLog {
  const log: ReservationLog = {
    id: nextId('log'),
    reservationId: reservation.id,
    roomId: reservation.roomId,
    roomName: room?.name ?? reservation.roomId,
    action,
    actorName: actor.name,
    actorRole: actor.role,
    summary,
    timestamp: nowIso(db.demoDate, db.demoTime),
  };
  db.logs = [log, ...db.logs].slice(0, 100);
  return log;
}

function autoReleaseExpiredInDb(db: MockDatabaseState): Reservation[] {
  const expired = findExpiredUncheckedReservations(db.reservations, db.demoDate, db.demoTime);
  if (expired.length === 0) return [];
  const expiredIds = new Set(expired.map((item) => item.id));
  const ts = nowIso(db.demoDate, db.demoTime);
  const releasedList: Reservation[] = [];

  db.reservations = db.reservations.map((item) => {
    if (!expiredIds.has(item.id)) return item;
    const updated: Reservation = { ...item, status: 'expired_released', updatedAt: ts };
    releasedList.push(updated);
    const room = db.rooms.find((r) => r.id === item.roomId);
    appendLog(
      db,
      updated,
      room,
      'auto_release',
      { name: '系统自动', role: 'system' },
      `超过签到截止时间未核销，已自动释放「${updated.title}」（${updated.date} ${updated.startTime}–${updated.endTime}）`,
    );
    return updated;
  });

  saveDb(db);
  return releasedList;
}

/** 模拟服务端数据快照读取（读取前自动结算逾期未签到预约） */
export function mockGetBootstrap(): MockDatabaseState {
  const db = loadDb();
  autoReleaseExpiredInDb(db);
  return db;
}

export function mockListRooms(): Room[] {
  return loadDb().rooms;
}

export function mockGetRoom(roomId: string): Room {
  const room = loadDb().rooms.find((r) => r.id === roomId);
  if (!room) {
    throw new ApiError({ code: 'ROOM_NOT_FOUND', status: 404, message: '场地不存在或已下线' });
  }
  return room;
}

export function mockListReservations(): Reservation[] {
  const db = loadDb();
  autoReleaseExpiredInDb(db);
  return db.reservations;
}

export function mockListLogs(): ReservationLog[] {
  return loadDb().logs;
}

export interface CreateReservationPayload {
  draft: BookingDraft;
  actor: User;
}

/** 创建预约：在 Mock 服务端执行原子二次冲突校验 */
export function mockCreateReservation({ draft, actor }: CreateReservationPayload): Reservation {
  const db = loadDb();
  autoReleaseExpiredInDb(db);
  const room = db.rooms.find((r) => r.id === draft.roomId);
  const check = validateBookingDraft(draft, room, db.reservations, {
    nowDate: db.demoDate,
    nowTime: db.demoTime,
    viewerUserId: actor.id,
    viewerIsAdmin: actor.role === 'admin',
  });

  if (!check.valid || !room) {
    const first = check.issues[0];
    throw new ApiError({
      code: first?.code ?? 'VALIDATION_FAILED',
      status: first?.code === 'TIME_CONFLICT' ? 409 : 400,
      message: first?.message ?? '预约信息校验失败',
      details: { issues: check.issues, suggestions: check.suggestions },
    });
  }

  const existingCodes = new Set(
    db.reservations
      .filter((r) => r.roomId === room.id && r.date === draft.date)
      .map((r) => r.checkInCode),
  );
  const ts = nowIso(db.demoDate, db.demoTime);
  const created: Reservation = {
    id: nextId('res'),
    roomId: room.id,
    userId: actor.id,
    userName: actor.name,
    userDepartment: actor.department,
    title: draft.title.trim(),
    purpose: draft.purpose.trim() || '日常学习与会议协作',
    attendees: draft.attendees,
    date: draft.date,
    startTime: draft.startTime,
    endTime: draft.endTime,
    status: 'approved',
    checkInCode: generateCheckInCode(existingCodes),
    createdAt: ts,
    updatedAt: ts,
  };

  db.reservations = [created, ...db.reservations];
  appendLog(
    db,
    created,
    room,
    'create',
    actor,
    `预约「${created.title}」（${created.date} ${created.startTime}–${created.endTime}）`,
  );
  saveDb(db);
  return created;
}

export interface ReschedulePayload {
  reservationId: string;
  draft: Omit<BookingDraft, 'excludeReservationId'>;
  actor: User;
}

/** 改期预约：自动排除自身 ID 后执行冲突重算，保留完整变更日志 */
export function mockRescheduleReservation({
  reservationId,
  draft,
  actor,
}: ReschedulePayload): Reservation {
  const db = loadDb();
  autoReleaseExpiredInDb(db);
  const target = db.reservations.find((r) => r.id === reservationId);
  if (!target) {
    throw new ApiError({ code: 'NOT_FOUND', status: 404, message: '未找到对应预约记录' });
  }
  if (TERMINAL_STATUSES.includes(target.status) || target.status === 'checked_in') {
    throw new ApiError({
      code: 'INVALID_STATUS',
      status: 409,
      message: '当前状态不可改期（仅未签到的已预约记录支持改期）',
    });
  }
  if (actor.role !== 'admin' && target.userId !== actor.id) {
    throw new ApiError({ code: 'FORBIDDEN', status: 403, message: '仅申请人本人或管理员可改期' });
  }

  const room = db.rooms.find((r) => r.id === draft.roomId);
  const check = validateBookingDraft(
    { ...draft, excludeReservationId: reservationId },
    room,
    db.reservations,
    {
      nowDate: db.demoDate,
      nowTime: db.demoTime,
      viewerUserId: actor.id,
      viewerIsAdmin: actor.role === 'admin',
    },
  );
  if (!check.valid || !room) {
    const first = check.issues[0];
    throw new ApiError({
      code: first?.code ?? 'VALIDATION_FAILED',
      status: first?.code === 'TIME_CONFLICT' ? 409 : 400,
      message: first?.message ?? '改期校验失败',
      details: { issues: check.issues, suggestions: check.suggestions },
    });
  }

  const oldSlot = `${target.date} ${target.startTime}–${target.endTime}`;
  const updated: Reservation = {
    ...target,
    roomId: room.id,
    title: draft.title.trim(),
    purpose: draft.purpose.trim() || target.purpose,
    attendees: draft.attendees,
    date: draft.date,
    startTime: draft.startTime,
    endTime: draft.endTime,
    status: 'approved',
    checkInCode: generateCheckInCode(new Set([target.checkInCode])),
    updatedAt: nowIso(db.demoDate, db.demoTime),
  };

  db.reservations = db.reservations.map((r) => (r.id === reservationId ? updated : r));
  appendLog(
    db,
    updated,
    room,
    'reschedule',
    actor,
    `改期「${updated.title}」：${oldSlot} → ${updated.date} ${updated.startTime}–${updated.endTime}`,
  );
  saveDb(db);
  return updated;
}

export function mockApproveReservation(reservationId: string, actor: User): Reservation {
  if (actor.role !== 'admin') {
    throw new ApiError({ code: 'FORBIDDEN', status: 403, message: '仅场地管理员可执行审批操作' });
  }
  const db = loadDb();
  const target = db.reservations.find((r) => r.id === reservationId);
  if (!target) {
    throw new ApiError({ code: 'NOT_FOUND', status: 404, message: '未找到对应预约记录' });
  }
  if (target.status !== 'pending') {
    throw new ApiError({
      code: 'INVALID_STATUS',
      status: 409,
      message: '该预约已被处理，请刷新列表后查看',
    });
  }

  const room = db.rooms.find((r) => r.id === target.roomId);
  const check = validateBookingDraft(
    {
      roomId: target.roomId,
      date: target.date,
      startTime: target.startTime,
      endTime: target.endTime,
      title: target.title,
      purpose: target.purpose,
      attendees: target.attendees,
      excludeReservationId: target.id,
    },
    room,
    db.reservations,
  );
  if (check.conflicts.length > 0) {
    throw new ApiError({
      code: 'TIME_CONFLICT',
      status: 409,
      message: `审批拦截：与「${check.conflicts[0].title}」存在时间冲突`,
    });
  }

  const updated: Reservation = {
    ...target,
    status: 'approved',
    reviewerName: actor.name,
    rejectReason: undefined,
    updatedAt: nowIso(db.demoDate, db.demoTime),
  };
  db.reservations = db.reservations.map((r) => (r.id === reservationId ? updated : r));
  appendLog(db, updated, room, 'approve', actor, `审批通过「${updated.title}」，时段已锁定`);
  saveDb(db);
  return updated;
}

export function mockRejectReservation(
  reservationId: string,
  reason: string,
  actor: User,
): Reservation {
  if (actor.role !== 'admin') {
    throw new ApiError({ code: 'FORBIDDEN', status: 403, message: '仅场地管理员可执行驳回操作' });
  }
  const trimmedReason = reason.trim();
  if (trimmedReason.length < 2) {
    throw new ApiError({
      code: 'REASON_REQUIRED',
      status: 400,
      message: '请填写驳回原因（至少 2 字）',
    });
  }

  const db = loadDb();
  const target = db.reservations.find((r) => r.id === reservationId);
  if (!target) {
    throw new ApiError({ code: 'NOT_FOUND', status: 404, message: '未找到对应预约记录' });
  }
  if (target.status !== 'pending') {
    throw new ApiError({
      code: 'INVALID_STATUS',
      status: 409,
      message: '仅待审批预约可驳回',
    });
  }

  const room = db.rooms.find((r) => r.id === target.roomId);
  const updated: Reservation = {
    ...target,
    status: 'rejected',
    rejectReason: trimmedReason,
    reviewerName: actor.name,
    updatedAt: nowIso(db.demoDate, db.demoTime),
  };
  db.reservations = db.reservations.map((r) => (r.id === reservationId ? updated : r));
  appendLog(db, updated, room, 'reject', actor, `驳回「${updated.title}」：${trimmedReason}`);
  saveDb(db);
  return updated;
}

export function mockCancelReservation(reservationId: string, actor: User): Reservation {
  const db = loadDb();
  const target = db.reservations.find((r) => r.id === reservationId);
  if (!target) {
    throw new ApiError({ code: 'NOT_FOUND', status: 404, message: '未找到对应预约记录' });
  }
  if (TERMINAL_STATUSES.includes(target.status) || target.status === 'checked_in') {
    throw new ApiError({
      code: 'INVALID_STATUS',
      status: 409,
      message: '当前状态不可取消',
    });
  }
  if (actor.role !== 'admin' && target.userId !== actor.id) {
    throw new ApiError({ code: 'FORBIDDEN', status: 403, message: '仅申请人本人或管理员可取消' });
  }

  const room = db.rooms.find((r) => r.id === target.roomId);
  const updated: Reservation = {
    ...target,
    status: 'cancelled',
    updatedAt: nowIso(db.demoDate, db.demoTime),
  };
  db.reservations = db.reservations.map((r) => (r.id === reservationId ? updated : r));
  appendLog(db, updated, room, 'cancel', actor, `取消「${updated.title}」，时段已释放`);
  saveDb(db);
  return updated;
}

export function mockCheckInReservation(
  reservationId: string,
  code: string,
  actor: User,
): Reservation {
  const db = loadDb();
  const target = db.reservations.find((r) => r.id === reservationId);
  if (!target) {
    throw new ApiError({ code: 'NOT_FOUND', status: 404, message: '未找到对应预约记录' });
  }
  if (target.status === 'checked_in') {
    throw new ApiError({
      code: 'ALREADY_CHECKED_IN',
      status: 409,
      message: '该预约已完成签到，请勿重复核销',
    });
  }
  const windowState = getCheckInWindowState(target, db.demoDate, db.demoTime);
  if (!windowState.allowed) {
    throw new ApiError({
      code: 'CHECK_IN_WINDOW_CLOSED',
      status: 409,
      message: windowState.reason,
    });
  }
  const room = db.rooms.find((r) => r.id === target.roomId);
  if (code.trim() !== target.checkInCode) {
    throw new ApiError({
      code: 'INVALID_CHECK_IN_CODE',
      status: 400,
      message: '签到码不正确，请核对本次预约对应的 4 位签到码',
    });
  }

  const ts = nowIso(db.demoDate, db.demoTime);
  const updated: Reservation = {
    ...target,
    status: 'checked_in',
    checkedInAt: ts,
    updatedAt: ts,
  };
  db.reservations = db.reservations.map((r) => (r.id === reservationId ? updated : r));
  appendLog(db, updated, room, 'check_in', actor, `核销签到成功，状态更新为「使用中」`);
  saveDb(db);
  return updated;
}

export function mockCompleteReservation(reservationId: string, actor: User): Reservation {
  const db = loadDb();
  const target = db.reservations.find((r) => r.id === reservationId);
  if (!target) {
    throw new ApiError({ code: 'NOT_FOUND', status: 404, message: '未找到对应预约记录' });
  }
  if (target.status !== 'checked_in') {
    throw new ApiError({
      code: 'INVALID_STATUS',
      status: 409,
      message: '仅“使用中”的预约可执行结束归档',
    });
  }
  const room = db.rooms.find((r) => r.id === target.roomId);
  const updated: Reservation = {
    ...target,
    status: 'completed',
    updatedAt: nowIso(db.demoDate, db.demoTime),
  };
  db.reservations = db.reservations.map((r) => (r.id === reservationId ? updated : r));
  appendLog(db, updated, room, 'complete', actor, `结束并归档「${updated.title}」`);
  saveDb(db);
  return updated;
}

/** 扫描并自动释放所有超过签到截止时间仍未核销的预约 */
export function mockRunAutoRelease(): { released: Reservation[]; count: number } {
  const db = loadDb();
  const releasedList = autoReleaseExpiredInDb(db);
  return { released: releasedList, count: releasedList.length };
}

export function mockUpdateRoomStatus(roomId: string, status: Room['status'], actor: User): Room {
  if (actor.role !== 'admin') {
    throw new ApiError({ code: 'FORBIDDEN', status: 403, message: '仅场地管理员可调整场地状态' });
  }
  const db = loadDb();
  const target = db.rooms.find((r) => r.id === roomId);
  if (!target) {
    throw new ApiError({ code: 'ROOM_NOT_FOUND', status: 404, message: '未找到对应场地' });
  }
  const updated: Room = { ...target, status };
  db.rooms = db.rooms.map((r) => (r.id === roomId ? updated : r));
  db.logs = [
    {
      id: nextId('log'),
      reservationId: '-',
      roomId: updated.id,
      roomName: updated.name,
      action: 'room_status' as const,
      actorName: actor.name,
      actorRole: actor.role,
      summary:
        status === 'available'
          ? `将「${updated.name}」恢复为可预约状态`
          : `将「${updated.name}」设为维护中，暂停接受新预约`,
      timestamp: nowIso(db.demoDate, db.demoTime),
    },
    ...db.logs,
  ].slice(0, 100);
  saveDb(db);
  return updated;
}

export function mockUpdateDemoClock(
  demoDate: string,
  demoTime: string,
): {
  demoDate: string;
  demoTime: string;
  releasedCount: number;
} {
  const db = loadDb();
  db.demoDate = demoDate;
  db.demoTime = demoTime;
  const released = autoReleaseExpiredInDb(db);
  if (released.length === 0) saveDb(db);
  return { demoDate, demoTime, releasedCount: released.length };
}

export function mockResetDemo(): MockDatabaseState {
  return resetDb();
}
