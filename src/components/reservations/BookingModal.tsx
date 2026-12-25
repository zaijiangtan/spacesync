import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { BUSINESS_RULES } from '@/config/rules';
import { validateBookingDraft } from '@/lib/conflictEngine';
import { generateTimeOptions } from '@/lib/time';
import { useSpaceStore } from '@/store/useSpaceStore';
import type { Reservation, Room } from '@/types/domain';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { normalizeErrorMessage } from '@/api/client';

interface BookingModalProps {
  open: boolean;
  onClose: () => void;
  /** 若传入则进入改期模式 */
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
  const currentUser = useSpaceStore((s) => s.currentUser);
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
        {
          nowDate: demoDate,
          nowTime: demoTime,
          viewerUserId: currentUser.id,
          viewerIsAdmin: currentUser.role === 'admin',
        },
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
      currentUser.id,
      currentUser.role,
    ],
  );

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
      title={editingReservation ? '修改预约' : '预约场地'}
      subtitle={
        editingReservation
          ? '调整日期或时间后保存，将自动更新场地占用'
          : '选择场地与时段，提交前会实时检查是否可约'
      }
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        <div className="grid gap-3.5 sm:grid-cols-2">
          <div>
            <label htmlFor="booking-room" className="mb-1 block text-xs font-medium text-zinc-700">
              场地
            </label>
            <Select
              id="booking-room"
              value={roomId}
              onChange={(e) => setRoomId(e.target.value)}
              wrapperClassName="w-full"
            >
              {rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.code} · {r.name.replace(`${r.building} ${r.code} `, '')}（{r.capacity}人
                  {r.status === 'maintenance' ? '·维护中' : ''}）
                </option>
              ))}
            </Select>
          </div>

          <div>
            <label htmlFor="booking-date" className="mb-1 block text-xs font-medium text-zinc-700">
              日期
            </label>
            <input
              id="booking-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="h-9 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-900 transition-colors hover:border-zinc-300 focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10 tabular-nums"
            />
          </div>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-3">
          <div>
            <label htmlFor="booking-start" className="mb-1 block text-xs font-medium text-zinc-700">
              开始时间
            </label>
            <Select
              id="booking-start"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="tabular-nums"
              wrapperClassName="w-full"
            >
              {timeOptions.slice(0, -1).map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <label htmlFor="booking-end" className="mb-1 block text-xs font-medium text-zinc-700">
              结束时间
            </label>
            <Select
              id="booking-end"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="tabular-nums"
              wrapperClassName="w-full"
            >
              {timeOptions.slice(1).map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <label
              htmlFor="booking-attendees"
              className="mb-1 block text-xs font-medium text-zinc-700"
            >
              人数（上限 {currentRoom?.capacity ?? '-'}）
            </label>
            <input
              id="booking-attendees"
              type="number"
              min={1}
              max={100}
              value={attendees}
              onChange={(e) => setAttendees(Number(e.target.value))}
              className="h-9 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm tabular-nums transition-colors hover:border-zinc-300 focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
            />
          </div>
        </div>

        <div>
          <label htmlFor="booking-title" className="mb-1 block text-xs font-medium text-zinc-700">
            预约主题 <span className="text-rose-600">*</span>
          </label>
          <input
            id="booking-title"
            type="text"
            value={title}
            onChange={(e) => {
              setHasInteracted(true);
              setTitle(e.target.value);
            }}
            placeholder="例如：课题组周会、小组讨论"
            className="h-9 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-900 placeholder:text-zinc-400 transition-colors hover:border-zinc-300 focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
          />
        </div>

        <div>
          <label htmlFor="booking-purpose" className="mb-1 block text-xs font-medium text-zinc-700">
            备注说明（选填）
          </label>
          <textarea
            id="booking-purpose"
            rows={2}
            value={purpose}
            onChange={(e) => setPurpose(e.target.value)}
            placeholder="补充会议内容或设备需求"
            className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 transition-colors hover:border-zinc-300 focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
          />
        </div>

        {/* Availability feedback */}
        {visibleIssues.length > 0 ? (
          <div
            role="alert"
            className="rounded-lg border border-rose-200 bg-rose-50/70 p-3.5 text-xs text-rose-800"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <div className="space-y-1">
                <p className="font-medium text-rose-900">当前时段暂不可约</p>
                <ul className="space-y-0.5">
                  {visibleIssues.map((issue) => (
                    <li key={`${issue.field}-${issue.code}`}>{issue.message}</li>
                  ))}
                </ul>
              </div>
            </div>

            {checkResult.suggestions.length > 0 && (
              <div className="mt-3 border-t border-rose-200/70 pt-2.5">
                <p className="mb-2 text-[11px] font-medium text-rose-900">附近可约时段：</p>
                <div className="flex flex-wrap gap-1.5">
                  {checkResult.suggestions.map((slot) => (
                    <button
                      key={`${slot.startTime}-${slot.endTime}`}
                      type="button"
                      onClick={() => {
                        setStartTime(slot.startTime);
                        setEndTime(slot.endTime);
                      }}
                      className="rounded-md border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-800 transition-colors hover:border-zinc-900 hover:bg-zinc-900 hover:text-white tabular-nums"
                    >
                      {slot.startTime}–{slot.endTime}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-2 rounded-lg border border-emerald-200/80 bg-emerald-50/70 px-3 py-2 text-xs text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>
              当前时段可约
              {currentRoom && !currentRoom.requiresApproval
                ? '，提交后直接生效'
                : '，提交后等待管理员审核'}
            </span>
          </div>
        )}

        {submitError && (
          <div
            role="alert"
            className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800"
          >
            {submitError}
          </div>
        )}

        <div className="flex items-center justify-end gap-2 border-t border-zinc-100 pt-3">
          <Button variant="secondary" onClick={onClose}>
            取消
          </Button>
          <Button type="submit" loading={isMutating}>
            {editingReservation ? '保存修改' : '提交申请'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
