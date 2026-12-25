import type { ReservationStatus, RoomCategory, User } from '@/types/domain';

export const BUSINESS_RULES = {
  /** 时间槽粒度（分钟） */
  SLOT_MINUTES: 30,
  /** 最短单次预约时长（分钟） */
  MIN_DURATION_MINUTES: 30,
  /** 最长单次预约时长（分钟） */
  MAX_DURATION_MINUTES: 240,
  /** 提前多久允许签到（分钟） */
  CHECK_IN_EARLY_MINUTES: 30,
  /** 开始后多久未签到触发自动释放（分钟） */
  CHECK_IN_GRACE_MINUTES: 15,
  /** 冲突时最多推荐的空闲时段数量 */
  MAX_SUGGESTIONS: 3,
} as const;

/** 参与时间冲突检测的占位状态 */
export const BLOCKING_STATUSES: readonly ReservationStatus[] = [
  'pending',
  'approved',
  'checked_in',
];

/** 不可再变更的终态 */
export const TERMINAL_STATUSES: readonly ReservationStatus[] = [
  'rejected',
  'cancelled',
  'expired_released',
  'completed',
];

export const STATUS_META: Record<
  ReservationStatus,
  {
    label: string;
    shortLabel: string;
    badgeClass: string;
    blockClass: string;
    dotClass: string;
    description: string;
  }
> = {
  pending: {
    label: '待审批',
    shortLabel: '待审',
    badgeClass: 'bg-amber-50 text-amber-700 ring-amber-200',
    blockClass: 'bg-amber-100/90 border-amber-300 text-amber-900',
    dotClass: 'bg-amber-500',
    description: '已占槽位，等待场地管理员审批',
  },
  approved: {
    label: '已通过',
    shortLabel: '已批',
    badgeClass: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    blockClass: 'bg-emerald-100/90 border-emerald-300 text-emerald-900',
    dotClass: 'bg-emerald-500',
    description: '时段已锁定，请在窗口期内完成签到',
  },
  checked_in: {
    label: '使用中',
    shortLabel: '签到',
    badgeClass: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
    blockClass: 'bg-indigo-100/90 border-indigo-300 text-indigo-900',
    dotClass: 'bg-indigo-600',
    description: '已签到核销，场地正在使用',
  },
  completed: {
    label: '已完成',
    shortLabel: '完成',
    badgeClass: 'bg-slate-100 text-slate-700 ring-slate-200',
    blockClass: 'bg-slate-100 border-slate-300 text-slate-600',
    dotClass: 'bg-slate-500',
    description: '预约已正常结束归档',
  },
  rejected: {
    label: '已驳回',
    shortLabel: '驳回',
    badgeClass: 'bg-rose-50 text-rose-700 ring-rose-200',
    blockClass: 'bg-rose-50 border-rose-200 text-rose-700',
    dotClass: 'bg-rose-500',
    description: '管理员未通过，槽位已释放',
  },
  cancelled: {
    label: '已取消',
    shortLabel: '取消',
    badgeClass: 'bg-slate-100 text-slate-600 ring-slate-200',
    blockClass: 'bg-slate-50 border-slate-200 text-slate-500',
    dotClass: 'bg-slate-400',
    description: '申请人主动取消，槽位已释放',
  },
  expired_released: {
    label: '超时释放',
    shortLabel: '释放',
    badgeClass: 'bg-orange-50 text-orange-700 ring-orange-200',
    blockClass: 'bg-orange-50 border-orange-200 text-orange-800',
    dotClass: 'bg-orange-500',
    description: '超过签到宽限期未核销，系统自动释放',
  },
};

export const CATEGORY_LABELS: Record<RoomCategory, string> = {
  seminar: '研讨室',
  lecture: '报告/路演厅',
  collaboration: '静音协作间',
  rehearsal: '排练/活动厅',
};

export const MOCK_USERS: User[] = [
  {
    id: 'u-lin',
    name: '林知夏',
    department: '计算机与软件学院',
    role: 'user',
    avatarColor: 'bg-indigo-600',
  },
  {
    id: 'u-chen',
    name: '陈宇航',
    department: '建筑与城市规划学院',
    role: 'user',
    avatarColor: 'bg-sky-600',
  },
  {
    id: 'u-admin',
    name: '张明远',
    department: '校园空间管理中心',
    role: 'admin',
    avatarColor: 'bg-slate-800',
  },
];

export const DEFAULT_DEMO_DATE = '2026-12-26';
export const DEFAULT_DEMO_TIME = '10:00';
