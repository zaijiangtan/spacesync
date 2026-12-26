import { create } from 'zustand';
import { normalizeErrorMessage, setFaultInjection } from '@/api/client';
import { mockGetBootstrap } from '@/api/mockServer';
import { spaceApi } from '@/api/services';
import { DEFAULT_DEMO_DATE, DEFAULT_DEMO_TIME, MOCK_USERS } from '@/config/rules';
import { formatMinutesToTime, parseTimeToMinutes, shiftDate } from '@/lib/time';
import type { BookingDraft, Reservation, ReservationLog, Room, User } from '@/types/domain';

const initialSnapshot = mockGetBootstrap();

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface ToastMessage {
  id: string;
  type: ToastType;
  title: string;
  description?: string;
}

interface SpaceState {
  rooms: Room[];
  reservations: Reservation[];
  logs: ReservationLog[];
  currentUser: User;
  selectedDate: string;
  demoDate: string;
  demoTime: string;
  faultInjection: boolean;
  isLoading: boolean;
  isMutating: boolean;
  error: string | null;
  initialized: boolean;
  toasts: ToastMessage[];

  // Actions
  initialize: (force?: boolean) => Promise<void>;
  refreshData: () => Promise<void>;
  setCurrentUser: (userId: string) => void;
  setSelectedDate: (date: string) => void;
  toggleFaultInjection: (enabled: boolean) => void;
  advanceDemoTime: (minutes: number) => Promise<void>;
  setDemoClock: (date: string, time: string) => Promise<void>;
  resetDemoData: () => Promise<void>;

  createBooking: (draft: BookingDraft) => Promise<Reservation>;
  rescheduleBooking: (
    id: string,
    draft: Omit<BookingDraft, 'excludeReservationId'>,
  ) => Promise<Reservation>;
  approveBooking: (id: string) => Promise<void>;
  rejectBooking: (id: string, reason: string) => Promise<void>;
  cancelBooking: (id: string) => Promise<void>;
  checkInBooking: (id: string, code: string) => Promise<void>;
  completeBooking: (id: string) => Promise<void>;
  runAutoReleaseScan: () => Promise<number>;
  updateRoomStatus: (roomId: string, status: Room['status']) => Promise<void>;

  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
}

function makeToastId(): string {
  return `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

export const useSpaceStore = create<SpaceState>((set, get) => ({
  rooms: initialSnapshot.rooms,
  reservations: initialSnapshot.reservations,
  logs: initialSnapshot.logs,
  currentUser: MOCK_USERS[0],
  selectedDate: initialSnapshot.demoDate || DEFAULT_DEMO_DATE,
  demoDate: initialSnapshot.demoDate || DEFAULT_DEMO_DATE,
  demoTime: initialSnapshot.demoTime || DEFAULT_DEMO_TIME,
  faultInjection: false,
  isLoading: false,
  isMutating: false,
  error: null,
  initialized: true,
  toasts: [],

  pushToast: (toast) => {
    const id = makeToastId();
    set((state) => ({ toasts: [...state.toasts, { ...toast, id }].slice(-4) }));
    if (typeof window !== 'undefined') {
      window.setTimeout(() => {
        get().dismissToast(id);
      }, 4200);
    }
  },

  dismissToast: (id) => {
    set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }));
  },

  initialize: async (force = false) => {
    if (get().initialized && !force) return;
    set({ isLoading: true, error: null });
    try {
      const db = await spaceApi.bootstrap({ delayMs: 0 });
      set({
        rooms: db.rooms,
        reservations: db.reservations,
        logs: db.logs,
        demoDate: db.demoDate,
        demoTime: db.demoTime,
        selectedDate: get().initialized ? get().selectedDate : db.demoDate,
        isLoading: false,
        initialized: true,
      });
    } catch (err) {
      set({ isLoading: false, error: normalizeErrorMessage(err) });
    }
  },

  refreshData: async () => {
    set({ isLoading: true, error: null });
    try {
      const db = await spaceApi.bootstrap({ delayMs: 0 });
      set({
        rooms: db.rooms,
        reservations: db.reservations,
        logs: db.logs,
        demoDate: db.demoDate,
        demoTime: db.demoTime,
        isLoading: false,
        initialized: true,
      });
    } catch (err) {
      const message = normalizeErrorMessage(err);
      set({ isLoading: false, error: message });
      get().pushToast({ type: 'error', title: '刷新数据失败', description: message });
    }
  },

  setCurrentUser: (userId) => {
    const found = MOCK_USERS.find((u) => u.id === userId);
    if (!found) return;
    set({ currentUser: found });
    get().pushToast({
      type: 'info',
      title: `已切换为${found.name}`,
      description: found.role === 'admin' ? '管理员模式' : found.department,
    });
  },

  setSelectedDate: (date) => set({ selectedDate: date }),

  toggleFaultInjection: (enabled) => {
    setFaultInjection(enabled);
    set({ faultInjection: enabled });
    get().pushToast({
      type: enabled ? 'warning' : 'success',
      title: enabled ? '已开启网络异常模拟' : '已恢复正常连接',
      description: enabled ? '接下来的请求将返回 500 错误' : '所有操作已恢复正常',
    });
  },

  advanceDemoTime: async (minutes) => {
    const { demoDate, demoTime } = get();
    const current = parseTimeToMinutes(demoTime) ?? 0;
    let total = current + minutes;
    let nextDate = demoDate;
    while (total >= 24 * 60) {
      total -= 24 * 60;
      nextDate = shiftDate(nextDate, 1);
    }
    while (total < 0) {
      total += 24 * 60;
      nextDate = shiftDate(nextDate, -1);
    }
    const nextTime = formatMinutesToTime(total);
    // 立即更新基准时钟，防止连续快速点击 +10 分钟时读取到旧值（竞态丢失累加）
    set({ demoDate: nextDate, demoTime: nextTime });
    await get().setDemoClock(nextDate, nextTime);
  },

  setDemoClock: async (date, time) => {
    try {
      const result = await spaceApi.updateDemoClock(date, time);
      const db = mockGetBootstrap();
      set({
        demoDate: date,
        demoTime: time,
        reservations: db.reservations,
        logs: db.logs,
      });
      if (result.releasedCount > 0) {
        get().pushToast({
          type: 'warning',
          title: `时间已至 ${time}，已自动释放 ${result.releasedCount} 条逾期预约`,
          description: '对应时段已重新开放预约',
        });
      } else {
        get().pushToast({
          type: 'info',
          title: `系统时间已调整至 ${time}`,
          description: date,
        });
      }
    } catch (err) {
      get().pushToast({
        type: 'error',
        title: '调整时间失败',
        description: normalizeErrorMessage(err),
      });
    }
  },

  resetDemoData: async () => {
    set({ isLoading: true, error: null });
    try {
      setFaultInjection(false);
      const db = await spaceApi.resetDemo();
      set({
        rooms: db.rooms,
        reservations: db.reservations,
        logs: db.logs,
        demoDate: db.demoDate,
        demoTime: db.demoTime,
        selectedDate: db.demoDate,
        faultInjection: false,
        isLoading: false,
      });
      get().pushToast({
        type: 'success',
        title: '数据已重置',
      });
    } catch (err) {
      const msg = normalizeErrorMessage(err);
      set({ isLoading: false, error: msg });
      get().pushToast({ type: 'error', title: '重置失败', description: msg });
    }
  },

  createBooking: async (draft) => {
    set({ isMutating: true });
    try {
      const created = await spaceApi.createReservation(draft, get().currentUser);
      const db = mockGetBootstrap();
      set({ reservations: db.reservations, logs: db.logs, isMutating: false });
      get().pushToast({
        type: 'success',
        title: '预约成功',
        description: `${created.date} ${created.startTime}–${created.endTime}，请按时到场签到`,
      });
      return created;
    } catch (err) {
      set({ isMutating: false });
      const msg = normalizeErrorMessage(err);
      get().pushToast({ type: 'error', title: '提交预约失败', description: msg });
      throw err;
    }
  },

  rescheduleBooking: async (id, draft) => {
    set({ isMutating: true });
    try {
      const updated = await spaceApi.rescheduleReservation(id, draft, get().currentUser);
      const db = mockGetBootstrap();
      set({ reservations: db.reservations, logs: db.logs, isMutating: false });
      get().pushToast({
        type: 'success',
        title: '改期已保存',
        description: `已更新为 ${updated.date} ${updated.startTime}–${updated.endTime}`,
      });
      return updated;
    } catch (err) {
      set({ isMutating: false });
      const msg = normalizeErrorMessage(err);
      get().pushToast({ type: 'error', title: '改期失败', description: msg });
      throw err;
    }
  },

  approveBooking: async (id) => {
    set({ isMutating: true });
    try {
      await spaceApi.approveReservation(id, get().currentUser);
      const db = mockGetBootstrap();
      set({ reservations: db.reservations, logs: db.logs, isMutating: false });
      get().pushToast({
        type: 'success',
        title: '已通过审批',
      });
    } catch (err) {
      set({ isMutating: false });
      get().pushToast({
        type: 'error',
        title: '审批失败',
        description: normalizeErrorMessage(err),
      });
      throw err;
    }
  },

  rejectBooking: async (id, reason) => {
    set({ isMutating: true });
    try {
      await spaceApi.rejectReservation(id, reason, get().currentUser);
      const db = mockGetBootstrap();
      set({ reservations: db.reservations, logs: db.logs, isMutating: false });
      get().pushToast({ type: 'warning', title: '已驳回申请', description: '该时段已重新开放' });
    } catch (err) {
      set({ isMutating: false });
      get().pushToast({
        type: 'error',
        title: '驳回失败',
        description: normalizeErrorMessage(err),
      });
      throw err;
    }
  },

  cancelBooking: async (id) => {
    set({ isMutating: true });
    try {
      await spaceApi.cancelReservation(id, get().currentUser);
      const db = mockGetBootstrap();
      set({ reservations: db.reservations, logs: db.logs, isMutating: false });
      get().pushToast({ type: 'info', title: '已取消预约', description: '该时段已重新开放' });
    } catch (err) {
      set({ isMutating: false });
      get().pushToast({
        type: 'error',
        title: '取消失败',
        description: normalizeErrorMessage(err),
      });
      throw err;
    }
  },

  checkInBooking: async (id, code) => {
    set({ isMutating: true });
    try {
      await spaceApi.checkInReservation(id, code, get().currentUser);
      const db = mockGetBootstrap();
      set({ reservations: db.reservations, logs: db.logs, isMutating: false });
      get().pushToast({
        type: 'success',
        title: '签到成功',
      });
    } catch (err) {
      set({ isMutating: false });
      get().pushToast({
        type: 'error',
        title: '签到失败',
        description: normalizeErrorMessage(err),
      });
      throw err;
    }
  },

  completeBooking: async (id) => {
    set({ isMutating: true });
    try {
      await spaceApi.completeReservation(id, get().currentUser);
      const db = mockGetBootstrap();
      set({ reservations: db.reservations, logs: db.logs, isMutating: false });
      get().pushToast({ type: 'success', title: '已结束预约' });
    } catch (err) {
      set({ isMutating: false });
      get().pushToast({
        type: 'error',
        title: '操作失败',
        description: normalizeErrorMessage(err),
      });
      throw err;
    }
  },

  runAutoReleaseScan: async () => {
    set({ isMutating: true });
    try {
      const result = await spaceApi.runAutoRelease();
      const db = mockGetBootstrap();
      set({ reservations: db.reservations, logs: db.logs, isMutating: false });
      get().pushToast({
        type: result.count > 0 ? 'warning' : 'info',
        title: result.count > 0 ? `已释放 ${result.count} 条逾期预约` : '暂无逾期未签到预约',
      });
      return result.count;
    } catch (err) {
      set({ isMutating: false });
      get().pushToast({
        type: 'error',
        title: '巡检失败',
        description: normalizeErrorMessage(err),
      });
      throw err;
    }
  },

  updateRoomStatus: async (roomId, status) => {
    set({ isMutating: true });
    try {
      const updated = await spaceApi.updateRoomStatus(roomId, status, get().currentUser);
      const db = mockGetBootstrap();
      set({ rooms: db.rooms, logs: db.logs, isMutating: false });
      get().pushToast({
        type: 'success',
        title:
          status === 'available' ? `${updated.code} 已恢复开放` : `${updated.code} 已设为维护中`,
      });
    } catch (err) {
      set({ isMutating: false });
      get().pushToast({
        type: 'error',
        title: '更新场地状态失败',
        description: normalizeErrorMessage(err),
      });
      throw err;
    }
  },
}));
