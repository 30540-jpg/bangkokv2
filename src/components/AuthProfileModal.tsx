import React, { useState } from 'react';
import { LogIn, LogOut, Save, X } from 'lucide-react';
import { PlayerProfile, THAI_PROVINCES } from '../lib/leaderboardService';

interface AuthProfileModalProps {
  onClose: () => void;
  profile: PlayerProfile | null;
  authBusy: boolean;
  authError: string | null;
  onGoogleSignIn: () => void;
  onSignOut: () => void;
  onSaveProfile: (displayName: string, province: string) => Promise<void>;
}

export function AuthProfileModal({
  onClose,
  profile,
  authBusy,
  authError,
  onGoogleSignIn,
  onSignOut,
  onSaveProfile,
}: AuthProfileModalProps) {
  const [nameInput, setNameInput] = useState(profile?.displayName ?? '');
  const [provinceInput, setProvinceInput] = useState(profile?.province ?? THAI_PROVINCES[0]);
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = nameInput.trim();
    if (!cleaned) return;
    await onSaveProfile(cleaned, provinceInput);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="animate-modal-in w-full max-w-md rounded-2xl border border-[#e2ad42]/35 bg-[#101924] p-6 text-[#f4f1ea] shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <h2 id="auth-modal-title" className="font-display text-2xl font-bold text-[#f4f1ea]">
              {profile ? 'โปรไฟล์ผู้เล่น' : 'เข้าสู่ระบบ'}
            </h2>
            <p className="mt-1 text-xs text-[#9fb1c4]">
              เชื่อมต่อบัญชีเพื่อจัดเก็บสถิติและแสดงชื่อบนกระดานผู้นำระดับประเทศ
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่างบัญชี"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-[#182536] text-[#f4f1ea] hover:border-[#e2ad42]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {authError && (
          <div className="mt-4 rounded-lg border border-[#e06d53]/40 bg-[#e06d53]/10 px-3 py-2 text-xs text-[#f6b1a2]">
            {authError}
          </div>
        )}

        {!profile ? (
          <div className="mt-6 space-y-4">
            <p className="text-sm leading-relaxed text-[#cbd5e1]">
              เข้าสู่ระบบด้วยบัญชี Google เพื่อให้เกมบันทึกคะแนนสูงสุด สถิติการสร้างเขื่อนและระบบระบายน้ำ
              และประวัติการแข่งขันของคุณอย่างปลอดภัย
            </p>
            <button
              type="button"
              disabled={authBusy}
              onClick={onGoogleSignIn}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#e2ad42] px-5 py-3 font-display text-sm font-semibold text-[#101924] transition-colors hover:bg-[#f0bf5d] disabled:opacity-60"
            >
              <LogIn className="h-4 w-4" />
              <span>{authBusy ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบด้วย Google'}</span>
            </button>
            <p className="text-center text-xs text-[#9fb1c4]">
              คุณสามารถเล่นเกมได้ทันทีโดยไม่ต้องเข้าสู่ระบบ แต่จะไม่สามารถส่งคะแนนขึ้นกระดานผู้นำระดับประเทศได้
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <div className="text-xs text-[#9fb1c4]">อีเมลบัญชี</div>
              <div className="mt-1 rounded-lg border border-white/10 bg-[#15202e] px-3 py-2 text-sm text-[#cbd5e1]">
                {profile.email}
              </div>
            </div>

            <div>
              <label htmlFor="player-name-input" className="block text-xs text-[#9fb1c4]">
                ชื่อที่แสดงบนกระดานผู้นำ
              </label>
              <input
                id="player-name-input"
                type="text"
                maxLength={50}
                required
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="เช่น วิศวกรกรุงเก่า"
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#15202e] px-3 py-2.5 text-sm text-[#f4f1ea] focus:border-[#e2ad42]"
              />
            </div>

            <div>
              <label htmlFor="player-province-select" className="block text-xs text-[#9fb1c4]">
                จังหวัดตัวแทน
              </label>
              <select
                id="player-province-select"
                value={provinceInput}
                onChange={(e) => setProvinceInput(e.target.value)}
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#15202e] px-3 py-2.5 text-sm text-[#f4f1ea] focus:border-[#e2ad42]"
              >
                {THAI_PROVINCES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            {savedNotice && (
              <p className="text-xs font-medium text-[#5ec287]">บันทึกโปรไฟล์เรียบร้อยแล้ว</p>
            )}

            <div className="flex items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={onSignOut}
                className="flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#15202e] px-3.5 py-2.5 text-xs font-medium text-[#cbd5e1] hover:border-[#e06d53] hover:text-[#f6b1a2]"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>ออกจากระบบ</span>
              </button>

              <button
                type="submit"
                disabled={authBusy}
                className="flex items-center gap-1.5 rounded-lg bg-[#e2ad42] px-5 py-2.5 font-display text-sm font-semibold text-[#101924] hover:bg-[#f0bf5d] disabled:opacity-60"
              >
                <Save className="h-4 w-4" />
                <span>บันทึกข้อมูล</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
