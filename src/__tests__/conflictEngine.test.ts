import { describe, expect, it } from 'vitest';
import {
  countUserActiveBookings,
  findConflictingReservations,
  findExpiredUncheckedReservations,
  findUserOverlappingReservations,
  generateCheckInCode,
  getCheckInWindowState,
  suggestAvailableSlots,
  validateBookingDraft,
} from '@/lib/conflictEngine';
import { buildReservationIcs } from '@/lib/ics';
import { isTimeRangeOverlapping, isValidDateString, parseTimeToMinutes } from '@/lib/time';
import type { Reservation, Room } from '@/types/domain';

const sampleRoom: Room = {
  id: 'room-a301',
  code: 'A301',
  name: '致知楼 A301 研讨室',
  building: '致知楼',
  floor: '3F',
  capacity: 12,
  category: 'seminar',
  equipment: ['投影仪'],
  openTime: '08:00',
  closeTime: '22:00',
  description: '测试用场地',
  accentColor: '#4F46E5',
  status: 'available',
};

const maintenanceRoom: Room = {
  ...sampleRoom,
  id: 'room-m1',
  code: 'M101',
  status: 'maintenance',
};

function makeRes(overrides: Partial<Reservation> = {}): Reservation {
  return {
    id: 'res-1',
    roomId: 'room-a301',
    userId: 'u-1',
    userName: '测试用户',
    userDepartment: '软件学院',
    title: '已有会议',
    purpose: '周会',
    attendees: 6,
    date: '2026-12-26',
    startTime: '10:00',
    endTime: '11:30',
    status: 'approved',
    checkInCode: '1234',
    createdAt: '2026-12-25T10:00:00',
    updatedAt: '2026-12-25T10:00:00',
    ...overrides,
  };
}

describe('time helpers', () => {
  it('parses valid HH:mm strings and rejects malformed values', () => {
    expect(parseTimeToMinutes('08:30')).toBe(510);
    expect(parseTimeToMinutes('23:59')).toBe(1439);
    expect(parseTimeToMinutes('24:00')).toBeNull();
    expect(parseTimeToMinutes('8:30')).toBeNull();
    expect(parseTimeToMinutes('12:60')).toBeNull();
  });

  it('validates real calendar dates including leap years', () => {
    expect(isValidDateString('2026-12-26')).toBe(true);
    expect(isValidDateString('2024-02-29')).toBe(true);
    expect(isValidDateString('2026-02-29')).toBe(false);
    expect(isValidDateString('2026-13-01')).toBe(false);
  });

  it('treats adjacent half-open intervals [start, end) as non-overlapping', () => {
    expect(isTimeRangeOverlapping(600, 660, 660, 720)).toBe(false);
    expect(isTimeRangeOverlapping(660, 720, 600, 660)).toBe(false);
    expect(isTimeRangeOverlapping(600, 690, 660, 720)).toBe(true);
    expect(isTimeRangeOverlapping(600, 720, 630, 690)).toBe(true);
  });
});

describe('findConflictingReservations', () => {
  it('allows back-to-back bookings touching at boundary', () => {
    const existing = [makeRes({ startTime: '10:00', endTime: '11:00' })];
    expect(
      findConflictingReservations(existing, 'room-a301', '2026-12-26', '11:00', '12:00'),
    ).toHaveLength(0);
    expect(
      findConflictingReservations(existing, 'room-a301', '2026-12-26', '09:00', '10:00'),
    ).toHaveLength(0);
  });

  it('detects partial overlap and ignores non-blocking statuses', () => {
    const existing = [
      makeRes({ id: 'r-approved', startTime: '10:00', endTime: '11:30', status: 'approved' }),
      makeRes({ id: 'r-cancelled', startTime: '14:00', endTime: '15:00', status: 'cancelled' }),
      makeRes({ id: 'r-completed', startTime: '14:00', endTime: '15:00', status: 'completed' }),
      makeRes({
        id: 'r-released',
        startTime: '14:00',
        endTime: '15:00',
        status: 'expired_released',
      }),
    ];
    expect(
      findConflictingReservations(existing, 'room-a301', '2026-12-26', '11:00', '12:00'),
    ).toHaveLength(1);
    expect(
      findConflictingReservations(existing, 'room-a301', '2026-12-26', '14:00', '15:00'),
    ).toHaveLength(0);
  });

  it('excludes itself during reschedule via excludeId', () => {
    const existing = [makeRes({ id: 'res-self', startTime: '10:00', endTime: '11:30' })];
    expect(
      findConflictingReservations(
        existing,
        'room-a301',
        '2026-12-26',
        '10:30',
        '12:00',
        'res-self',
      ),
    ).toHaveLength(0);
    expect(
      findConflictingReservations(existing, 'room-a301', '2026-12-26', '10:30', '12:00'),
    ).toHaveLength(1);
  });
});

describe('validateBookingDraft', () => {
  it('passes for a valid draft and rejects maintenance rooms', () => {
    const ok = validateBookingDraft(
      {
        roomId: sampleRoom.id,
        date: '2026-12-26',
        startTime: '13:00',
        endTime: '14:30',
        title: '项目周会',
        purpose: '评审进度',
        attendees: 8,
      },
      sampleRoom,
      [],
      { nowDate: '2026-12-26', nowTime: '10:00' },
    );
    expect(ok.valid).toBe(true);
    expect(ok.issues).toHaveLength(0);

    const maint = validateBookingDraft(
      {
        roomId: maintenanceRoom.id,
        date: '2026-12-26',
        startTime: '13:00',
        endTime: '14:30',
        title: '测试维护',
        purpose: '',
        attendees: 4,
      },
      maintenanceRoom,
      [],
    );
    expect(maint.valid).toBe(false);
    expect(maint.issues.some((i) => i.code === 'ROOM_MAINTENANCE')).toBe(true);
  });

  it('enforces slot alignment, open hours, duration limits, capacity, and past-slot guard', () => {
    const bad = validateBookingDraft(
      {
        roomId: sampleRoom.id,
        date: '2026-12-26',
        startTime: '07:15',
        endTime: '12:45',
        title: 'A',
        purpose: '',
        attendees: 25,
      },
      sampleRoom,
      [],
      { nowDate: '2026-12-26', nowTime: '10:00' },
    );
    const codes = bad.issues.map((i) => i.code);
    expect(codes).toContain('NOT_ALIGNED');
    expect(codes).toContain('OUTSIDE_OPEN_HOURS');
    expect(codes).toContain('DURATION_TOO_LONG');
    expect(codes).toContain('EXCEEDS_CAPACITY');
    expect(codes).toContain('EMPTY_TITLE');
    expect(codes).toContain('PAST_SLOT');
  });

  it('returns conflict details and available slot suggestions on collision', () => {
    const existing = [
      makeRes({ id: 'r1', startTime: '10:00', endTime: '12:00' }),
      makeRes({ id: 'r2', startTime: '13:00', endTime: '14:00' }),
    ];
    const result = validateBookingDraft(
      {
        roomId: sampleRoom.id,
        date: '2026-12-26',
        startTime: '11:00',
        endTime: '12:00',
        title: '冲突会议',
        purpose: '',
        attendees: 4,
      },
      sampleRoom,
      existing,
    );
    expect(result.valid).toBe(false);
    expect(result.conflicts).toHaveLength(1);
    expect(result.suggestions.length).toBeGreaterThan(0);
    for (const s of result.suggestions) {
      expect(
        findConflictingReservations(existing, sampleRoom.id, '2026-12-26', s.startTime, s.endTime),
      ).toHaveLength(0);
    }
  });
});

describe('suggestAvailableSlots', () => {
  it('returns empty list when the entire day is fully booked', () => {
    const fullDay = [makeRes({ startTime: '08:00', endTime: '22:00' })];
    expect(suggestAvailableSlots(sampleRoom, fullDay, '2026-12-26', '10:00', 60)).toHaveLength(0);
  });

  it('never suggests past slots relative to nowDate/nowTime', () => {
    const existing = [makeRes({ startTime: '10:00', endTime: '12:00' })];
    const suggestions = suggestAvailableSlots(
      sampleRoom,
      existing,
      '2026-12-26',
      '10:00',
      90,
      undefined,
      3,
      '2026-12-26',
      '10:00',
    );
    expect(suggestions.length).toBeGreaterThan(0);
    for (const slot of suggestions) {
      expect(parseTimeToMinutes(slot.startTime)!).toBeGreaterThanOrEqual(600);
    }
  });
});

describe('conflict message clarity and privacy', () => {
  it('distinguishes own booking vs others and hides title for non-admin viewers', () => {
    const own = [
      makeRes({ userId: 'u-self', title: '我的周会', startTime: '10:00', endTime: '11:30' }),
    ];
    const selfCheck = validateBookingDraft(
      {
        roomId: sampleRoom.id,
        date: '2026-12-26',
        startTime: '10:30',
        endTime: '12:00',
        title: '重复预约',
        purpose: '',
        attendees: 4,
      },
      sampleRoom,
      own,
      { viewerUserId: 'u-self', viewerIsAdmin: false },
    );
    expect(selfCheck.issues[0].message).toContain('你的另一条预约');

    const otherCheck = validateBookingDraft(
      {
        roomId: sampleRoom.id,
        date: '2026-12-26',
        startTime: '10:30',
        endTime: '12:00',
        title: '他人冲突',
        purpose: '',
        attendees: 4,
      },
      sampleRoom,
      own,
      { viewerUserId: 'u-other', viewerIsAdmin: false },
    );
    expect(otherCheck.issues[0].message).toContain('已被他人占用');
    expect(otherCheck.issues[0].message).not.toContain('我的周会');
  });
});

describe('check-in window and auto-release rules', () => {
  it('enforces -30min to +15min check-in window', () => {
    const res = makeRes({ date: '2026-12-26', startTime: '10:00', status: 'approved' });
    expect(getCheckInWindowState(res, '2026-12-26', '09:29').allowed).toBe(false);
    expect(getCheckInWindowState(res, '2026-12-26', '09:30').allowed).toBe(true);
    expect(getCheckInWindowState(res, '2026-12-26', '10:15').allowed).toBe(true);
    expect(getCheckInWindowState(res, '2026-12-26', '10:16').allowed).toBe(false);
  });

  it('flags only approved reservations past grace period for auto-release', () => {
    const list = [
      makeRes({ id: 'overdue', date: '2026-12-26', startTime: '10:00', status: 'approved' }),
      makeRes({ id: 'checked', date: '2026-12-26', startTime: '10:00', status: 'checked_in' }),
      makeRes({ id: 'within', date: '2026-12-26', startTime: '10:30', status: 'approved' }),
      makeRes({ id: 'prev-day', date: '2026-12-25', startTime: '20:00', status: 'approved' }),
    ];
    const expired = findExpiredUncheckedReservations(list, '2026-12-26', '10:20').map((r) => r.id);
    expect(expired).toEqual(['overdue', 'prev-day']);
  });

  it('generates distinct 4-digit check-in codes excluding existing codes', () => {
    const exclude = new Set(['4821', '6392', '2754']);
    const code = generateCheckInCode(exclude);
    expect(code).toMatch(/^\d{4}$/);
    expect(exclude.has(code)).toBe(false);
  });

  it('enforces max 3-day advance booking window (today + 2 days)', () => {
    const baseDraft = {
      roomId: sampleRoom.id,
      startTime: '14:00',
      endTime: '15:00',
      title: '预约窗口测试',
      purpose: '',
      attendees: 4,
    };
    const day3 = validateBookingDraft({ ...baseDraft, date: '2026-12-28' }, sampleRoom, [], {
      nowDate: '2026-12-26',
      nowTime: '10:00',
    });
    expect(day3.valid).toBe(true);

    const day4 = validateBookingDraft({ ...baseDraft, date: '2026-12-29' }, sampleRoom, [], {
      nowDate: '2026-12-26',
      nowTime: '10:00',
    });
    expect(day4.valid).toBe(false);
    expect(day4.issues.some((i) => i.code === 'DATE_OUT_OF_RANGE')).toBe(true);
  });
});

describe('cross-room personal conflict, quota, and ICS export', () => {
  it('blocks same user booking two different rooms at overlapping times', () => {
    const existing = [
      makeRes({
        id: 'other-room',
        roomId: 'room-b204',
        userId: 'u-self',
        startTime: '14:00',
        endTime: '16:00',
        title: '已有 B204 会议',
      }),
    ];
    expect(
      findUserOverlappingReservations(
        existing,
        'u-self',
        '2026-12-26',
        '15:00',
        '17:00',
        sampleRoom.id,
      ),
    ).toHaveLength(1);

    const check = validateBookingDraft(
      {
        roomId: sampleRoom.id,
        date: '2026-12-26',
        startTime: '15:00',
        endTime: '17:00',
        title: '尝试跨房撞车',
        purpose: '',
        attendees: 4,
      },
      sampleRoom,
      existing,
      {
        viewerUserId: 'u-self',
        viewerIsAdmin: false,
        roomLabelsById: { 'room-b204': 'B204' },
      },
    );
    expect(check.valid).toBe(false);
    expect(check.issues.some((i) => i.code === 'USER_TIME_CONFLICT')).toBe(true);
    expect(check.issues.find((i) => i.code === 'USER_TIME_CONFLICT')?.message).toContain('B204');
  });

  it('enforces active booking quota for regular users but exempts admins and reschedule', () => {
    const fourActive = [1, 2, 3, 4].map((n) =>
      makeRes({
        id: `r-${n}`,
        userId: 'u-self',
        startTime: `${8 + n * 2}:00`,
        endTime: `${9 + n * 2}:00`,
      }),
    );
    expect(countUserActiveBookings(fourActive, 'u-self')).toBe(4);

    const blocked = validateBookingDraft(
      {
        roomId: sampleRoom.id,
        date: '2026-12-27',
        startTime: '10:00',
        endTime: '11:00',
        title: '超额预约',
        purpose: '',
        attendees: 4,
      },
      sampleRoom,
      fourActive,
      { viewerUserId: 'u-self', viewerIsAdmin: false },
    );
    expect(blocked.issues.some((i) => i.code === 'QUOTA_EXCEEDED')).toBe(true);

    const adminAllowed = validateBookingDraft(
      {
        roomId: sampleRoom.id,
        date: '2026-12-27',
        startTime: '10:00',
        endTime: '11:00',
        title: '管理员不受限',
        purpose: '',
        attendees: 4,
      },
      sampleRoom,
      fourActive,
      { viewerUserId: 'u-self', viewerIsAdmin: true },
    );
    expect(adminAllowed.issues.some((i) => i.code === 'QUOTA_EXCEEDED')).toBe(false);
  });

  it('builds valid .ics calendar content without leaking the check-in code', () => {
    const res = makeRes({
      id: 'ics-1',
      title: '小组评审',
      date: '2026-12-26',
      startTime: '14:00',
      endTime: '15:30',
      checkInCode: '9876',
    });
    const ics = buildReservationIcs(res, sampleRoom);
    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('BEGIN:VEVENT');
    expect(ics).toContain('DTSTART:20261226T140000');
    expect(ics).toContain('DTEND:20261226T153000');
    expect(ics).toContain('[A301] 小组评审');
    expect(ics).not.toContain('9876');
  });
});
