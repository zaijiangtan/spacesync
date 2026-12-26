import { beforeEach, describe, expect, it } from 'vitest';
import {
  ApiError,
  mockCancelReservation,
  mockCheckInReservation,
  mockCreateReservation,
  mockListReservations,
  mockRescheduleReservation,
  mockResetDemo,
  mockUpdateDemoClock,
  mockUpdateRoomStatus,
} from '@/api/mockServer';
import { MOCK_USERS } from '@/config/rules';

const userLin = MOCK_USERS[0];
const userChen = MOCK_USERS[1];
const admin = MOCK_USERS[2];

describe('mockServer atomic rules and state machine', () => {
  beforeEach(() => {
    mockResetDemo();
    mockUpdateDemoClock('2026-12-26', '10:00');
  });

  it('auto-confirms bookings immediately, blocks overlap, and allows reschedule excluding self', () => {
    const created = mockCreateReservation({
      actor: userLin,
      draft: {
        roomId: 'room-a301',
        date: '2026-12-26',
        startTime: '11:30',
        endTime: '13:00',
        title: '单测预约流程',
        purpose: '验证冲突与改期',
        attendees: 5,
      },
    });
    expect(created.status).toBe('approved');
    expect(created.checkInCode).toMatch(/^\d{4}$/);
    const originalCode = created.checkInCode;

    // 另一用户尝试预约重叠时段应返回 409 冲突
    expect(() =>
      mockCreateReservation({
        actor: userChen,
        draft: {
          roomId: 'room-a301',
          date: '2026-12-26',
          startTime: '12:00',
          endTime: '13:30',
          title: '重叠预约',
          purpose: '',
          attendees: 4,
        },
      }),
    ).toThrowError(ApiError);

    // 本人改期与自身原时段有交叠应成功且保持已预约状态
    const moved = mockRescheduleReservation({
      reservationId: created.id,
      actor: userLin,
      draft: {
        roomId: 'room-a301',
        date: '2026-12-26',
        startTime: '12:00',
        endTime: '13:30',
        title: '单测预约流程（已改期）',
        purpose: '验证自身排除',
        attendees: 5,
      },
    });
    expect(moved.startTime).toBe('12:00');
    expect(moved.status).toBe('approved');
    // 改期后重新生成独立签到码，旧码作废
    expect(moved.checkInCode).toMatch(/^\d{4}$/);
    expect(moved.checkInCode).not.toBe(originalCode);

    // 取消后释放时段
    const cancelled = mockCancelReservation(moved.id, userLin);
    expect(cancelled.status).toBe('cancelled');
  });

  it('validates per-booking unique check-in code inside window and auto-releases when overdue', () => {
    // res-1001 is A301 10:00–11:30 with bound code 4821; window 09:30–10:15
    const target = mockListReservations().find((r) => r.id === 'res-1001')!;
    // 非本人且非管理员不可核销他人预约
    expect(() => mockCheckInReservation('res-1001', target.checkInCode, userChen)).toThrowError(
      /仅申请人本人或管理员/,
    );
    const wrongCode = target.checkInCode === '0000' ? '9999' : '0000';
    expect(() => mockCheckInReservation('res-1001', wrongCode, userLin)).toThrowError(/不正确/);
    const checked = mockCheckInReservation('res-1001', target.checkInCode, userLin);
    expect(checked.status).toBe('checked_in');

    // 重置并推进时间到 10:20（超过 10:15），无需手动扫描即自动释放
    mockResetDemo();
    const clockResult = mockUpdateDemoClock('2026-12-26', '10:20');
    expect(clockResult.releasedCount).toBe(1);
    const after = mockListReservations().find((r) => r.id === 'res-1001')!;
    expect(after.status).toBe('expired_released');
  });

  it('allows only admins to toggle room maintenance and restore availability', () => {
    expect(() => mockUpdateRoomStatus('room-a305', 'available', userLin)).toThrowError(/管理员/);
    const restored = mockUpdateRoomStatus('room-a305', 'available', admin);
    expect(restored.status).toBe('available');
    const back = mockUpdateRoomStatus('room-a305', 'maintenance', admin);
    expect(back.status).toBe('maintenance');
  });
});
