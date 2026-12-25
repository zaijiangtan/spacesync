const HHMM_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/** 将 HH:mm 转为当天分钟数；非法格式返回 null */
export function parseTimeToMinutes(value: string): number | null {
  const match = HHMM_REGEX.exec(value);
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

/** 将分钟数转为 HH:mm 字符串（0..1440） */
export function formatMinutesToTime(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(24 * 60, Math.round(totalMinutes)));
  const hours = Math.floor(clamped / 60);
  const minutes = clamped % 60;
  if (hours === 24 && minutes === 0) return '24:00';
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

export function isValidDateString(value: string): boolean {
  if (!DATE_REGEX.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

/**
 * 判断两个半开区间 [startA, endA) 与 [startB, endB) 是否重叠。
 * 紧邻边界（例如 10:00-11:00 与 11:00-12:00）视为不重叠。
 */
export function isTimeRangeOverlapping(
  startA: number,
  endA: number,
  startB: number,
  endB: number,
): boolean {
  return startA < endB && startB < endA;
}

/** 生成从 openTime 到 closeTime、步长为 stepMinutes 的时间刻度列表 */
export function generateTimeOptions(
  openTime: string,
  closeTime: string,
  stepMinutes = 30,
  includeEnd = true,
): string[] {
  const start = parseTimeToMinutes(openTime);
  const end = parseTimeToMinutes(closeTime);
  if (start === null || end === null || start >= end || stepMinutes <= 0) return [];
  const list: string[] = [];
  for (let m = start; includeEnd ? m <= end : m < end; m += stepMinutes) {
    list.push(formatMinutesToTime(m));
  }
  return list;
}

/** 将 YYYY-MM-DD 偏移 days 天 */
export function shiftDate(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + days));
  return [
    date.getUTCFullYear(),
    String(date.getUTCMonth() + 1).padStart(2, '0'),
    String(date.getUTCDate()).padStart(2, '0'),
  ].join('-');
}

export function formatReadableDate(dateStr: string): string {
  if (!isValidDateString(dateStr)) return dateStr;
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  const weekNames = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  return `${m}月${d}日 ${weekNames[date.getDay()]}`;
}

export function formatShortTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${m}-${d} ${hh}:${mm}`;
}

/** 比较两个日期+时间字符串：返回 -1 / 0 / 1 */
export function compareDateTime(
  dateA: string,
  timeA: string,
  dateB: string,
  timeB: string,
): number {
  if (dateA !== dateB) return dateA < dateB ? -1 : 1;
  const mA = parseTimeToMinutes(timeA) ?? 0;
  const mB = parseTimeToMinutes(timeB) ?? 0;
  if (mA === mB) return 0;
  return mA < mB ? -1 : 1;
}
