import type { ReservationLog } from '@/types/domain';

function escapeCsvCell(value: string): string {
  const safe = value.replaceAll('"', '""');
  return `"${safe}"`;
}

export function exportLogsToCsv(logs: ReservationLog[], filename = 'spacesync-logs.csv'): void {
  const header = ['时间', '动作', '操作人', '角色', '场地', '摘要', '预约ID'];
  const rows = logs.map((log) =>
    [
      log.timestamp,
      log.action,
      log.actorName,
      log.actorRole,
      log.roomName,
      log.summary,
      log.reservationId,
    ]
      .map(escapeCsvCell)
      .join(','),
  );
  const csvContent = `\uFEFF${[header.map(escapeCsvCell).join(','), ...rows].join('\n')}`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
