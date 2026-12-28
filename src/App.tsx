import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { AuthProfileModal } from './components/AuthProfileModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GameStatusModal } from './components/GameStatusModal';
import { HudOverlay } from './components/HudOverlay';
import { InstructionsModal } from './components/InstructionsModal';
import { LeaderboardModal } from './components/LeaderboardModal';
import { TitleOverlay } from './components/TitleOverlay';
import { gameAudio } from './game/audio';
import { BangkokScene } from './game/BangkokScene';
import {
  applyTool,
  canPlaceTool,
  createInitialSnapshot,
  startNextWave,
  stepSimulation,
} from './game/simulation';
import { SimSnapshot, TileState, TOOLS, ToolType } from './game/types';
import { auth, googleProvider, testConnection } from './lib/firebase';
import {
  fetchNationalLeaderboard,
  fetchPlayerLeaderboardStats,
  fetchPlayerMatchHistory,
  fetchPlayerProfile,
  LeaderboardEntry,
  MatchHistoryRecord,
  PlayerProfile,
  savePlayerProfile,
  submitMatchResult,
  THAI_PROVINCES,
} from './lib/leaderboardService';

type OpenModal = 'none' | 'instructions' | 'leaderboard' | 'auth';

function mapPhaseToBodyState(phase: SimSnapshot['phase']): string {
  if (phase === 'title') return 'title';
  if (phase === 'paused') return 'paused';
  if (phase === 'victory' || phase === 'gameover') return 'gameover';
  return 'playing';
}

function cloneSnapshotForUi(s: SimSnapshot): SimSnapshot {
  return {
    ...s,
    stats: { ...s.stats },
  };
}

function BangkokFloodGame() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<BangkokScene | null>(null);

  const initialAutoStart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  const simRef = useRef<SimSnapshot>(createInitialSnapshot(initialAutoStart));
  const activeToolRef = useRef<ToolType>('wall');
  const prevPhaseBeforePauseRef = useRef<'planning' | 'wave'>('planning');
  const lastHudSyncRef = useRef<number>(0);
  const submittedRunRef = useRef<boolean>(false);

  const [hudSnapshot, setHudSnapshot] = useState<SimSnapshot>(() =>
    cloneSnapshotForUi(simRef.current),
  );
  const [activeTool, setActiveTool] = useState<ToolType>('wall');
  const [hoveredTile, setHoveredTile] = useState<TileState | null>(null);
  const [muted, setMuted] = useState<boolean>(false);
  const [dockOpen, setDockOpen] = useState<boolean>(true);
  const [toastText, setToastText] = useState<string | null>(null);
  const toastTimerRef = useRef<number>(0);

  const [openModal, setOpenModal] = useState<OpenModal>('none');
  const openModalRef = useRef<OpenModal>('none');

  // Firebase Auth & Leaderboard state
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [profile, setProfile] = useState<PlayerProfile | null>(null);
  const profileRef = useRef<PlayerProfile | null>(null);

  const [lbEntries, setLbEntries] = useState<LeaderboardEntry[]>([]);
  const [lbLoading, setLbLoading] = useState(false);
  const [playerStats, setPlayerStats] = useState<LeaderboardEntry | null>(null);
  const [matchHistory, setMatchHistory] = useState<MatchHistoryRecord[]>([]);
  const [submitState, setSubmitState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');

  const showToast = useCallback((msg: string, ms = 2400) => {
    setToastText(msg);
    window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastText(null);
    }, ms);
  }, []);

  const syncHudNow = useCallback(() => {
    document.body.dataset.state = mapPhaseToBodyState(simRef.current.phase);
    setHudSnapshot(cloneSnapshotForUi(simRef.current));
    sceneRef.current?.syncFromSnapshot(simRef.current);
  }, []);

  const loadLeaderboard = useCallback(async () => {
    setLbLoading(true);
    try {
      const entries = await fetchNationalLeaderboard();
      setLbEntries(entries);
    } finally {
      setLbLoading(false);
    }
  }, []);

  const loadPlayerData = useCallback(async (uid: string) => {
    try {
      const [stats, hist] = await Promise.all([
        fetchPlayerLeaderboardStats(uid),
        fetchPlayerMatchHistory(uid),
      ]);
      setPlayerStats(stats);
      setMatchHistory(hist);
    } catch (err) {
      console.warn('Could not load player stats:', err);
    }
  }, []);

  const handlePersistCompletedRun = useCallback(
    async (snap: SimSnapshot) => {
      const currentProfile = profileRef.current;
      if (!currentProfile || submittedRunRef.current) return;
      if (snap.phase !== 'victory' && snap.phase !== 'gameover') return;
      submittedRunRef.current = true;
      setSubmitState('saving');
      try {
        await submitMatchResult({
          displayName: currentProfile.displayName,
          province: currentProfile.province,
          score: snap.lastScoreBreakdown?.totalScore ?? snap.score,
          safetyPct: snap.citySafety,
          waveReached: snap.wave,
          victory: snap.phase === 'victory',
          wallsBuilt: snap.stats.wallsBuilt,
          canalsBuilt: snap.stats.canalsBuilt,
          pumpsBuilt: snap.stats.pumpsBuilt,
          basinsBuilt: snap.stats.basinsBuilt,
          budgetRemaining: Math.round(snap.budget),
        });
        setSubmitState('saved');
        await Promise.all([loadLeaderboard(), loadPlayerData(currentProfile.uid)]);
      } catch (err) {
        console.warn('Failed to submit match result:', err);
        setSubmitState('error');
      }
    },
    [loadLeaderboard, loadPlayerData],
  );

  // Sync refs
  useEffect(() => {
    activeToolRef.current = activeTool;
  }, [activeTool]);
  useEffect(() => {
    openModalRef.current = openModal;
  }, [openModal]);
  useEffect(() => {
    profileRef.current = profile;
  }, [profile]);

  // Initial body dataset state & startup Firebase check
  useEffect(() => {
    document.body.dataset.state = mapPhaseToBodyState(simRef.current.phase);
    testConnection();
    loadLeaderboard();

    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setProfile(null);
        setPlayerStats(null);
        setMatchHistory([]);
        setAuthReady(true);
        return;
      }
      try {
        const existing = await fetchPlayerProfile(user.uid);
        if (existing) {
          setProfile(existing);
        } else {
          const fallbackName = (user.displayName || user.email?.split('@')[0] || 'ผู้พิทักษ์กรุง').slice(0, 50);
          const freshProfile: PlayerProfile = {
            uid: user.uid,
            email: user.email || '',
            displayName: fallbackName,
            province: THAI_PROVINCES[0],
          };
          setProfile(freshProfile);
          if (user.emailVerified) {
            await savePlayerProfile(user.uid, freshProfile.email, freshProfile.displayName, freshProfile.province);
          }
        }
        await loadPlayerData(user.uid);
      } catch (err) {
        console.warn('Auth profile bootstrap issue:', err);
      } finally {
        setAuthReady(true);
      }
    });

    return () => {
      unsub();
    };
  }, [loadLeaderboard, loadPlayerData]);

  // Game actions
  const startGame = useCallback(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    submittedRunRef.current = false;
    setSubmitState('idle');
    simRef.current = createInitialSnapshot(true);
    setOpenModal('none');
    sceneRef.current?.resetCamera();
    syncHudNow();
    showToast('ระยะวางแผน: สร้างเขื่อนและระบบระบายน้ำก่อนกด "ปล่อยน้ำระลอก 1"', 3400);
  }, [showToast, syncHudNow]);

  const restartGame = useCallback(() => {
    submittedRunRef.current = false;
    setSubmitState('idle');
    simRef.current = createInitialSnapshot(true);
    setOpenModal('none');
    sceneRef.current?.resetCamera();
    syncHudNow();
    showToast('รีเซ็ตแผนที่กรุงเทพฯ เรียบร้อยแล้ว');
  }, [showToast, syncHudNow]);

  const goToTitle = useCallback(() => {
    simRef.current = createInitialSnapshot(false);
    setOpenModal('none');
    syncHudNow();
  }, [syncHudNow]);

  const togglePause = useCallback(() => {
    const snap = simRef.current;
    if (snap.phase === 'planning' || snap.phase === 'wave') {
      prevPhaseBeforePauseRef.current = snap.phase;
      snap.phase = 'paused';
      syncHudNow();
    } else if (snap.phase === 'paused') {
      snap.phase = prevPhaseBeforePauseRef.current;
      syncHudNow();
    }
  }, [syncHudNow]);

  const triggerWave = useCallback(() => {
    const ok = startNextWave(simRef.current);
    if (ok) {
      gameAudio.playWaveStart();
      if (simRef.current.waveMessage) {
        showToast(simRef.current.waveMessage, 3200);
      }
      syncHudNow();
    }
  }, [showToast, syncHudNow]);

  const toggleSpeed = useCallback(() => {
    simRef.current.speedMultiplier = simRef.current.speedMultiplier === 1 ? 2 : 1;
    syncHudNow();
  }, [syncHudNow]);

  const toggleMute = useCallback(() => {
    const next = gameAudio.toggleMute();
    setMuted(next);
  }, []);

  const handleTileClick = useCallback(
    (x: number, z: number, rightClick: boolean) => {
      const tool: ToolType = rightClick ? 'demolish' : activeToolRef.current;
      const res = applyTool(simRef.current, x, z, tool);
      if (!res.ok) {
        gameAudio.playError();
        if (res.reason) showToast(res.reason, 1800);
        return;
      }
      if (tool === 'demolish') {
        gameAudio.playDemolish();
        showToast(`รื้อถอนแล้ว คืนงบ ฿${res.costDelta}M`, 1400);
      } else {
        gameAudio.playBuild(tool);
      }
      syncHudNow();
    },
    [showToast, syncHudNow],
  );

  // Mount Three.js Bangkok diorama ONCE
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const scene = new BangkokScene(mount, {
      onTileClick: handleTileClick,
      onTileHover: (tile) => setHoveredTile(tile),
      onStep: (dt) => {
        const res = stepSimulation(simRef.current, dt);
        const now = performance.now();
        if (res.waveCleared && !res.victory) {
          gameAudio.playVictory();
          if (simRef.current.waveMessage) {
            showToast(simRef.current.waveMessage, 4200);
          }
          syncHudNow();
          return;
        }
        if (res.victory) {
          gameAudio.playVictory();
          syncHudNow();
          handlePersistCompletedRun(simRef.current);
          return;
        }
        if (res.defeat) {
          gameAudio.playDefeat();
          syncHudNow();
          handlePersistCompletedRun(simRef.current);
          return;
        }
        // Throttle HUD updates during wave (~8Hz max)
        if (simRef.current.phase === 'wave' && now - lastHudSyncRef.current > 125) {
          lastHudSyncRef.current = now;
          setHudSnapshot(cloneSnapshotForUi(simRef.current));
        }
      },
      getSnapshot: () => simRef.current,
      getActiveTool: () => activeToolRef.current,
      canBuildOn: (x, z, tool) => canPlaceTool(simRef.current, x, z, tool).ok,
    });

    sceneRef.current = scene;
    return () => {
      scene.dispose();
      sceneRef.current = null;
    };
  }, [handlePersistCompletedRun, handleTileClick, showToast, syncHudNow]);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;

      if (openModalRef.current !== 'none') {
        if (e.code === 'Escape') {
          setOpenModal('none');
        }
        return;
      }

      const phase = simRef.current.phase;
      if (phase === 'title') {
        if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          startGame();
        }
        return;
      }

      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (phase === 'planning' || phase === 'wave' || phase === 'paused') {
          e.preventDefault();
          togglePause();
        }
        return;
      }

      if (e.code === 'KeyM') {
        toggleMute();
        return;
      }

      if (e.code === 'KeyH') {
        setDockOpen((prev) => !prev);
        return;
      }

      if (e.code === 'KeyR' && (phase === 'planning' || phase === 'wave' || phase === 'paused')) {
        restartGame();
        return;
      }

      if (phase === 'planning' && e.code === 'Space') {
        e.preventDefault();
        triggerWave();
        return;
      }

      // 1-5 build tool hotkeys
      const toolIdx = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'].indexOf(e.code);
      if (toolIdx >= 0 && TOOLS[toolIdx]) {
        setActiveTool(TOOLS[toolIdx].id);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [restartGame, startGame, toggleMute, togglePause, triggerWave]);

  // Auth handlers
  const handleGoogleSignIn = async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const u = cred.user;
      const existing = await fetchPlayerProfile(u.uid);
      if (existing) {
        setProfile(existing);
      } else {
        const displayName = (u.displayName || u.email?.split('@')[0] || 'ผู้พิทักษ์กรุง').slice(0, 50);
        const province = THAI_PROVINCES[0];
        if (u.emailVerified) {
          await savePlayerProfile(u.uid, u.email || '', displayName, province);
        }
        setProfile({ uid: u.uid, email: u.email || '', displayName, province });
      }
      await loadPlayerData(u.uid);
      await loadLeaderboard();
      showToast('เข้าสู่ระบบเรียบร้อยแล้ว');
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError('ไม่สามารถเข้าสู่ระบบด้วย Google ได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setProfile(null);
    setPlayerStats(null);
    setMatchHistory([]);
    setOpenModal('none');
    showToast('ออกจากระบบแล้ว');
  };

  const handleSaveProfile = async (displayName: string, province: string) => {
    const user = auth.currentUser;
    if (!user) return;
    setAuthBusy(true);
    setAuthError(null);
    try {
      await savePlayerProfile(user.uid, user.email || '', displayName, province);
      setProfile({
        uid: user.uid,
        email: user.email || '',
        displayName,
        province,
      });
      await loadLeaderboard();
      showToast('อัปเดตโปรไฟล์เรียบร้อยแล้ว');
    } catch {
      setAuthError('ไม่สามารถบันทึกข้อมูลโปรไฟล์ได้ กรุณาลองใหม่');
    } finally {
      setAuthBusy(false);
    }
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#13202e]">
      {/* Isolated WebGL canvas mount */}
      <div ref={canvasMountRef} className="absolute inset-0 z-0" />

      {/* Title Screen */}
      {hudSnapshot.phase === 'title' && (
        <TitleOverlay
          onStart={startGame}
          onOpenInstructions={() => setOpenModal('instructions')}
          onOpenLeaderboard={() => {
            loadLeaderboard();
            setOpenModal('leaderboard');
          }}
          onOpenAuth={() => setOpenModal('auth')}
          profile={profile}
          authReady={authReady}
        />
      )}

      {/* Playing / Paused HUD */}
      {hudSnapshot.phase !== 'title' && (
        <HudOverlay
          snapshot={hudSnapshot}
          activeTool={activeTool}
          hoveredTile={hoveredTile}
          muted={muted}
          dockOpen={dockOpen}
          toastText={toastText}
          playerName={profile?.displayName ?? null}
          onSelectTool={setActiveTool}
          onStartWave={triggerWave}
          onToggleSpeed={toggleSpeed}
          onToggleMute={toggleMute}
          onTogglePause={togglePause}
          onRestart={restartGame}
          onResetCamera={() => sceneRef.current?.resetCamera()}
          onToggleDock={() => setDockOpen((v) => !v)}
          onOpenInstructions={() => setOpenModal('instructions')}
          onOpenLeaderboard={() => {
            loadLeaderboard();
            if (profile) loadPlayerData(profile.uid);
            setOpenModal('leaderboard');
          }}
          onOpenAuth={() => setOpenModal('auth')}
        />
      )}

      {/* Pause / Victory / Game Over Modal */}
      {(hudSnapshot.phase === 'paused' ||
        hudSnapshot.phase === 'victory' ||
        hudSnapshot.phase === 'gameover') && (
        <GameStatusModal
          snapshot={hudSnapshot}
          isSignedIn={Boolean(profile)}
          submitState={submitState}
          onResume={togglePause}
          onRestart={restartGame}
          onTitle={goToTitle}
          onOpenLeaderboard={() => {
            loadLeaderboard();
            setOpenModal('leaderboard');
          }}
          onOpenAuth={() => setOpenModal('auth')}
        />
      )}

      {/* Instructions / How-to-Play Modal */}
      {openModal === 'instructions' && (
        <InstructionsModal onClose={() => setOpenModal('none')} />
      )}

      {/* National Leaderboard & Personal Stats Modal */}
      {openModal === 'leaderboard' && (
        <LeaderboardModal
          onClose={() => setOpenModal('none')}
          liveEntries={lbEntries}
          playerStats={playerStats}
          history={matchHistory}
          profile={profile}
          loading={lbLoading}
          onRefresh={() => {
            loadLeaderboard();
            if (profile) loadPlayerData(profile.uid);
          }}
          onOpenAuth={() => setOpenModal('auth')}
        />
      )}

      {/* Google Login & Profile Setup Modal */}
      {openModal === 'auth' && (
        <AuthProfileModal
          onClose={() => setOpenModal('none')}
          profile={profile}
          authBusy={authBusy}
          authError={authError}
          onGoogleSignIn={handleGoogleSignIn}
          onSignOut={handleSignOut}
          onSaveProfile={handleSaveProfile}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <BangkokFloodGame />
    </ErrorBoundary>
  );
}
