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

const DB_VERSION = 2;
const STORAGE_KEY = 'spacesync.db.v2';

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
      requiresApproval: false,
      doorCode: '4821',
      description: '采光良好，配可移动组合桌椅，适合课题组周会、答辩预演与小组头脑风暴。',
      accentColor: '#930a41',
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
      requiresApproval: false,
      doorCode: '9104',
      description: '双屏阶梯路演空间，支持线上同步直播录制，适合创新创业答辩与学术沙龙。',
      accentColor: '#0a50a7',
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
      doorCode: '7340',
      description: '专业隔音玻璃间，配备电子墨水白板与高速有线网络，预约后即刻生效。',
      accentColor: '#ce9c44',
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
      requiresApproval: false,
      doorCode: '1182',
      description: '正式圆桌会议布局，适合学院评审会、跨专业项目对接与企业宣讲筹备。',
      accentColor: '#644d56',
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
      requiresApproval: false,
      doorCode: '5093',
      description: '木地板与整面镜墙设计，配备专业扩声系统，适合社团排练与主持彩排。',
      accentColor: '#ce9c44',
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
      doorCode: '2196',
      description: '靠近东侧露台的小型讨论间，配备智能白板与投影设备，适合小组讨论与头脑风暴。',
      accentColor: '#777777',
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
      title: 'Web 编程课程汇报彩排',
      purpose: '小组演示流程与边界场景复盘',
      attendees: 6,
      date: demoDate,
      // 默认 10:00 时恰好处于签到窗口（09:30–10:15），快进 +20m/+30m 后自动释放
      startTime: '10:00',
      endTime: '11:30',
      status: 'approved',
      checkInCode: '4821',
      createdAt: `${prevDate}T14:20:00`,
      updatedAt: `${prevDate}T14:20:00`,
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
      checkInCode: '4821',
      createdAt: `${prevDate}T16:10:00`,
      updatedAt: `${prevDate}T16:10:00`,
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
      status: 'approved',
      checkInCode: '4821',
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
      status: 'approved',
      checkInCode: '9104',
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
      status: 'completed',
      checkInCode: '7340',
      checkedInAt: `${demoDate}T07:55:00`,
      createdAt: `${prevDate}T18:30:00`,
      updatedAt: `${demoDate}T09:30:00`,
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
      checkInCode: '7340',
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
      startTime: '08:30',
      endTime: '10:00',
      status: 'completed',
      checkInCode: '1182',
      checkedInAt: `${demoDate}T08:22:00`,
      createdAt: `${prevDate}T11:30:00`,
      updatedAt: `${demoDate}T10:00:00`,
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
      status: 'approved',
      checkInCode: '5093',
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
      checkInCode: '4821',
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
      summary: '核销签到成功，状态更新为「使用中」',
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
      summary: `预约「前端工程化经验分享会」（${demoDate} 15:00–17:00）`,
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
      summary: '取消预约「数据结构考前答疑」，时段已重新开放',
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
      summary: `预约「开源社区代码审查会」（${demoDate} 16:30–18:00）`,
      timestamp: `${demoDate}T08:15:00`,
    },
    {
      id: 'log-5',
      reservationId: 'res-1011',
      roomId: 'room-e105',
      roomName: '活动中心 E105 排练厅',
      action: 'auto_release',
      actorName: '系统自动',
      actorRole: 'system',
      summary: '超过签到截止时间未核销，已自动释放「辩论队赛前模辩」',
      timestamp: `${prevDate}T19:16:00`,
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
    memoryFallback = structuredClone(db);
  }
}

export function resetDb(): MockDatabaseState {
  const initial = createInitialDb();
  saveDb(initial);
  return initial;
}
