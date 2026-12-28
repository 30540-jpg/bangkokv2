import { BookOpen, LogIn, Trophy, User } from 'lucide-react';
import { PlayerProfile } from '../lib/leaderboardService';

interface TitleOverlayProps {
  onStart: () => void;
  onOpenInstructions: () => void;
  onOpenLeaderboard: () => void;
  onOpenAuth: () => void;
  profile: PlayerProfile | null;
  authReady: boolean;
}

export function TitleOverlay({
  onStart,
  onOpenInstructions,
  onOpenLeaderboard,
  onOpenAuth,
  profile,
  authReady,
}: TitleOverlayProps) {
  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-5 sm:p-8">
      {/* Subtle scrim on left/top so Thai title emblem pops cleanly over sunlit 3D Bangkok */}
      <div
        className="pointer-events-none fixed inset-0 -z-10"
        style={{
          background:
            'linear-gradient(105deg, rgba(13, 21, 31, 0.82) 0%, rgba(13, 21, 31, 0.42) 44%, rgba(13, 21, 31, 0.08) 100%)',
        }}
      />

      {/* Top corner compact account button */}
      <div className="flex items-center justify-end">
        <button
          type="button"
          onClick={onOpenAuth}
          className="pointer-events-auto flex items-center gap-2 rounded-lg border border-[#e2ad42]/35 bg-[#101924]/90 px-4 py-2 text-sm font-medium text-[#f4f1ea] transition-colors hover:border-[#e2ad42] hover:bg-[#162333]"
        >
          {profile ? (
            <>
              <User className="h-4 w-4 text-[#e2ad42]" />
              <span className="max-w-[140px] truncate">{profile.displayName}</span>
            </>
          ) : (
            <>
              <LogIn className="h-4 w-4 text-[#e2ad42]" />
              <span>{authReady ? 'เข้าสู่ระบบ' : 'กำลังตรวจสอบ...'}</span>
            </>
          )}
        </button>
      </div>

      {/* Left-third editorial title lockup preserving unobstructed right 3D view */}
      <div className="max-w-lg pb-4 sm:pl-4">
        <div className="flex items-center gap-3.5">
          {/* Custom inline SVG Thai floodgate & temple crest emblem */}
          <svg
            viewBox="0 0 64 64"
            className="h-14 w-14 shrink-0 sm:h-16 sm:w-16"
            aria-hidden="true"
          >
            <rect
              x="4"
              y="4"
              width="56"
              height="56"
              rx="14"
              fill="#101924"
              stroke="#e2ad42"
              strokeWidth="2.5"
            />
            <path
              d="M32 11 L37 22 L43 27 L39 36 H25 L21 27 L27 22 Z"
              fill="#e2ad42"
            />
            <path
              d="M16 39 H48 V43 H16 Z"
              fill="#f4f1ea"
            />
            <path
              d="M14 48 C19 44, 24 44, 29 48 C34 52, 39 52, 44 48 C46 46.5, 48 46.5, 50 47.5"
              fill="none"
              stroke="#46a6c9"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
          </svg>
          <div>
            <h1 className="font-display text-4xl font-bold leading-none tracking-tight text-[#f4f1ea] hud-text-shadow sm:text-5xl">
              พิทักษ์กรุง 3D
            </h1>
            <p className="mt-1.5 text-sm font-medium text-[#e2ad42] hud-text-shadow sm:text-base">
              แผนยุทธศาสตร์ป้องกันน้ำท่วมกรุงเทพมหานคร
            </p>
          </div>
        </div>

        <p className="mt-4 max-w-md text-sm leading-relaxed text-[#e6e2d8] hud-text-shadow sm:text-base">
          วางแผนสร้างเขื่อนกั้นน้ำ คลองระบายน้ำ สถานีสูบน้ำ และแก้มลิงรอบแม่น้ำเจ้าพระยา เพื่อปกป้องสถานที่สำคัญจากมรสุมทั้ง 4 ระลอก
        </p>

        {/* Primary CTA + 2 secondary menu actions */}
        <div className="pointer-events-auto mt-6 flex flex-wrap items-center gap-3">
          <button
            type="button"
            data-start="true"
            onClick={onStart}
            className="rounded-lg bg-[#e2ad42] px-7 py-3 font-display text-base font-semibold text-[#101924] shadow-lg transition-colors hover:bg-[#f0bf5d]"
          >
            เริ่มเล่นเกม
          </button>

          <button
            type="button"
            onClick={onOpenInstructions}
            className="flex items-center gap-2 rounded-lg border border-[#f4f1ea]/25 bg-[#101924]/90 px-4 py-3 text-sm font-medium text-[#f4f1ea] transition-colors hover:border-[#e2ad42]/70 hover:bg-[#172536]"
          >
            <BookOpen className="h-4 w-4 text-[#e2ad42]" />
            <span>คำชี้แจงการเล่น</span>
          </button>

          <button
            type="button"
            onClick={onOpenLeaderboard}
            className="flex items-center gap-2 rounded-lg border border-[#f4f1ea]/25 bg-[#101924]/90 px-4 py-3 text-sm font-medium text-[#f4f1ea] transition-colors hover:border-[#e2ad42]/70 hover:bg-[#172536]"
          >
            <Trophy className="h-4 w-4 text-[#e2ad42]" />
            <span>กระดานผู้นำ</span>
          </button>
        </div>

        {/* Creator full name credit clearly visible */}
        <p className="mt-5 text-sm font-medium text-[#d8e0e8] hud-text-shadow">
          ผู้จัดทำ: <span className="font-semibold text-[#f4f1ea]">นายนคเรศ สำราญสุข</span>
        </p>
      </div>

      {/* Flat borderless inline control hint at bottom margin */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#d6dee6] hud-text-shadow">
        <span>คลิกวางโครงสร้าง · ลากเมาส์หมุนมุมกล้อง · WASD เลื่อนฉาก · 1-5 เลือกเครื่องมือ · Enter เริ่มเกม</span>
        <span>กรุงเทพมหานคร · ลุ่มน้ำเจ้าพระยา</span>
      </div>
    </div>
  );
}
