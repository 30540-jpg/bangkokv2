import { Award, LogIn, Play, RotateCcw, Trophy } from 'lucide-react';
import { SimSnapshot } from '../game/types';

interface GameStatusModalProps {
  snapshot: SimSnapshot;
  isSignedIn: boolean;
  submitState: 'idle' | 'saving' | 'saved' | 'error';
  onResume: () => void;
  onRestart: () => void;
  onTitle: () => void;
  onOpenLeaderboard: () => void;
  onOpenAuth: () => void;
}

export function GameStatusModal({
  snapshot,
  isSignedIn,
  submitState,
  onResume,
  onRestart,
  onTitle,
  onOpenLeaderboard,
  onOpenAuth,
}: GameStatusModalProps) {
  if (snapshot.phase === 'paused') {
    return (
      <div
        className="fixed inset-0 z-30 flex items-center justify-center bg-black/60 p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pause-title"
      >
        <div className="animate-modal-in w-full max-w-sm rounded-2xl border border-[#e2ad42]/35 bg-[#101924] p-6 text-center text-[#f4f1ea] shadow-2xl">
          <h2 id="pause-title" className="font-display text-2xl font-bold text-[#e2ad42]">
            หยุดเกมชั่วคราว
          </h2>
          <p className="mt-1.5 text-sm text-[#cbd5e1]">
            ระลอกที่ {snapshot.wave}/{snapshot.maxWaves} · ความปลอดภัย {Math.round(snapshot.citySafety)}%
          </p>
          <div className="mt-6 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onResume}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#e2ad42] px-5 py-3 font-display text-sm font-semibold text-[#101924] hover:bg-[#f0bf5d]"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>เล่นต่อ</span>
            </button>
            <button
              type="button"
              onClick={onRestart}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-[#15202e] px-5 py-2.5 text-sm font-medium text-[#f4f1ea] hover:border-[#e2ad42]/60"
            >
              <RotateCcw className="h-4 w-4" />
              <span>เริ่มใหม่ทั้งหมด</span>
            </button>
            <button
              type="button"
              onClick={onTitle}
              className="w-full rounded-lg border border-white/10 px-5 py-2.5 text-sm text-[#cbd5e1] hover:text-white"
            >
              กลับหน้าแรก
            </button>
          </div>
        </div>
      </div>
    );
  }

  const victory = snapshot.phase === 'victory';
  const bd = snapshot.lastScoreBreakdown;
  const medalText =
    bd?.medal === 'gold'
      ? 'เหรียญทอง'
      : bd?.medal === 'silver'
        ? 'เหรียญเงิน'
        : bd?.medal === 'bronze'
          ? 'เหรียญทองแดง'
          : 'ผู้เข้าร่วมภารกิจ';

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="result-title"
    >
      <div className="animate-modal-in w-full max-w-lg rounded-2xl border border-[#e2ad42]/40 bg-[#101924] p-6 text-[#f4f1ea] shadow-2xl">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#e2ad42]/15 text-[#e2ad42]">
            <Award className="h-7 w-7" />
          </div>
          <h2
            id="result-title"
            className={`mt-3 font-display text-3xl font-bold ${
              victory ? 'text-[#e2ad42]' : 'text-[#e06d53]'
            }`}
          >
            {victory ? 'พิทักษ์กรุงเทพฯ สำเร็จ!' : 'น้ำท่วมวิกฤตเกินควบคุม'}
          </h2>
          <p className="mt-1 text-sm text-[#cbd5e1]">
            ระดับรางวัล: <strong className="text-[#f4f1ea]">{medalText}</strong> · ระลอกที่ {snapshot.wave}/{snapshot.maxWaves}
          </p>
        </div>

        {/* Hero score breakdown */}
        <div className="mt-5 grid grid-cols-3 gap-2.5 text-center">
          <div className="rounded-xl border border-white/10 bg-[#15202e] p-3">
            <div className="text-[11px] text-[#9fb1c4]">คะแนนรวม</div>
            <div className="mt-0.5 font-mono-num text-xl font-bold text-[#e2ad42]">
              {Math.round(bd?.totalScore ?? snapshot.score).toLocaleString()}
            </div>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#15202e] p-3">
            <div className="text-[11px] text-[#9fb1c4]">ความปลอดภัยเมือง</div>
            <div className="mt-0.5 font-mono-num text-xl font-bold text-[#74c6e3]">
              {Math.round(snapshot.citySafety)}%
            </div>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#15202e] p-3">
            <div className="text-[11px] text-[#9fb1c4]">แลนด์มาร์กปลอดภัย</div>
            <div className="mt-0.5 font-mono-num text-xl font-bold text-[#5ec287]">
              {snapshot.landmarksSafe}/{snapshot.landmarksTotal}
            </div>
          </div>
        </div>

        {bd && (
          <div className="mt-3 space-y-1.5 rounded-xl border border-white/10 bg-[#15202e]/80 p-3.5 text-xs">
            <div className="flex justify-between text-[#cbd5e1]">
              <span>คะแนนปกป้องพื้นที่เมือง</span>
              <span className="font-mono-num text-[#f4f1ea]">{bd.protectionScore.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-[#cbd5e1]">
              <span>โบนัสสถานที่สำคัญ</span>
              <span className="font-mono-num text-[#f4f1ea]">{bd.landmarkBonus.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-[#cbd5e1]">
              <span>โบนัสวิศวกรรมและงบประมาณคงเหลือ</span>
              <span className="font-mono-num text-[#f4f1ea]">{bd.engineeringBonus.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-[#cbd5e1]">
              <span>โบนัสผ่านระลอกมรสุม</span>
              <span className="font-mono-num text-[#f4f1ea]">{bd.waveBonus.toLocaleString()}</span>
            </div>
          </div>
        )}

        {/* Leaderboard sync state */}
        <div className="mt-4 text-center text-xs">
          {!isSignedIn ? (
            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex items-center gap-1.5 text-[#e2ad42] underline underline-offset-2 hover:text-[#f0bf5d]"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>เข้าสู่ระบบเพื่อบันทึกคะแนนนี้ขึ้นกระดานผู้นำระดับประเทศ</span>
            </button>
          ) : submitState === 'saving' ? (
            <span className="text-[#9fb1c4]">กำลังบันทึกคะแนนขึ้นกระดานผู้นำระดับประเทศ...</span>
          ) : submitState === 'saved' ? (
            <span className="text-[#5ec287]">บันทึกสถิติและส่งคะแนนขึ้นกระดานผู้นำเรียบร้อยแล้ว</span>
          ) : submitState === 'error' ? (
            <span className="text-[#f6b1a2]">ไม่สามารถบันทึกคะแนนขึ้นเซิร์ฟเวอร์ได้ชั่วคราว</span>
          ) : null}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            data-start="true"
            onClick={onRestart}
            className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#e2ad42] px-5 py-3 font-display text-sm font-semibold text-[#101924] hover:bg-[#f0bf5d]"
          >
            <RotateCcw className="h-4 w-4" />
            <span>เล่นอีกครั้ง</span>
          </button>
          <button
            type="button"
            onClick={onOpenLeaderboard}
            className="flex items-center justify-center gap-2 rounded-lg border border-white/15 bg-[#15202e] px-4 py-3 text-sm font-medium text-[#f4f1ea] hover:border-[#e2ad42]/60"
          >
            <Trophy className="h-4 w-4 text-[#e2ad42]" />
            <span>กระดานผู้นำ</span>
          </button>
        </div>

        <p className="mt-4 text-center text-[11px] text-[#9fb1c4]">
          พิทักษ์กรุง 3D · ผู้จัดทำ: นายนคเรศ สำราญสุข
        </p>
      </div>
    </div>
  );
}
