import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  Compass,
  FastForward,
  Pause,
  Play,
  RotateCcw,
  Trophy,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { SimSnapshot, TileState, TOOLS, ToolType, WAVES } from '../game/types';

interface HudOverlayProps {
  snapshot: SimSnapshot;
  activeTool: ToolType;
  hoveredTile: TileState | null;
  muted: boolean;
  dockOpen: boolean;
  toastText: string | null;
  playerName: string | null;
  onSelectTool: (tool: ToolType) => void;
  onStartWave: () => void;
  onToggleSpeed: () => void;
  onToggleMute: () => void;
  onTogglePause: () => void;
  onRestart: () => void;
  onResetCamera: () => void;
  onToggleDock: () => void;
  onOpenInstructions: () => void;
  onOpenLeaderboard: () => void;
  onOpenAuth: () => void;
}

function renderToolIcon(id: ToolType) {
  switch (id) {
    case 'wall':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
          <path d="M3 19V11L6 8H18L21 11V19H3Z" fill="#d9a441" stroke="#101924" strokeWidth="1.5" />
          <path d="M3 14H21M9 8V19M15 8V19" stroke="#101924" strokeWidth="1.4" />
        </svg>
      );
    case 'canal':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
          <rect x="2" y="6" width="20" height="12" rx="2" fill="#3fa7d6" stroke="#101924" strokeWidth="1.5" />
          <path d="M2 8H22M2 16H22" stroke="#d4cfc6" strokeWidth="2.5" />
          <path d="M6 12C8 10.5 10 10.5 12 12C14 13.5 16 13.5 18 12" fill="none" stroke="#f4f1ea" strokeWidth="1.6" />
        </svg>
      );
    case 'pump':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
          <rect x="4" y="8" width="13" height="11" rx="2" fill="#e06d53" stroke="#101924" strokeWidth="1.5" />
          <path d="M17 11H22V16H17" fill="#6b727a" stroke="#101924" strokeWidth="1.4" />
          <circle cx="10.5" cy="13.5" r="3" fill="#e2ad42" stroke="#101924" strokeWidth="1.4" />
        </svg>
      );
    case 'basin':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
          <rect x="3" y="4" width="18" height="16" rx="4" fill="#49a078" stroke="#101924" strokeWidth="1.5" />
          <ellipse cx="12" cy="12" rx="6" ry="4.5" fill="#2f8ca3" stroke="#101924" strokeWidth="1.2" />
        </svg>
      );
    case 'demolish':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
          <path d="M5 7H19L17.5 20H6.5L5 7Z" fill="#9ba8b4" stroke="#101924" strokeWidth="1.5" />
          <path d="M9 4H15V7H9V4ZM10 11V16M14 11V16" stroke="#101924" strokeWidth="1.5" />
        </svg>
      );
  }
}

export function HudOverlay({
  snapshot,
  activeTool,
  hoveredTile,
  muted,
  dockOpen,
  toastText,
  playerName,
  onSelectTool,
  onStartWave,
  onToggleSpeed,
  onToggleMute,
  onTogglePause,
  onRestart,
  onResetCamera,
  onToggleDock,
  onOpenInstructions,
  onOpenLeaderboard,
  onOpenAuth,
}: HudOverlayProps) {
  const currentWaveCfg = WAVES[Math.min(snapshot.wave - 1, WAVES.length - 1)];
  const wavePct = Math.min(100, (snapshot.waveElapsed / Math.max(1, snapshot.waveDuration)) * 100);
  const safetyColor =
    snapshot.citySafety >= 65 ? '#5ec287' : snapshot.citySafety >= 35 ? '#e2ad42' : '#e06d53';

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-3 sm:p-4">
      {/* Top perimeter row: left core telemetry cluster + right square utility icons */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div
          className="pointer-events-auto flex flex-wrap items-center gap-4 rounded-xl border border-[#e2ad42]/28 bg-[#101924]/92 px-4 py-2.5 shadow-xl sm:gap-5"
          aria-label="สถานะเกม"
        >
          <div>
            <div className="text-[11px] font-medium text-[#9fb1c4]">คะแนน</div>
            <div className="font-mono-num text-xl font-bold leading-tight text-[#f4f1ea]" data-testid="hud-score">
              {Math.round(snapshot.score).toLocaleString()}
            </div>
          </div>

          <div className="h-7 w-px bg-white/10" aria-hidden="true" />

          <div>
            <div className="text-[11px] font-medium text-[#9fb1c4]">งบประมาณ</div>
            <div className="font-mono-num text-xl font-bold leading-tight text-[#e2ad42]" data-testid="hud-budget">
              ฿{Math.round(snapshot.budget)}M
            </div>
          </div>

          <div className="h-7 w-px bg-white/10" aria-hidden="true" />

          <div>
            <div className="text-[11px] font-medium text-[#9fb1c4]">ความปลอดภัยเมือง</div>
            <div className="flex items-center gap-2">
              <span
                className="font-mono-num text-xl font-bold leading-tight"
                style={{ color: safetyColor }}
                data-testid="hud-safety"
              >
                {Math.round(snapshot.citySafety)}%
              </span>
              <div className="hidden h-2 w-16 overflow-hidden rounded-full bg-white/15 sm:block">
                <div
                  className="h-full transition-all duration-150"
                  style={{ width: `${snapshot.citySafety}%`, backgroundColor: safetyColor }}
                />
              </div>
            </div>
          </div>

          <div className="hidden h-7 w-px bg-white/10 md:block" aria-hidden="true" />

          <div className="hidden md:block">
            <div className="text-[11px] font-medium text-[#9fb1c4]">
              ระลอก {snapshot.wave}/{snapshot.maxWaves} · {currentWaveCfg.name}
            </div>
            <div className="flex items-center gap-2.5 text-sm font-semibold text-[#f4f1ea]">
              <span className="font-mono-num text-[#74c6e3]">
                เจ้าพระยา {snapshot.riverLevel.toFixed(2)} ม.
              </span>
              <span className="text-xs font-normal text-[#cbd5e1]">
                แลนด์มาร์ก {snapshot.landmarksSafe}/{snapshot.landmarksTotal}
              </span>
            </div>
          </div>
        </div>

        {/* Right utility buttons */}
        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenAuth();
            }}
            aria-label="บัญชีผู้เล่นและสถิติ"
            title={playerName ? `บัญชี: ${playerName}` : 'เข้าสู่ระบบ'}
            className="flex h-10 items-center gap-1.5 rounded-lg border border-white/15 bg-[#101924]/92 px-3 text-xs font-medium text-[#f4f1ea] transition-colors hover:border-[#e2ad42]/70"
          >
            <User className="h-4 w-4 text-[#e2ad42]" />
            <span className="hidden max-w-[96px] truncate sm:inline">
              {playerName || 'เข้าสู่ระบบ'}
            </span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenLeaderboard();
            }}
            aria-label="กระดานผู้นำระดับประเทศ"
            title="กระดานผู้นำระดับประเทศ"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-[#101924]/92 text-[#f4f1ea] transition-colors hover:border-[#e2ad42]/70"
          >
            <Trophy className="h-4 w-4 text-[#e2ad42]" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenInstructions();
            }}
            aria-label="คำชี้แจงการเล่น"
            title="คำชี้แจงการเล่น"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-[#101924]/92 text-[#f4f1ea] transition-colors hover:border-[#e2ad42]/70"
          >
            <BookOpen className="h-4 w-4 text-[#e2ad42]" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onResetCamera();
            }}
            aria-label="รีเซ็ตมุมกล้อง"
            title="รีเซ็ตมุมกล้อง"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-[#101924]/92 text-[#f4f1ea] transition-colors hover:border-[#e2ad42]/70"
          >
            <Compass className="h-4 w-4" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={muted ? 'เปิดเสียง' : 'ปิดเสียง'}
            title={muted ? 'เปิดเสียง [M]' : 'ปิดเสียง [M]'}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-[#101924]/92 text-[#f4f1ea] transition-colors hover:border-[#e2ad42]/70"
          >
            {muted ? <VolumeX className="h-4 w-4 text-[#e06d53]" /> : <Volume2 className="h-4 w-4" />}
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onRestart();
            }}
            aria-label="เริ่มเกมใหม่"
            title="เริ่มเกมใหม่ [R]"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-[#101924]/92 text-[#f4f1ea] transition-colors hover:border-[#e2ad42]/70"
          >
            <RotateCcw className="h-4 w-4" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onTogglePause();
            }}
            aria-label="หยุดเกมชั่วคราว"
            title="หยุดเกม [P]"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-[#101924]/92 text-[#f4f1ea] transition-colors hover:border-[#e2ad42]/70"
          >
            <Pause className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Transient feedback banner (no clutter when empty) */}
      {(toastText || hoveredTile) && (
        <div className="flex flex-col items-center gap-1.5">
          {toastText && (
            <div className="rounded-lg border border-[#e2ad42]/45 bg-[#101924]/92 px-4 py-1.5 text-sm font-medium text-[#f4f1ea] shadow-lg">
              {toastText}
            </div>
          )}
          {hoveredTile && dockOpen && (
            <div className="rounded-md bg-[#101924]/85 px-3 py-1 text-xs text-[#d8e1eb]">
              <span>{hoveredTile.district}</span>
              <span className="mx-1.5 text-white/30">·</span>
              <span className="font-mono-num">สูง {hoveredTile.elevation.toFixed(2)}ม.</span>
              <span className="mx-1.5 text-white/30">·</span>
              <span className="font-mono-num text-[#74c6e3]">
                น้ำ {hoveredTile.water.toFixed(2)}ม.
              </span>
              {hoveredTile.structure !== 'none' && (
                <>
                  <span className="mx-1.5 text-white/30">·</span>
                  <span className="text-[#e2ad42]">
                    {TOOLS.find((t) => t.id === hoveredTile.structure)?.label}
                  </span>
                </>
              )}
            </div>
          )}
        </div>
      )}

      {/* Unified collapsible bottom engineering dock */}
      <div className="flex flex-col items-center">
        <button
          type="button"
          onClick={onToggleDock}
          className="pointer-events-auto mb-1 flex items-center gap-1 rounded-t-lg border border-b-0 border-white/15 bg-[#101924]/92 px-3 py-1 text-[11px] font-medium text-[#cbd5e1] transition-colors hover:text-[#e2ad42]"
          aria-expanded={dockOpen}
        >
          {dockOpen ? (
            <>
              <ChevronDown className="h-3.5 w-3.5" />
              <span>ซ่อนแผงก่อสร้าง</span>
            </>
          ) : (
            <>
              <ChevronUp className="h-3.5 w-3.5" />
              <span>แสดงแผงก่อสร้าง</span>
            </>
          )}
        </button>

        {dockOpen && (
          <div className="pointer-events-auto flex w-full max-w-[960px] flex-col gap-2 rounded-xl border border-[#e2ad42]/30 bg-[#101924]/94 p-2 shadow-2xl sm:flex-row sm:items-center sm:justify-between">
            {/* Tool buttons */}
            <div className="grid grid-cols-5 gap-1.5 sm:flex sm:items-center">
              {TOOLS.map((tool) => {
                const selected = activeTool === tool.id;
                const affordable = tool.cost === 0 || snapshot.budget >= tool.cost;
                return (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => onSelectTool(tool.id)}
                    title={`${tool.label} — ${tool.shortRole}`}
                    aria-pressed={selected}
                    className={`flex flex-col items-center rounded-lg border px-2 py-2 text-center transition-colors sm:min-w-[104px] sm:items-start sm:px-3 ${
                      selected
                        ? 'border-[#e2ad42] bg-[#1e2e42] text-[#f4f1ea]'
                        : 'border-white/10 bg-[#15202e]/85 text-[#cbd5e1] hover:border-white/25'
                    } ${!affordable && !selected ? 'opacity-55' : ''}`}
                  >
                    <div className="flex w-full items-center justify-center gap-1.5 sm:justify-between">
                      {renderToolIcon(tool.id)}
                      <span className="hidden font-mono-num text-[10px] text-[#9fb1c4] sm:inline">
                        [{tool.key}]
                      </span>
                    </div>
                    <span className="mt-1 whitespace-nowrap text-[11px] font-semibold leading-tight sm:hidden">
                      {tool.id === 'wall'
                        ? 'เขื่อน'
                        : tool.id === 'canal'
                          ? 'คลอง'
                          : tool.id === 'pump'
                            ? 'สูบน้ำ'
                            : tool.id === 'basin'
                              ? 'แก้มลิง'
                              : 'รื้อ'}
                    </span>
                    <span className="mt-1 hidden whitespace-nowrap text-xs font-semibold leading-tight sm:inline">
                      {tool.label}
                    </span>
                    <span className="font-mono-num text-[10px] text-[#e2ad42]">
                      {tool.cost > 0 ? `฿${tool.cost}M` : 'คืน 60%'}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Wave trigger or live progress */}
            <div className="flex items-center justify-end gap-2 sm:pl-2">
              {snapshot.phase === 'planning' ? (
                <button
                  type="button"
                  onClick={onStartWave}
                  data-testid="start-wave-btn"
                  className="flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#e2ad42] px-5 py-3 font-display text-sm font-semibold text-[#101924] transition-colors hover:bg-[#f0bf5d] sm:flex-none"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>ปล่อยน้ำระลอก {snapshot.wave}</span>
                </button>
              ) : (
                <div className="flex flex-1 items-center gap-2 sm:flex-none">
                  <div className="min-w-[126px] rounded-lg border border-white/10 bg-[#15202e] px-3 py-2">
                    <div className="flex items-center justify-between text-[11px] text-[#cbd5e1]">
                      <span>มรสุมระลอก {snapshot.wave}</span>
                      <span className="font-mono-num text-[#74c6e3]">
                        {Math.max(0, Math.ceil(snapshot.waveDuration - snapshot.waveElapsed))} วิ
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/15">
                      <div
                        className="h-full bg-[#46a6c9] transition-all duration-150"
                        style={{ width: `${wavePct}%` }}
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onToggleSpeed}
                    aria-label="สลับความเร็วเกม"
                    className={`flex h-11 items-center gap-1 rounded-lg border px-3 font-mono-num text-xs font-bold transition-colors ${
                      snapshot.speedMultiplier === 2
                        ? 'border-[#e2ad42] bg-[#e2ad42] text-[#101924]'
                        : 'border-white/15 bg-[#15202e] text-[#f4f1ea] hover:border-[#e2ad42]/60'
                    }`}
                  >
                    <FastForward className="h-3.5 w-3.5" />
                    <span>{snapshot.speedMultiplier}x</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
