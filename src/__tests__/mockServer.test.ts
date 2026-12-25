import { beforeEach, describe, expect, it } from 'vitest';
import {
  ApiError,
  mockApproveReservation,
  mockCancelReservation,
  mockCheckInReservation,
  mockCreateReservation,
  mockListReservations,
  mockRejectReservation,
  mockRescheduleReservation,
  mockResetDemo,
  mockRunAutoRelease,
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

  it('creates a reservation, blocks duplicate conflict, and allows reschedule excluding self', () => {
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
    expect(created.status).toBe('pending');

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

    // 本人改期与自身原时段有交叠应成功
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
  });

  it('enforces admin role on approve/reject and releases slots on cancel or reject', () => {
    const pending = mockListReservations().find((r) => r.status === 'pending')!;
    expect(() => mockApproveReservation(pending.id, userLin)).toThrowError(/管理员/);
    expect(() => mockRejectReservation(pending.id, '无', admin)).toThrowError(/至少 2 字/);

    const approved = mockApproveReservation(pending.id, admin);
    expect(approved.status).toBe('approved');

    const cancelled = mockCancelReservation(approved.id, userLin);
    expect(cancelled.status).toBe('cancelled');
  });

  it('validates check-in code and auto-releases expired reservations', () => {
    const target = mockListReservations().find((r) => r.id === 'res-1001')!; // 09:30-11:00, code 4821
    // 10:00 处于 09:00-09:45 签到窗口之外（已超时）
    expect(() => mockCheckInReservation(target.id, target.checkInCode, userLin)).toThrowError(
      /截止时间/,
    );

    const released = mockRunAutoRelease();
    expect(released.released.some((r) => r.id === 'res-1001')).toBe(true);

    // 调整到 09:15 验证错码拦截与正码通过
    mockResetDemo();
    mockUpdateDemoClock('2026-12-26', '09:15');
    expect(() => mockCheckInReservation('res-1001', '0000', userLin)).toThrowError(/不正确/);
    const checked = mockCheckInReservation('res-1001', '4821', userLin);
    expect(checked.status).toBe('checked_in');
  });

  it('allows only admins to toggle room maintenance and restore availability', () => {
    expect(() => mockUpdateRoomStatus('room-a305', 'available', userLin)).toThrowError(/管理员/);
    const restored = mockUpdateRoomStatus('room-a305', 'available', admin);
    expect(restored.status).toBe('available');
    const back = mockUpdateRoomStatus('room-a305', 'maintenance', admin);
    expect(back.status).toBe('maintenance');
  });
});
