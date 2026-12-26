import { BLOCKING_STATUSES, BUSINESS_RULES, STATUS_META } from '@/config/rules';
import {
  isTimeRangeOverlapping,
  isValidDateString,
  parseTimeToMinutes,
  formatMinutesToTime,
  shiftDate,
} from '@/lib/time';
import type {
  BookingDraft,
  ConflictCheckResult,
  Reservation,
  Room,
  TimeSlotSuggestion,
  ValidationIssue,
} from '@/types/domain';

export interface ValidateBookingOptions {
  nowDate?: string;
  nowTime?: string;
  /** 当前操作用户 ID，用于区分“与自己预约重叠”与“被他人占用”及跨场地查重 */
  viewerUserId?: string;
  /** 是否为管理员视角（管理员可见他人预约人与主题，且不受个人并发额度限制） */
  viewerIsAdmin?: boolean;
  /** 可选场地 ID → 简称/编号映射，用于跨场地冲突提示文案 */
  roomLabelsById?: Record<string, string>;
}

/** 统计用户当前持有的进行中预约数量（已预约 + 使用中） */
export function countUserActiveBookings(reservations: Reservation[], userId: string): number {
  return reservations.filter((item) => item.userId === userId && isBlockingReservation(item))
    .length;
}

/**
 * 查找同一用户在同一天内、与指定时间段 [startTime, endTime) 重叠的其他场地预约。
 * 用于防止一人在同一时段同时占据多间教室。
 */
export function findUserOverlappingReservations(
  reservations: Reservation[],
  userId: string,
  date: string,
  startTime: string,
  endTime: string,
  excludeRoomId?: string,
  excludeId?: string,
): Reservation[] {
  const start = parseTimeToMinutes(startTime);
  const end = parseTimeToMinutes(endTime);
  if (start === null || end === null || start >= end) return [];

  return reservations.filter((item) => {
    if (item.userId !== userId || item.date !== date) return false;
    if (excludeRoomId && item.roomId === excludeRoomId) return false;
    if (excludeId && item.id === excludeId) return false;
    if (!isBlockingReservation(item)) return false;

    const itemStart = parseTimeToMinutes(item.startTime);
    const itemEnd = parseTimeToMinutes(item.endTime);
    if (itemStart === null || itemEnd === null) return false;
    return isTimeRangeOverlapping(start, end, itemStart, itemEnd);
  });
}

/** 判断某条预约当前是否占用场地时间槽 */
export function isBlockingReservation(reservation: Reservation): boolean {
  return BLOCKING_STATUSES.includes(reservation.status);
}

/**
 * 查找同一场地、同一天内与指定时间段 [startTime, endTime) 冲突的占位预约。
 * 改期场景通过 excludeId 排除被修改的预约自身，防止误判为自我冲突。
 */
export function findConflictingReservations(
  reservations: Reservation[],
  roomId: string,
  date: string,
  startTime: string,
  endTime: string,
  excludeId?: string,
): Reservation[] {
  const start = parseTimeToMinutes(startTime);
  const end = parseTimeToMinutes(endTime);
  if (start === null || end === null || start >= end) return [];

  return reservations.filter((item) => {
    if (item.roomId !== roomId || item.date !== date) return false;
    if (excludeId && item.id === excludeId) return false;
    if (!isBlockingReservation(item)) return false;

    const itemStart = parseTimeToMinutes(item.startTime);
    const itemEnd = parseTimeToMinutes(item.endTime);
    if (itemStart === null || itemEnd === null) return false;
    return isTimeRangeOverlapping(start, end, itemStart, itemEnd);
  });
}

/**
 * 推荐同场地当天距离期望开始时间最近的可用时段，时长保持与用户输入一致。
 * 会自动过滤早于当前时间的已过期时段，避免推荐不可预约的时间。
 */
export function suggestAvailableSlots(
  room: Room,
  reservations: Reservation[],
  date: string,
  preferredStartTime: string,
  durationMinutes: number,
  excludeId?: string,
  maxCount: number = BUSINESS_RULES.MAX_SUGGESTIONS,
  nowDate?: string,
  nowTime?: string,
  viewerUserId?: string,
): TimeSlotSuggestion[] {
  const open = parseTimeToMinutes(room.openTime);
  const close = parseTimeToMinutes(room.closeTime);
  const preferred = parseTimeToMinutes(preferredStartTime);
  if (open === null || close === null || durationMinutes <= 0) return [];

  // 若目标日期已过，当天无任何可推荐时段
  if (nowDate && date < nowDate) return [];

  const minAllowedStart =
    nowDate && nowTime && date === nowDate ? (parseTimeToMinutes(nowTime) ?? open) : open;

  const step = BUSINESS_RULES.SLOT_MINUTES;
  const alignedDuration = Math.max(step, Math.ceil(durationMinutes / step) * step);
  const candidates: Array<{ start: number; end: number; distance: number }> = [];

  for (
    let start = Math.max(open, Math.ceil(minAllowedStart / step) * step);
    start + alignedDuration <= close;
    start += step
  ) {
    const end = start + alignedDuration;
    const startLabel = formatMinutesToTime(start);
    const endLabel = formatMinutesToTime(end);
    const conflicts = findConflictingReservations(
      reservations,
      room.id,
      date,
      startLabel,
      endLabel,
      excludeId,
    );
    const userOverlaps = viewerUserId
      ? findUserOverlappingReservations(
          reservations,
          viewerUserId,
          date,
          startLabel,
          endLabel,
          room.id,
          excludeId,
        )
      : [];
    if (conflicts.length === 0 && userOverlaps.length === 0) {
      const distance = preferred === null ? start - open : Math.abs(start - preferred);
      candidates.push({ start, end, distance });
    }
  }

  candidates.sort((a, b) => {
    if (a.distance !== b.distance) return a.distance - b.distance;
    return a.start - b.start;
  });

  const picked: TimeSlotSuggestion[] = [];
  for (const item of candidates) {
    const overlapsPicked = picked.some((p) => {
      const ps = parseTimeToMinutes(p.startTime) ?? 0;
      return Math.abs(ps - item.start) < Math.max(step, alignedDuration / 2);
    });
    if (!overlapsPicked || candidates.length <= maxCount) {
      picked.push({
        startTime: formatMinutesToTime(item.start),
        endTime: formatMinutesToTime(item.end),
      });
    }
    if (picked.length >= maxCount) break;
  }
  return picked;
}

function formatConflictMessage(conflict: Reservation, options: ValidateBookingOptions): string {
  const range = `${conflict.startTime}–${conflict.endTime}`;
  const statusLabel = STATUS_META[conflict.status].label;

  if (options.viewerUserId && conflict.userId === options.viewerUserId) {
    return `与你的另一条预约「${conflict.title}」（${range}）时间重叠`;
  }
  if (options.viewerIsAdmin) {
    return `该场地 ${range} 已被 ${conflict.userName} 预约（${conflict.title}，${statusLabel}）`;
  }
  return `该场地 ${range} 已被他人占用（${statusLabel}），请更换时间或场地`;
}

/**
 * 预约创建 / 改期统一校验引擎（纯函数）。
 * 覆盖：场地存在性与维护状态、日期格式、半小时粒度、营业时间、时长上下限、
 * 参会人数上限、过往时段拦截以及左闭右开冲突检测。
 */
export function validateBookingDraft(
  draft: BookingDraft,
  room: Room | undefined,
  existingReservations: Reservation[],
  options: ValidateBookingOptions = {},
): ConflictCheckResult {
  const issues: ValidationIssue[] = [];

  if (!room) {
    issues.push({
      field: 'roomId',
      code: 'ROOM_NOT_FOUND',
      message: '未找到所选场地，请重新选择',
    });
    return { valid: false, issues, conflicts: [], suggestions: [] };
  }

  if (room.status === 'maintenance') {
    issues.push({
      field: 'roomStatus',
      code: 'ROOM_MAINTENANCE',
      message: `${room.name} 目前维护中，暂不开放预约`,
    });
  }

  if (!isValidDateString(draft.date)) {
    issues.push({
      field: 'date',
      code: 'INVALID_DATE',
      message: '请选择有效的预约日期',
    });
  } else if (options.nowDate) {
    const maxDate = shiftDate(options.nowDate, BUSINESS_RULES.MAX_ADVANCE_DAYS - 1);
    if (draft.date > maxDate) {
      issues.push({
        field: 'date',
        code: 'DATE_OUT_OF_RANGE',
        message: `最多可预约 ${BUSINESS_RULES.MAX_ADVANCE_DAYS} 天内的时段（最晚可约 ${maxDate}）`,
      });
    }
  }

  const trimmedTitle = draft.title.trim();
  if (trimmedTitle.length < 2) {
    issues.push({
      field: 'title',
      code: 'EMPTY_TITLE',
      message: '请填写至少 2 个字的预约用途',
    });
  }

  if (!Number.isInteger(draft.attendees) || draft.attendees < 1) {
    issues.push({
      field: 'attendees',
      code: 'INVALID_ATTENDEES',
      message: '使用人数须为大于 0 的整数',
    });
  } else if (draft.attendees > room.capacity) {
    issues.push({
      field: 'attendees',
      code: 'EXCEEDS_CAPACITY',
      message: `使用人数（${draft.attendees} 人）超出该场地容纳上限（${room.capacity} 人）`,
    });
  }

  const start = parseTimeToMinutes(draft.startTime);
  const end = parseTimeToMinutes(draft.endTime);
  const open = parseTimeToMinutes(room.openTime);
  const close = parseTimeToMinutes(room.closeTime);

  let conflicts: Reservation[] = [];
  let suggestions: TimeSlotSuggestion[] = [];

  if (start === null || end === null || start >= end) {
    issues.push({
      field: 'time',
      code: 'INVALID_TIME_RANGE',
      message: '结束时间须晚于开始时间',
    });
  } else {
    if (start % BUSINESS_RULES.SLOT_MINUTES !== 0 || end % BUSINESS_RULES.SLOT_MINUTES !== 0) {
      issues.push({
        field: 'time',
        code: 'NOT_ALIGNED',
        message: '请选择整点或半点时间',
      });
    }

    if (open !== null && close !== null && (start < open || end > close)) {
      issues.push({
        field: 'time',
        code: 'OUTSIDE_OPEN_HOURS',
        message: `该场地仅在 ${room.openTime}–${room.closeTime} 开放`,
      });
    }

    const duration = end - start;
    if (duration < BUSINESS_RULES.MIN_DURATION_MINUTES) {
      issues.push({
        field: 'time',
        code: 'DURATION_TOO_SHORT',
        message: `单次预约至少 ${BUSINESS_RULES.MIN_DURATION_MINUTES} 分钟`,
      });
    } else if (duration > BUSINESS_RULES.MAX_DURATION_MINUTES) {
      issues.push({
        field: 'time',
        code: 'DURATION_TOO_LONG',
        message: `单次预约最长 ${BUSINESS_RULES.MAX_DURATION_MINUTES / 60} 小时，如需更长时间请分次预约`,
      });
    }

    if (options.nowDate && options.nowTime && isValidDateString(draft.date)) {
      const nowMin = parseTimeToMinutes(options.nowTime);
      if (
        draft.date < options.nowDate ||
        (draft.date === options.nowDate && nowMin !== null && start < nowMin)
      ) {
        issues.push({
          field: 'time',
          code: 'PAST_SLOT',
          message: `所选时间已过，请选择 ${options.nowTime} 之后的时段`,
        });
      }
    }

    if (isValidDateString(draft.date)) {
      conflicts = findConflictingReservations(
        existingReservations,
        room.id,
        draft.date,
        draft.startTime,
        draft.endTime,
        draft.excludeReservationId,
      );

      const userOverlaps =
        options.viewerUserId && !options.viewerIsAdmin
          ? findUserOverlappingReservations(
              existingReservations,
              options.viewerUserId,
              draft.date,
              draft.startTime,
              draft.endTime,
              room.id,
              draft.excludeReservationId,
            )
          : [];

      if (conflicts.length > 0) {
        issues.push({
          field: 'conflict',
          code: 'TIME_CONFLICT',
          message: formatConflictMessage(conflicts[0], options),
        });
      }

      if (userOverlaps.length > 0) {
        const other = userOverlaps[0];
        const roomLabel = options.roomLabelsById?.[other.roomId] ?? other.roomId;
        issues.push({
          field: 'conflict',
          code: 'USER_TIME_CONFLICT',
          message: `你在 ${other.startTime}–${other.endTime} 已预约「${roomLabel}」（${other.title}），不能同时占用多间场地`,
        });
      }

      if (conflicts.length > 0 || userOverlaps.length > 0) {
        suggestions = suggestAvailableSlots(
          room,
          existingReservations,
          draft.date,
          draft.startTime,
          duration,
          draft.excludeReservationId,
          BUSINESS_RULES.MAX_SUGGESTIONS,
          options.nowDate,
          options.nowTime,
          options.viewerIsAdmin ? undefined : options.viewerUserId,
        );
      }
    }
  }

  // 并发预约配额限制（仅新建预约且非管理员时检查）
  if (options.viewerUserId && !options.viewerIsAdmin && !draft.excludeReservationId) {
    const activeCount = countUserActiveBookings(existingReservations, options.viewerUserId);
    if (activeCount >= BUSINESS_RULES.MAX_ACTIVE_BOOKINGS_PER_USER) {
      issues.push({
        field: 'quota',
        code: 'QUOTA_EXCEEDED',
        message: `你当前已有 ${activeCount} 条进行中预约，每人同时最多持有 ${BUSINESS_RULES.MAX_ACTIVE_BOOKINGS_PER_USER} 条，请先完成或取消部分预约`,
      });
    }
  }

  return {
    valid: issues.length === 0,
    issues,
    conflicts,
    suggestions,
  };
}

/** 计算当前时间相对某条预约的签到窗口状态 */
export function getCheckInWindowState(
  reservation: Reservation,
  nowDate: string,
  nowTime: string,
): { allowed: boolean; reason: string } {
  if (reservation.status !== 'approved') {
    return { allowed: false, reason: '当前状态无需签到' };
  }
  if (reservation.date !== nowDate) {
    return {
      allowed: false,
      reason:
        reservation.date > nowDate
          ? `未到预约日期（${reservation.date}）`
          : `预约日期已过（${reservation.date}）`,
    };
  }
  const start = parseTimeToMinutes(reservation.startTime);
  const now = parseTimeToMinutes(nowTime);
  if (start === null || now === null) {
    return { allowed: false, reason: '时间信息异常' };
  }
  const earliest = start - BUSINESS_RULES.CHECK_IN_EARLY_MINUTES;
  const latest = start + BUSINESS_RULES.CHECK_IN_GRACE_MINUTES;
  if (now < earliest) {
    return {
      allowed: false,
      reason: `未到签到时间（${formatMinutesToTime(earliest)} 开放）`,
    };
  }
  if (now > latest) {
    return {
      allowed: false,
      reason: `已过签到截止时间（${formatMinutesToTime(latest)}），等待系统释放`,
    };
  }
  return { allowed: true, reason: `可签到（截止 ${formatMinutesToTime(latest)}）` };
}

/** 找出所有已超过宽限期未签到的 approved 预约 */
export function findExpiredUncheckedReservations(
  reservations: Reservation[],
  nowDate: string,
  nowTime: string,
): Reservation[] {
  const now = parseTimeToMinutes(nowTime) ?? 0;
  return reservations.filter((item) => {
    if (item.status !== 'approved') return false;
    if (item.date < nowDate) return true;
    if (item.date > nowDate) return false;
    const start = parseTimeToMinutes(item.startTime);
    if (start === null) return false;
    return now > start + BUSINESS_RULES.CHECK_IN_GRACE_MINUTES;
  });
}

/** 生成 4 位数字签到核销码（可传入需避开的已有码，保证同日同场地不重复） */
export function generateCheckInCode(excludeCodes: ReadonlySet<string> = new Set()): string {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const candidate = String(Math.floor(1000 + Math.random() * 9000));
    if (!excludeCodes.has(candidate)) return candidate;
  }
  return String(Math.floor(1000 + Math.random() * 9000));
}
