import { DEFAULT_DEMO_DATE, DEFAULT_DEMO_TIME } from '@/config/rules';
import type { Reservation, ReservationLog, Room } from '@/types/domain';

export interface MockDatabaseState {
  version: number;
  rooms: Room[];
  reservations: Reservation[];
  logs: ReservationLog[];
  demoDate: string;
  demoTime: string;
}

const DB_VERSION = 1;
const STORAGE_KEY = 'spacesync.db.v1';

export function createSeedRooms(): Room[] {
  return [
    {
      id: 'room-a301',
      code: 'A301',
      name: '致知楼 A301 研讨室',
      building: '致知楼',
      floor: '3F',
      capacity: 12,
      category: 'seminar',
      equipment: ['投影仪', '智能白板', '视频会议'],
      openTime: '08:00',
      closeTime: '22:00',
      requiresApproval: true,
      description: '采光良好，配可移动组合桌椅，适合课题组周会、答辩预演与小组头脑风暴。',
      accentColor: '#4F46E5',
      status: 'available',
    },
    {
      id: 'room-b204',
      code: 'B204',
      name: '创新中心 B204 路演厅',
      building: '创新中心',
      floor: '2F',
      capacity: 60,
      category: 'lecture',
      equipment: ['投影仪', '音响麦克风', '视频会议', '录制设备'],
      openTime: '08:30',
      closeTime: '21:30',
      requiresApproval: true,
      description: '双屏阶梯路演空间，支持线上同步直播录制，适合创新创业答辩与学术沙龙。',
      accentColor: '#0EA5E9',
      status: 'available',
    },
    {
      id: 'room-c108',
      code: 'C108',
      name: '图书馆 C108 静音协作间',
      building: '图书馆',
      floor: '1F',
      capacity: 6,
      category: 'collaboration',
      equipment: ['智能白板', '静音隔音'],
      openTime: '08:00',
      closeTime: '22:00',
      requiresApproval: false,
      description: '专业隔音玻璃间，配备电子墨水白板与高速有线网络，提交即自动通过。',
      accentColor: '#059669',
      status: 'available',
    },
    {
      id: 'room-d402',
      code: 'D402',
      name: '工学院 D402 会议室',
      building: '工学院',
      floor: '4F',
      capacity: 24,
      category: 'seminar',
      equipment: ['投影仪', '视频会议', '音响麦克风'],
      openTime: '08:00',
      closeTime: '21:00',
      requiresApproval: true,
      description: '正式圆桌会议布局，适合学院评审会、跨专业项目对接与企业宣讲筹备。',
      accentColor: '#7C3AED',
      status: 'available',
    },
    {
      id: 'room-e105',
      code: 'E105',
      name: '活动中心 E105 排练厅',
      building: '活动中心',
      floor: '1F',
      capacity: 30,
      category: 'rehearsal',
      equipment: ['音响麦克风', '静音隔音', '录制设备'],
      openTime: '09:00',
      closeTime: '22:00',
      requiresApproval: true,
      description: '木地板与整面镜墙设计，配备专业扩声系统，适合社团排练与主持彩排。',
      accentColor: '#D97706',
      status: 'available',
    },
    {
      id: 'room-a305',
      code: 'A305',
      name: '致知楼 A305 讨论室',
      building: '致知楼',
      floor: '3F',
      capacity: 8,
      category: 'collaboration',
      equipment: ['智能白板', '投影仪'],
      openTime: '08:00',
      closeTime: '22:00',
      requiresApproval: false,
      description: '靠近东侧露台的小型讨论间，配备智能白板与投影设备，适合小组讨论与头脑风暴。',
      accentColor: '#64748B',
      status: 'maintenance',
    },
  ];
}

export function createSeedReservations(demoDate: string = DEFAULT_DEMO_DATE): Reservation[] {
  const prevDate = '2026-12-25';
  const nextDate = '2026-12-27';
  return [
    {
      id: 'res-1001',
      roomId: 'room-a301',
      userId: 'u-lin',
      userName: '林知夏',
      userDepartment: '计算机与软件学院',
      title: 'Web 编程期末答辩预演',
      purpose: '进行系统演示彩排与核心边界用例复盘',
      attendees: 6,
      date: demoDate,
      startTime: '09:30',
      endTime: '11:00',
      status: 'approved',
      checkInCode: '4821',
      reviewerName: '张明远',
      createdAt: `${prevDate}T14:20:00`,
      updatedAt: `${prevDate}T15:05:00`,
    },
    {
      id: 'res-1002',
      roomId: 'room-a301',
      userId: 'u-chen',
      userName: '陈宇航',
      userDepartment: '建筑与城市规划学院',
      title: '城市更新课题组周会',
      purpose: '汇报 GIS 建模进度与图纸定稿',
      attendees: 10,
      date: demoDate,
      startTime: '14:00',
      endTime: '16:00',
      status: 'approved',
      checkInCode: '6392',
      reviewerName: '张明远',
      createdAt: `${prevDate}T16:10:00`,
      updatedAt: `${prevDate}T16:40:00`,
    },
    {
      id: 'res-1003',
      roomId: 'room-a301',
      userId: 'u-lin',
      userName: '林知夏',
      userDepartment: '计算机与软件学院',
      title: '开源社区代码审查会',
      purpose: '集中处理 PR 并对齐 CI 流水线规范',
      attendees: 8,
      date: demoDate,
      startTime: '16:30',
      endTime: '18:00',
      status: 'pending',
      checkInCode: '2754',
      createdAt: `${demoDate}T08:15:00`,
      updatedAt: `${demoDate}T08:15:00`,
    },
    {
      id: 'res-1004',
      roomId: 'room-b204',
      userId: 'u-chen',
      userName: '陈宇航',
      userDepartment: '建筑与城市规划学院',
      title: '低碳校园创新赛初审路演',
      purpose: '12 支决赛队伍依次进行 8 分钟路演展示',
      attendees: 45,
      date: demoDate,
      startTime: '10:00',
      endTime: '12:00',
      status: 'checked_in',
      checkInCode: '9104',
      checkedInAt: `${demoDate}T09:52:00`,
      reviewerName: '张明远',
      createdAt: `${prevDate}T10:00:00`,
      updatedAt: `${demoDate}T09:52:00`,
    },
    {
      id: 'res-1005',
      roomId: 'room-b204',
      userId: 'u-lin',
      userName: '林知夏',
      userDepartment: '计算机与软件学院',
      title: '前端工程化经验分享会',
      purpose: '介绍 TypeScript 类型安全与 Playwright 实践',
      attendees: 36,
      date: demoDate,
      startTime: '15:00',
      endTime: '17:00',
      status: 'pending',
      checkInCode: '5519',
      createdAt: `${demoDate}T09:05:00`,
      updatedAt: `${demoDate}T09:05:00`,
    },
    {
      id: 'res-1006',
      roomId: 'room-c108',
      userId: 'u-lin',
      userName: '林知夏',
      userDepartment: '计算机与软件学院',
      title: '数学建模小组早间讨论',
      purpose: '核对算法收敛曲线与灵敏度分析',
      attendees: 4,
      date: demoDate,
      startTime: '08:00',
      endTime: '09:30',
      status: 'approved',
      checkInCode: '7340',
      reviewerName: '系统自动',
      createdAt: `${prevDate}T18:30:00`,
      updatedAt: `${prevDate}T18:30:00`,
    },
    {
      id: 'res-1007',
      roomId: 'room-c108',
      userId: 'u-chen',
      userName: '陈宇航',
      userDepartment: '建筑与城市规划学院',
      title: '竞赛海报文案校对',
      purpose: '集中完成英文摘要与排版微调',
      attendees: 5,
      date: demoDate,
      startTime: '13:00',
      endTime: '14:30',
      status: 'approved',
      checkInCode: '3208',
      reviewerName: '系统自动',
      createdAt: `${prevDate}T20:10:00`,
      updatedAt: `${prevDate}T20:10:00`,
    },
    {
      id: 'res-1008',
      roomId: 'room-d402',
      userId: 'u-chen',
      userName: '陈宇航',
      userDepartment: '建筑与城市规划学院',
      title: '跨学院毕设联合选题会',
      purpose: '确定双导师制度与中期检查节点',
      attendees: 18,
      date: demoDate,
      startTime: '09:00',
      endTime: '10:30',
      status: 'completed',
      checkInCode: '1182',
      checkedInAt: `${demoDate}T08:50:00`,
      reviewerName: '张明远',
      createdAt: `${prevDate}T11:30:00`,
      updatedAt: `${demoDate}T10:30:00`,
    },
    {
      id: 'res-1009',
      roomId: 'room-d402',
      userId: 'u-lin',
      userName: '林知夏',
      userDepartment: '计算机与软件学院',
      title: '临时小组宣讲会',
      purpose: '项目推广与招募测试志愿者',
      attendees: 20,
      date: demoDate,
      startTime: '14:00',
      endTime: '15:30',
      status: 'rejected',
      rejectReason: '该时段 D402 需预留用于学院学位委员会临时评审，请改约 B204 或 A301。',
      checkInCode: '8025',
      reviewerName: '张明远',
      createdAt: `${prevDate}T17:45:00`,
      updatedAt: `${prevDate}T19:00:00`,
    },
    {
      id: 'res-1010',
      roomId: 'room-e105',
      userId: 'u-chen',
      userName: '陈宇航',
      userDepartment: '建筑与城市规划学院',
      title: '迎新晚会主持人彩排',
      purpose: '串词衔接与舞台动线走位',
      attendees: 16,
      date: demoDate,
      startTime: '18:30',
      endTime: '20:30',
      status: 'pending',
      checkInCode: '6417',
      createdAt: `${demoDate}T08:40:00`,
      updatedAt: `${demoDate}T08:40:00`,
    },
    {
      id: 'res-1011',
      roomId: 'room-e105',
      userId: 'u-lin',
      userName: '林知夏',
      userDepartment: '计算机与软件学院',
      title: '辩论队赛前模辩',
      purpose: '进行立论与自由辩论计时演练',
      attendees: 12,
      date: prevDate,
      startTime: '19:00',
      endTime: '21:00',
      status: 'expired_released',
      checkInCode: '5093',
      reviewerName: '张明远',
      createdAt: '2026-12-24T13:00:00',
      updatedAt: `${prevDate}T19:16:00`,
    },
    {
      id: 'res-1012',
      roomId: 'room-a301',
      userId: 'u-chen',
      userName: '陈宇航',
      userDepartment: '建筑与城市规划学院',
      title: '数据结构考前答疑',
      purpose: '回顾图论与动态规划典型例题',
      attendees: 10,
      date: nextDate,
      startTime: '10:00',
      endTime: '11:30',
      status: 'cancelled',
      checkInCode: '2196',
      createdAt: `${demoDate}T07:50:00`,
      updatedAt: `${demoDate}T08:30:00`,
    },
  ];
}

export function createSeedLogs(demoDate: string = DEFAULT_DEMO_DATE): ReservationLog[] {
  const prevDate = '2026-12-25';
  return [
    {
      id: 'log-1',
      reservationId: 'res-1004',
      roomId: 'room-b204',
      roomName: '创新中心 B204 路演厅',
      action: 'check_in',
      actorName: '陈宇航',
      actorRole: 'user',
      summary: '核销签到成功（签到码 9104），状态变更为「使用中」',
      timestamp: `${demoDate}T09:52:00`,
    },
    {
      id: 'log-2',
      reservationId: 'res-1005',
      roomId: 'room-b204',
      roomName: '创新中心 B204 路演厅',
      action: 'create',
      actorName: '林知夏',
      actorRole: 'user',
      summary: `提交预约「前端工程化经验分享会」（${demoDate} 15:00–17:00），等待审批`,
      timestamp: `${demoDate}T09:05:00`,
    },
    {
      id: 'log-3',
      reservationId: 'res-1012',
      roomId: 'room-a301',
      roomName: '致知楼 A301 研讨室',
      action: 'cancel',
      actorName: '陈宇航',
      actorRole: 'user',
      summary: '申请人主动取消「数据结构考前答疑」，时段已释放',
      timestamp: `${demoDate}T08:30:00`,
    },
    {
      id: 'log-4',
      reservationId: 'res-1003',
      roomId: 'room-a301',
      roomName: '致知楼 A301 研讨室',
      action: 'create',
      actorName: '林知夏',
      actorRole: 'user',
      summary: `提交预约「开源社区代码审查会」（${demoDate} 16:30–18:00），等待审批`,
      timestamp: `${demoDate}T08:15:00`,
    },
    {
      id: 'log-5',
      reservationId: 'res-1011',
      roomId: 'room-e105',
      roomName: '活动中心 E105 排练厅',
      action: 'auto_release',
      actorName: '系统巡检',
      actorRole: 'system',
      summary: '超过开始后 15 分钟未签到，自动释放「辩论队赛前模辩」槽位',
      timestamp: `${prevDate}T19:16:00`,
    },
    {
      id: 'log-6',
      reservationId: 'res-1009',
      roomId: 'room-d402',
      roomName: '工学院 D402 会议室',
      action: 'reject',
      actorName: '张明远',
      actorRole: 'admin',
      summary: '驳回「临时小组宣讲会」：预留用于学院学位委员会临时评审',
      timestamp: `${prevDate}T19:00:00`,
    },
    {
      id: 'log-7',
      reservationId: 'res-1001',
      roomId: 'room-a301',
      roomName: '致知楼 A301 研讨室',
      action: 'approve',
      actorName: '张明远',
      actorRole: 'admin',
      summary: '通过「Web 编程期末答辩预演」，时间槽已锁定',
      timestamp: `${prevDate}T15:05:00`,
    },
  ];
}

export function createInitialDb(): MockDatabaseState {
  return {
    version: DB_VERSION,
    rooms: createSeedRooms(),
    reservations: createSeedReservations(DEFAULT_DEMO_DATE),
    logs: createSeedLogs(DEFAULT_DEMO_DATE),
    demoDate: DEFAULT_DEMO_DATE,
    demoTime: DEFAULT_DEMO_TIME,
  };
}

let memoryFallback: MockDatabaseState | null = null;

function hasLocalStorage(): boolean {
  try {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
  } catch {
    return false;
  }
}

export function loadDb(): MockDatabaseState {
  if (!hasLocalStorage()) {
    if (!memoryFallback) memoryFallback = createInitialDb();
    return structuredClone(memoryFallback);
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = createInitialDb();
      saveDb(initial);
      return initial;
    }
    const parsed = JSON.parse(raw) as Partial<MockDatabaseState>;
    if (
      parsed.version !== DB_VERSION ||
      !Array.isArray(parsed.rooms) ||
      !Array.isArray(parsed.reservations) ||
      !Array.isArray(parsed.logs)
    ) {
      const initial = createInitialDb();
      saveDb(initial);
      return initial;
    }
    return {
      version: DB_VERSION,
      rooms: parsed.rooms,
      reservations: parsed.reservations,
      logs: parsed.logs,
      demoDate: typeof parsed.demoDate === 'string' ? parsed.demoDate : DEFAULT_DEMO_DATE,
      demoTime: typeof parsed.demoTime === 'string' ? parsed.demoTime : DEFAULT_DEMO_TIME,
    };
  } catch {
    const initial = createInitialDb();
    saveDb(initial);
    return initial;
  }
}

export function saveDb(db: MockDatabaseState): void {
  if (!hasLocalStorage()) {
    memoryFallback = structuredClone(db);
    return;
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // 忽略隐私模式下 localStorage 写入配额错误，保持内存降级可用
    memoryFallback = structuredClone(db);
  }
}

export function resetDb(): MockDatabaseState {
  const initial = createInitialDb();
  saveDb(initial);
  return initial;
}
