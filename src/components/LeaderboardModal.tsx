import { useState } from 'react';
import { Award, History, LogIn, Trophy, X } from 'lucide-react';
import {
  LeaderboardEntry,
  MatchHistoryRecord,
  mergeWithBenchmarks,
  PlayerProfile,
} from '../lib/leaderboardService';

interface LeaderboardModalProps {
  onClose: () => void;
  liveEntries: LeaderboardEntry[];
  playerStats: LeaderboardEntry | null;
  history: MatchHistoryRecord[];
  profile: PlayerProfile | null;
  loading: boolean;
  onRefresh: () => void;
  onOpenAuth: () => void;
}

export function LeaderboardModal({
  onClose,
  liveEntries,
  playerStats,
  history,
  profile,
  loading,
  onRefresh,
  onOpenAuth,
}: LeaderboardModalProps) {
  const [tab, setTab] = useState<'national' | 'stats'>('national');
  const [provinceFilter, setProvinceFilter] = useState<string>('ALL');

  const combined = mergeWithBenchmarks(liveEntries);
  const provinces = Array.from(new Set(combined.map((e) => e.province)));
  const filtered =
    provinceFilter === 'ALL'
      ? combined
      : combined.filter((e) => e.province === provinceFilter);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="leaderboard-title"
    >
      <div className="animate-modal-in modal-scroll flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#e2ad42]/35 bg-[#101924] text-[#f4f1ea] shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-white/10 p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#e2ad42]/15 text-[#e2ad42]">
              <Trophy className="h-5 w-5" />
            </div>
            <div>
              <h2 id="leaderboard-title" className="font-display text-2xl font-bold text-[#f4f1ea]">
                กระดานผู้นำระดับประเทศ
              </h2>
              <p className="text-xs text-[#9fb1c4]">
                อันดับผู้เล่นคะแนนสูงสุดทั่วประเทศไทย · บันทึกผลผ่านระบบบัญชีผู้เล่น
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดกระดานผู้นำ"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-[#182536] text-[#f4f1ea] hover:border-[#e2ad42]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tab switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-3">
          <div className="flex items-center gap-1 rounded-lg bg-[#162231] p-1">
            <button
              type="button"
              onClick={() => setTab('national')}
              className={`flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                tab === 'national'
                  ? 'bg-[#e2ad42] text-[#101924]'
                  : 'text-[#cbd5e1] hover:text-white'
              }`}
            >
              <Award className="h-3.5 w-3.5" />
              <span>อันดับประเทศไทย</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('stats')}
              className={`flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                tab === 'stats'
                  ? 'bg-[#e2ad42] text-[#101924]'
                  : 'text-[#cbd5e1] hover:text-white'
              }`}
            >
              <History className="h-3.5 w-3.5" />
              <span>สถิติส่วนตัว</span>
            </button>
          </div>

          {tab === 'national' && (
            <div className="flex items-center gap-2">
              <label htmlFor="lb-province" className="text-xs text-[#9fb1c4]">
                จังหวัด
              </label>
              <select
                id="lb-province"
                value={provinceFilter}
                onChange={(e) => setProvinceFilter(e.target.value)}
                className="rounded-lg border border-white/15 bg-[#162231] px-2.5 py-1.5 text-xs text-[#f4f1ea]"
              >
                <option value="ALL">ทั่วประเทศ</option>
                {provinces.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={onRefresh}
                className="rounded-lg border border-white/15 bg-[#162231] px-2.5 py-1.5 text-xs text-[#cbd5e1] hover:border-[#e2ad42]"
              >
                รีเฟรช
              </button>
            </div>
          )}
        </div>

        {/* Body */}
        <div className="modal-scroll flex-1 overflow-y-auto p-5">
          {tab === 'national' ? (
            loading ? (
              <div className="py-12 text-center text-sm text-[#9fb1c4]">กำลังโหลดกระดานผู้นำ...</div>
            ) : filtered.length === 0 ? (
              <div className="py-12 text-center text-sm text-[#9fb1c4]">
                ยังไม่มีข้อมูลอันดับในจังหวัดที่เลือก
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-white/10 text-xs text-[#9fb1c4]">
                      <th className="py-2.5 pr-3">อันดับ</th>
                      <th className="py-2.5 pr-3">ผู้เล่น</th>
                      <th className="py-2.5 pr-3">จังหวัด</th>
                      <th className="py-2.5 pr-3 text-right">คะแนนสูงสุด</th>
                      <th className="py-2.5 pr-3 text-right">ความปลอดภัย</th>
                      <th className="py-2.5 text-right">ระลอก</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {filtered.map((row, index) => {
                      const isMe = profile && row.uid === profile.uid;
                      return (
                        <tr
                          key={row.uid}
                          className={isMe ? 'bg-[#e2ad42]/10' : 'hover:bg-white/[0.03]'}
                        >
                          <td className="py-3 pr-3 font-mono-num font-bold text-[#e2ad42]">
                            #{index + 1}
                          </td>
                          <td className="py-3 pr-3">
                            <span className="font-semibold text-[#f4f1ea]">{row.displayName}</span>
                            {row.isBenchmark && (
                              <span className="ml-2 text-[11px] text-[#9fb1c4]">เกณฑ์อ้างอิง</span>
                            )}
                            {isMe && (
                              <span className="ml-2 text-[11px] text-[#e2ad42]">คุณ</span>
                            )}
                          </td>
                          <td className="py-3 pr-3 text-xs text-[#cbd5e1]">{row.province}</td>
                          <td className="py-3 pr-3 text-right font-mono-num font-bold text-[#f4f1ea]">
                            {Math.round(row.bestScore).toLocaleString()}
                          </td>
                          <td className="py-3 pr-3 text-right font-mono-num text-[#74c6e3]">
                            {Math.round(row.bestSafetyPct)}%
                          </td>
                          <td className="py-3 text-right font-mono-num text-[#cbd5e1]">
                            {row.highestWave}/4
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )
          ) : !profile ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <p className="text-sm text-[#cbd5e1]">
                เข้าสู่ระบบด้วย Google เพื่อจัดเก็บสถิติส่วนตัวและประวัติการเล่นของคุณอย่างถาวร
              </p>
              <button
                type="button"
                onClick={onOpenAuth}
                className="mt-4 flex items-center gap-2 rounded-lg bg-[#e2ad42] px-5 py-2.5 font-display text-sm font-semibold text-[#101924] hover:bg-[#f0bf5d]"
              >
                <LogIn className="h-4 w-4" />
                <span>เข้าสู่ระบบเพื่อบันทึกสถิติ</span>
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Summary grid */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-white/10 bg-[#15202e] p-3.5">
                  <div className="text-xs text-[#9fb1c4]">คะแนนสูงสุด</div>
                  <div className="mt-1 font-mono-num text-xl font-bold text-[#e2ad42]">
                    {Math.round(playerStats?.bestScore ?? 0).toLocaleString()}
                  </div>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#15202e] p-3.5">
                  <div className="text-xs text-[#9fb1c4]">เล่น / ชนะ</div>
                  <div className="mt-1 font-mono-num text-xl font-bold text-[#f4f1ea]">
                    {playerStats?.gamesPlayed ?? 0} / {playerStats?.wins ?? 0}
                  </div>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#15202e] p-3.5">
                  <div className="text-xs text-[#9fb1c4]">เขื่อนที่สร้าง</div>
                  <div className="mt-1 font-mono-num text-xl font-bold text-[#f4f1ea]">
                    {playerStats?.wallsBuilt ?? 0}
                  </div>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#15202e] p-3.5">
                  <div className="text-xs text-[#9fb1c4]">ระบบระบายน้ำ</div>
                  <div className="mt-1 font-mono-num text-xl font-bold text-[#74c6e3]">
                    {playerStats?.drainsBuilt ?? 0}
                  </div>
                </div>
              </div>

              <div>
                <h3 className="font-display text-sm font-semibold text-[#f4f1ea]">
                  ประวัติการเล่นล่าสุด
                </h3>
                {history.length === 0 ? (
                  <p className="mt-3 text-xs text-[#9fb1c4]">
                    ยังไม่มีบันทึกการแข่งขัน เล่นจบ 1 รอบเพื่อให้ระบบบันทึกสถิติของคุณ
                  </p>
                ) : (
                  <div className="mt-2 divide-y divide-white/5 rounded-xl border border-white/10 bg-[#15202e]">
                    {history.map((m) => (
                      <div
                        key={m.id}
                        className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs"
                      >
                        <div className="flex items-center gap-3">
                          <span
                            className={`font-semibold ${
                              m.victory ? 'text-[#5ec287]' : 'text-[#e06d53]'
                            }`}
                          >
                            {m.victory ? 'ชนะภารกิจ' : 'ไม่ผ่าน'}
                          </span>
                          <span className="text-[#cbd5e1]">
                            ระลอก {m.waveReached}/4 · ความปลอดภัย {Math.round(m.safetyPct)}%
                          </span>
                        </div>
                        <span className="font-mono-num text-sm font-bold text-[#e2ad42]">
                          {Math.round(m.score).toLocaleString()} คะแนน
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
