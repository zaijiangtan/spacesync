import { BLOCKING_STATUSES, BUSINESS_RULES } from '@/config/rules';
import {
  isTimeRangeOverlapping,
  isValidDateString,
  parseTimeToMinutes,
  formatMinutesToTime,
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
 * 推荐同场地当天距离期望开始时间最近的空闲时段，时长保持与用户输入一致。
 */
export function suggestAvailableSlots(
  room: Room,
  reservations: Reservation[],
  date: string,
  preferredStartTime: string,
  durationMinutes: number,
  excludeId?: string,
  maxCount: number = BUSINESS_RULES.MAX_SUGGESTIONS,
): TimeSlotSuggestion[] {
  const open = parseTimeToMinutes(room.openTime);
  const close = parseTimeToMinutes(room.closeTime);
  const preferred = parseTimeToMinutes(preferredStartTime);
  if (open === null || close === null || durationMinutes <= 0) return [];

  const step = BUSINESS_RULES.SLOT_MINUTES;
  const alignedDuration = Math.max(step, Math.ceil(durationMinutes / step) * step);
  const candidates: Array<{ start: number; end: number; distance: number }> = [];

  for (let start = open; start + alignedDuration <= close; start += step) {
    const end = start + alignedDuration;
    const conflicts = findConflictingReservations(
      reservations,
      room.id,
      date,
      formatMinutesToTime(start),
      formatMinutesToTime(end),
      excludeId,
    );
    if (conflicts.length === 0) {
      const distance = preferred === null ? start - open : Math.abs(start - preferred);
      candidates.push({ start, end, distance });
    }
  }

  // 优先推荐距离目标时间最近且不与已选起点完全相同的时段
  candidates.sort((a, b) => {
    if (a.distance !== b.distance) return a.distance - b.distance;
    return a.start - b.start;
  });

  const picked: TimeSlotSuggestion[] = [];
  for (const item of candidates) {
    // 尽量让推荐结果彼此错开，避免全挤在相邻半小时里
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
      message: `${room.name} 当前维护中，暂不开放预约`,
    });
  }

  if (!isValidDateString(draft.date)) {
    issues.push({
      field: 'date',
      code: 'INVALID_DATE',
      message: '预约日期格式不正确，应为 YYYY-MM-DD',
    });
  }

  const trimmedTitle = draft.title.trim();
  if (trimmedTitle.length < 2) {
    issues.push({
      field: 'title',
      code: 'EMPTY_TITLE',
      message: '请输入不少于 2 个字的会议/活动主题',
    });
  }

  if (!Number.isInteger(draft.attendees) || draft.attendees < 1) {
    issues.push({
      field: 'attendees',
      code: 'INVALID_ATTENDEES',
      message: '预计人数须为大于 0 的整数',
    });
  } else if (draft.attendees > room.capacity) {
    issues.push({
      field: 'attendees',
      code: 'EXCEEDS_CAPACITY',
      message: `预计人数（${draft.attendees} 人）超过场地容量上限（${room.capacity} 人）`,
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
      message: '结束时间必须晚于开始时间',
    });
  } else {
    if (start % BUSINESS_RULES.SLOT_MINUTES !== 0 || end % BUSINESS_RULES.SLOT_MINUTES !== 0) {
      issues.push({
        field: 'time',
        code: 'NOT_ALIGNED',
        message: `时间需按 ${BUSINESS_RULES.SLOT_MINUTES} 分钟粒度对齐（整点或半点）`,
      });
    }

    if (open !== null && close !== null && (start < open || end > close)) {
      issues.push({
        field: 'time',
        code: 'OUTSIDE_OPEN_HOURS',
        message: `该场地开放时间为 ${room.openTime}–${room.closeTime}，请调整时段`,
      });
    }

    const duration = end - start;
    if (duration < BUSINESS_RULES.MIN_DURATION_MINUTES) {
      issues.push({
        field: 'time',
        code: 'DURATION_TOO_SHORT',
        message: `单次预约最短 ${BUSINESS_RULES.MIN_DURATION_MINUTES} 分钟`,
      });
    } else if (duration > BUSINESS_RULES.MAX_DURATION_MINUTES) {
      issues.push({
        field: 'time',
        code: 'DURATION_TOO_LONG',
        message: `单次预约最长 ${BUSINESS_RULES.MAX_DURATION_MINUTES / 60} 小时，如需更久请分次申请`,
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
          message: `不可预约早于当前演示时间（${options.nowDate} ${options.nowTime}）的时段`,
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

      if (conflicts.length > 0) {
        const first = conflicts[0];
        issues.push({
          field: 'conflict',
          code: 'TIME_CONFLICT',
          message: `与「${first.title}」（${first.startTime}–${first.endTime}）时间冲突`,
        });
        suggestions = suggestAvailableSlots(
          room,
          existingReservations,
          draft.date,
          draft.startTime,
          duration,
          draft.excludeReservationId,
        );
      }
    }
  }

  return {
    valid: issues.length === 0,
    issues,
    conflicts,
    suggestions,
  };
}

/** 计算当前演示时间相对某条预约的签到窗口状态 */
export function getCheckInWindowState(
  reservation: Reservation,
  nowDate: string,
  nowTime: string,
): { allowed: boolean; reason: string } {
  if (reservation.status !== 'approved') {
    return { allowed: false, reason: '仅“已通过”状态的预约可执行签到' };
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
    return { allowed: false, reason: '时间格式异常' };
  }
  const earliest = start - BUSINESS_RULES.CHECK_IN_EARLY_MINUTES;
  const latest = start + BUSINESS_RULES.CHECK_IN_GRACE_MINUTES;
  if (now < earliest) {
    return {
      allowed: false,
      reason: `未到签到窗口（将于 ${formatMinutesToTime(earliest)} 开放签到）`,
    };
  }
  if (now > latest) {
    return {
      allowed: false,
      reason: `已超过签到宽限期（截止 ${formatMinutesToTime(latest)}），可由系统释放槽位`,
    };
  }
  return { allowed: true, reason: `签到窗口开放中（截止 ${formatMinutesToTime(latest)}）` };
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

/** 生成 4 位数字签到核销码 */
export function generateCheckInCode(): string {
  return String(Math.floor(1000 + Math.random() * 9000));
}
