import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { AlertTriangle, CheckCircle2, Sparkles } from 'lucide-react';
import { BUSINESS_RULES } from '@/config/rules';
import { validateBookingDraft } from '@/lib/conflictEngine';
import { generateTimeOptions } from '@/lib/time';
import { useSpaceStore } from '@/store/useSpaceStore';
import type { Reservation, Room } from '@/types/domain';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { normalizeErrorMessage } from '@/api/client';

interface BookingModalProps {
  open: boolean;
  onClose: () => void;
  /** 若传入则进入改期模式（自动排除自身冲突） */
  editingReservation?: Reservation | null;
  defaultRoomId?: string;
  defaultDate?: string;
  defaultStartTime?: string;
  defaultEndTime?: string;
}

export function BookingModal({
  open,
  onClose,
  editingReservation,
  defaultRoomId,
  defaultDate,
  defaultStartTime = '11:00',
  defaultEndTime = '12:30',
}: BookingModalProps) {
  const rooms = useSpaceStore((s) => s.rooms);
  const reservations = useSpaceStore((s) => s.reservations);
  const selectedDate = useSpaceStore((s) => s.selectedDate);
  const demoDate = useSpaceStore((s) => s.demoDate);
  const demoTime = useSpaceStore((s) => s.demoTime);
  const isMutating = useSpaceStore((s) => s.isMutating);
  const createBooking = useSpaceStore((s) => s.createBooking);
  const rescheduleBooking = useSpaceStore((s) => s.rescheduleBooking);

  const [roomId, setRoomId] = useState(defaultRoomId ?? rooms[0]?.id ?? '');
  const [date, setDate] = useState(defaultDate ?? selectedDate);
  const [startTime, setStartTime] = useState(defaultStartTime);
  const [endTime, setEndTime] = useState(defaultEndTime);
  const [title, setTitle] = useState('');
  const [purpose, setPurpose] = useState('');
  const [attendees, setAttendees] = useState(4);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [hasInteracted, setHasInteracted] = useState(false);

  useEffect(() => {
    if (!open) return;
    setSubmitError(null);
    setHasInteracted(false);
    if (editingReservation) {
      setRoomId(editingReservation.roomId);
      setDate(editingReservation.date);
      setStartTime(editingReservation.startTime);
      setEndTime(editingReservation.endTime);
      setTitle(editingReservation.title);
      setPurpose(editingReservation.purpose);
      setAttendees(editingReservation.attendees);
    } else {
      const fallbackRoom =
        rooms.find((r) => r.id === defaultRoomId) ??
        rooms.find((r) => r.status === 'available') ??
        rooms[0];
      setRoomId(fallbackRoom?.id ?? '');
      setDate(defaultDate ?? selectedDate);
      setStartTime(defaultStartTime);
      setEndTime(defaultEndTime);
      setTitle('');
      setPurpose('');
      setAttendees(Math.min(6, fallbackRoom?.capacity ?? 6));
    }
  }, [
    open,
    editingReservation,
    defaultRoomId,
    defaultDate,
    defaultStartTime,
    defaultEndTime,
    selectedDate,
    rooms,
  ]);

  const currentRoom: Room | undefined = useMemo(
    () => rooms.find((r) => r.id === roomId),
    [rooms, roomId],
  );

  const timeOptions = useMemo(() => {
    if (!currentRoom) return generateTimeOptions('08:00', '22:00', BUSINESS_RULES.SLOT_MINUTES);
    return generateTimeOptions(
      currentRoom.openTime,
      currentRoom.closeTime,
      BUSINESS_RULES.SLOT_MINUTES,
    );
  }, [currentRoom]);

  const checkResult = useMemo(
    () =>
      validateBookingDraft(
        {
          roomId,
          date,
          startTime,
          endTime,
          title,
          purpose,
          attendees,
          excludeReservationId: editingReservation?.id,
        },
        currentRoom,
        reservations,
        { nowDate: demoDate, nowTime: demoTime },
      ),
    [
      roomId,
      date,
      startTime,
      endTime,
      title,
      purpose,
      attendees,
      editingReservation?.id,
      currentRoom,
      reservations,
      demoDate,
      demoTime,
    ],
  );

  // 未提交前不主动报空主题错误，但实时提示时间冲突/营业时间/容量超限
  const visibleIssues = useMemo(
    () => checkResult.issues.filter((issue) => (hasInteracted ? true : issue.field !== 'title')),
    [checkResult.issues, hasInteracted],
  );

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setHasInteracted(true);
    setSubmitError(null);
    if (!checkResult.valid) return;

    try {
      const payload = {
        roomId,
        date,
        startTime,
        endTime,
        title,
        purpose,
        attendees,
      };
      if (editingReservation) {
        await rescheduleBooking(editingReservation.id, payload);
      } else {
        await createBooking(payload);
      }
      onClose();
    } catch (err) {
      setSubmitError(normalizeErrorMessage(err));
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="md"
      title={editingReservation ? '改期预约' : '新建场地预约'}
      subtitle={
        editingReservation
          ? '改期校验会自动排除当前预约自身 ID，避免误判为冲突'
          : '输入过程中实时执行半开区间 [start, end) 冲突检测与规则校验'
      }
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="booking-room" className="mb-1 block text-xs font-medium text-slate-700">
              目标场地
            </label>
            <select
              id="booking-room"
              value={roomId}
              onChange={(e) => setRoomId(e.target.value)}
              className="h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            >
              {rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.code} · {r.name.replace(`${r.building} ${r.code} `, '')}（{r.capacity}人
                  {r.status === 'maintenance' ? '·维护中' : ''}）
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="booking-date" className="mb-1 block text-xs font-medium text-slate-700">
              预约日期
            </label>
            <input
              id="booking-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label
              htmlFor="booking-start"
              className="mb-1 block text-xs font-medium text-slate-700"
            >
              开始时间
            </label>
            <select
              id="booking-start"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm tabular-nums focus:border-indigo-500 focus:outline-none"
            >
              {timeOptions.slice(0, -1).map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="booking-end" className="mb-1 block text-xs font-medium text-slate-700">
              结束时间
            </label>
            <select
              id="booking-end"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm tabular-nums focus:border-indigo-500 focus:outline-none"
            >
              {timeOptions.slice(1).map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="booking-attendees"
              className="mb-1 block text-xs font-medium text-slate-700"
            >
              预计人数（上限 {currentRoom?.capacity ?? '-'}）
            </label>
            <input
              id="booking-attendees"
              type="number"
              min={1}
              max={100}
              value={attendees}
              onChange={(e) => setAttendees(Number(e.target.value))}
              className="h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm tabular-nums focus:border-indigo-500 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label htmlFor="booking-title" className="mb-1 block text-xs font-medium text-slate-700">
            预约主题 <span className="text-rose-500">*</span>
          </label>
          <input
            id="booking-title"
            type="text"
            value={title}
            onChange={(e) => {
              setHasInteracted(true);
              setTitle(e.target.value);
            }}
            placeholder="例如：软件工程课程小组讨论"
            className="h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        <div>
          <label
            htmlFor="booking-purpose"
            className="mb-1 block text-xs font-medium text-slate-700"
          >
            用途说明（选填）
          </label>
          <textarea
            id="booking-purpose"
            rows={2}
            value={purpose}
            onChange={(e) => setPurpose(e.target.value)}
            placeholder="简要说明会议内容、设备需求等，方便管理员审批"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        {/* Real-time conflict / validation feedback */}
        {visibleIssues.length > 0 ? (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50/90 p-3.5 text-xs text-rose-800"
          >
            <div className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <div className="space-y-1">
                <p className="font-semibold text-rose-900">检测到以下冲突或规则限制：</p>
                <ul className="list-disc space-y-0.5 pl-4">
                  {visibleIssues.map((issue) => (
                    <li key={`${issue.field}-${issue.code}`}>{issue.message}</li>
                  ))}
                </ul>
              </div>
            </div>

            {checkResult.suggestions.length > 0 && (
              <div className="mt-3 border-t border-rose-200/80 pt-2.5">
                <p className="mb-2 flex items-center gap-1 font-medium text-rose-900">
                  <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
                  一键切换推荐空闲时段：
                </p>
                <div className="flex flex-wrap gap-2">
                  {checkResult.suggestions.map((slot) => (
                    <button
                      key={`${slot.startTime}-${slot.endTime}`}
                      type="button"
                      onClick={() => {
                        setStartTime(slot.startTime);
                        setEndTime(slot.endTime);
                      }}
                      className="rounded-lg border border-indigo-200 bg-white px-2.5 py-1 text-xs font-medium text-indigo-700 shadow-xs transition-colors hover:bg-indigo-50 tabular-nums"
                    >
                      {slot.startTime}–{slot.endTime}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/80 px-3.5 py-2.5 text-xs text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>
              时段可用且无冲突
              {currentRoom && !currentRoom.requiresApproval
                ? ' · 该场地免审批，提交即锁定'
                : ' · 提交后将进入管理员审批队列'}
            </span>
          </div>
        )}

        {submitError && (
          <div
            role="alert"
            className="rounded-xl border border-rose-300 bg-rose-100/70 px-3.5 py-2.5 text-xs font-medium text-rose-800"
          >
            服务端返回错误：{submitError}
          </div>
        )}

        <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
          <Button variant="secondary" onClick={onClose}>
            取消
          </Button>
          <Button type="submit" loading={isMutating}>
            {editingReservation ? '保存改期' : '提交预约'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
