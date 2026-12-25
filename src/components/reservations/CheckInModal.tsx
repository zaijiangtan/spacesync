import { useEffect, useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, KeyRound } from 'lucide-react';
import { getCheckInWindowState } from '@/lib/conflictEngine';
import { useSpaceStore } from '@/store/useSpaceStore';
import { normalizeErrorMessage } from '@/api/client';
import type { Reservation } from '@/types/domain';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';

interface CheckInModalProps {
  reservation: Reservation | null;
  onClose: () => void;
}

export function CheckInModal({ reservation, onClose }: CheckInModalProps) {
  const demoDate = useSpaceStore((s) => s.demoDate);
  const demoTime = useSpaceStore((s) => s.demoTime);
  const isMutating = useSpaceStore((s) => s.isMutating);
  const checkInBooking = useSpaceStore((s) => s.checkInBooking);

  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setCode('');
    setError(null);
  }, [reservation?.id]);

  if (!reservation) return null;

  const windowState = getCheckInWindowState(reservation, demoDate, demoTime);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!code.trim()) {
      setError('请输入 4 位签到码');
      return;
    }
    try {
      await checkInBooking(reservation.id, code);
      onClose();
    } catch (err) {
      setError(normalizeErrorMessage(err));
    }
  };

  return (
    <Modal
      open={!!reservation}
      onClose={onClose}
      size="sm"
      title="现场签到"
      subtitle={`${reservation.title} · ${reservation.date} ${reservation.startTime}–${reservation.endTime}`}
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        <div
          className={
            windowState.allowed
              ? 'flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-emerald-800'
              : 'flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-800'
          }
        >
          {windowState.allowed ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          )}
          <div>
            <p className="font-medium">{windowState.reason}</p>
            <p className="mt-0.5 opacity-80 tabular-nums">
              当前时间 {demoDate} {demoTime}
            </p>
          </div>
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between">
            <label htmlFor="checkin-code" className="text-xs font-medium text-zinc-700">
              4 位签到码
            </label>
            <span className="text-[11px] text-zinc-400 tabular-nums">
              核销码：
              <span className="font-mono font-medium text-zinc-600">{reservation.checkInCode}</span>
            </span>
          </div>
          <div className="relative">
            <KeyRound className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              id="checkin-code"
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="请输入 4 位数字"
              className="h-10 w-full rounded-lg border border-zinc-200 bg-white pr-3 pl-9 font-mono text-sm tracking-widest transition-colors hover:border-zinc-300 focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
            />
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700"
          >
            {error}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-1">
          <Button variant="secondary" onClick={onClose}>
            取消
          </Button>
          <Button type="submit" loading={isMutating}>
            确认签到
          </Button>
        </div>
      </form>
    </Modal>
  );
}
