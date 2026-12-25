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
  approved: '#10B981',
  pending: '#F59E0B',
  checked_in: '#4F46E5',
  completed: '#64748B',
  expired_released: '#F97316',
  cancelled: '#94A3B8',
  rejected: '#F43F5E',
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
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">各场地当日使用率（%）</h3>
            <p className="text-xs text-slate-500">
              统计日期 {date}（口径：已通过 + 使用中 + 已完成时长 / 开放总时长）
            </p>
          </div>
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={utilizations} margin={{ top: 8, right: 12, left: -12, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis
                dataKey="roomCode"
                tick={{ fill: '#475569', fontSize: 12 }}
                axisLine={{ stroke: '#CBD5E1' }}
                tickLine={false}
              />
              <YAxis
                unit="%"
                domain={[0, 100]}
                tick={{ fill: '#64748B', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: '#F1F5F9' }}
                formatter={(value: number) => [`${value}%`, '使用率']}
                contentStyle={{
                  borderRadius: '12px',
                  border: '1px solid #E2E8F0',
                  fontSize: '12px',
                }}
              />
              <Bar
                dataKey="utilizationRate"
                radius={[6, 6, 0, 0]}
                maxBarSize={44}
                animationDuration={300}
              >
                {utilizations.map((entry) => (
                  <Cell
                    key={entry.roomId}
                    fill={entry.utilizationRate >= 50 ? '#4F46E5' : '#818CF8'}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card className="p-5 lg:col-span-2">
        <div className="mb-3">
          <h3 className="text-sm font-semibold text-slate-900">全量预约状态分布</h3>
          <p className="text-xs text-slate-500">覆盖 7 种生命周期状态</p>
        </div>
        <div className="h-52 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={breakdown}
                dataKey="value"
                nameKey="name"
                innerRadius={48}
                outerRadius={76}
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
                  borderRadius: '12px',
                  border: '1px solid #E2E8F0',
                  fontSize: '12px',
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1.5 text-[11px] text-slate-600">
          {breakdown.map((entry) => (
            <span key={entry.status} className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: STATUS_COLORS[entry.status] }}
              />
              {entry.name}{' '}
              <strong className="font-semibold text-slate-900 tabular-nums">{entry.value}</strong>
            </span>
          ))}
        </div>
      </Card>
    </div>
  );
}
