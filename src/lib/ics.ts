import type { Reservation, Room } from '@/types/domain';

function escapeIcsText(value: string): string {
  return value
    .replaceAll('\\', '\\\\')
    .replaceAll('\n', '\\n')
    .replaceAll(',', '\\,')
    .replaceAll(';', '\\;');
}

function toIcsDateTime(date: string, time: string): string {
  const cleanDate = date.replaceAll('-', '');
  const cleanTime = time.replaceAll(':', '');
  return `${cleanDate}T${cleanTime}00`;
}

/**
 * 生成 RFC 5545 标准的 .ics 日历内容。
 * 出于防作弊约定，导出内容不包含 4 位专属签到码。
 */
export function buildReservationIcs(reservation: Reservation, room?: Room): string {
  const location = room ? `${room.building} ${room.floor} ${room.name}` : reservation.roomId;
  const descriptionParts = [
    `预约主题：${reservation.title}`,
    `人数：${reservation.attendees} 人`,
    reservation.purpose ? `备注：${reservation.purpose}` : '',
    '提醒：请在预约开始前 30 分钟至开始后 15 分钟内完成现场签到，逾期时段将自动释放。',
  ].filter(Boolean);

  const nowStamp = new Date()
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '');

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//SpaceSync//Campus Room Booking//ZH',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${reservation.id}@spacesync.local`,
    `DTSTAMP:${nowStamp}`,
    `DTSTART:${toIcsDateTime(reservation.date, reservation.startTime)}`,
    `DTEND:${toIcsDateTime(reservation.date, reservation.endTime)}`,
    `SUMMARY:${escapeIcsText(room ? `[${room.code}] ${reservation.title}` : reservation.title)}`,
    `LOCATION:${escapeIcsText(location)}`,
    `DESCRIPTION:${escapeIcsText(descriptionParts.join('\n'))}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  return `${lines.join('\r\n')}\r\n`;
}

export function downloadReservationIcs(reservation: Reservation, room?: Room): void {
  const content = buildReservationIcs(reservation, room);
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `spacesync-${room?.code ?? reservation.roomId}-${reservation.date}.ics`;
  link.click();
  URL.revokeObjectURL(url);
}
