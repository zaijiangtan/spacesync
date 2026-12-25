import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ReservationStatus, RoomUtilization } from '@/types/domain';
import { Card } from '@/components/ui/Card';

const STATUS_COLORS: Record<ReservationStatus, string> = {
  approved: '#059669',
  pending: '#D97706',
  checked_in: '#2563EB',
  completed: '#71717A',
  expired_released: '#EA580C',
  cancelled: '#A1A1AA',
  rejected: '#E11D48',
};

export function UtilizationChart({
  utilizations,
  breakdown,
  date,
}: {
  utilizations: RoomUtilization[];
  breakdown: Array<{ status: ReservationStatus; name: string; value: number }>;
  date: string;
}) {
  return (
    <div className="grid gap-4 lg:grid-cols-5">
      <Card className="p-5 lg:col-span-3">
        <div className="mb-4">
          <h3 className="text-sm font-semibold text-zinc-900">当日使用率</h3>
          <p className="text-xs text-zinc-500 tabular-nums">{date} · 按已确认及已完成时长计算</p>
        </div>
        <div className="h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={utilizations} margin={{ top: 8, right: 12, left: -12, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E4E4E7" vertical={false} />
              <XAxis
                dataKey="roomCode"
                tick={{ fill: '#52525B', fontSize: 12 }}
                axisLine={{ stroke: '#D4D4D8' }}
                tickLine={false}
              />
              <YAxis
                unit="%"
                domain={[0, 100]}
                tick={{ fill: '#71717A', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: '#F4F4F5' }}
                formatter={(value: number) => [`${value}%`, '使用率']}
                contentStyle={{
                  borderRadius: '8px',
                  border: '1px solid #E4E4E7',
                  fontSize: '12px',
                  boxShadow: '0 4px 12px rgba(24,24,27,0.06)',
                }}
              />
              <Bar
                dataKey="utilizationRate"
                radius={[4, 4, 0, 0]}
                maxBarSize={38}
                animationDuration={300}
              >
                {utilizations.map((entry) => (
                  <Cell
                    key={entry.roomId}
                    fill={entry.utilizationRate >= 30 ? '#18181B' : '#71717A'}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card className="p-5 lg:col-span-2">
        <div className="mb-3">
          <h3 className="text-sm font-semibold text-zinc-900">预约状态分布</h3>
          <p className="text-xs text-zinc-500">全部记录按当前状态汇总</p>
        </div>
        <div className="h-48 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={breakdown}
                dataKey="value"
                nameKey="name"
                innerRadius={46}
                outerRadius={72}
                paddingAngle={2}
                animationDuration={300}
              >
                {breakdown.map((entry) => (
                  <Cell key={entry.status} fill={STATUS_COLORS[entry.status]} />
                ))}
              </Pie>
              <Tooltip
                formatter={(value: number, name: string) => [`${value} 条`, name]}
                contentStyle={{
                  borderRadius: '8px',
                  border: '1px solid #E4E4E7',
                  fontSize: '12px',
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1.5 text-[11px] text-zinc-600">
          {breakdown.map((entry) => (
            <span key={entry.status} className="inline-flex items-center gap-1.5">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: STATUS_COLORS[entry.status] }}
              />
              {entry.name}{' '}
              <strong className="font-medium text-zinc-900 tabular-nums">{entry.value}</strong>
            </span>
          ))}
        </div>
      </Card>
    </div>
  );
}
