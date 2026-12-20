import React, { useEffect, useRef, useState, useCallback } from 'react';
import Phaser from 'phaser';
import { CombatScene, type TouchInputVector } from '../game/CombatScene';
import { CalculatorChassis } from './CalculatorDevice';
import { CoopHeartIcon, PixelCrownIcon, PixelHeartIcon } from './PixelIcons';
import { soundEngine } from '../audio/soundEngine';
import { getSkillById } from '../rpg/skills';
import { getRarityMeta } from '../rpg/rarities';
import { CONSUMABLES_BY_ID } from '../rpg/items';
import type {
  AppPhase,
  BattleConfig,
  BattleResult,
  BattleTelemetry,
  GameSessionParticipant,
  GameSettings,
} from '../types/game';

interface BattleStageProps {
  phase: Extract<AppPhase, 'fracturing' | 'combat' | 'outcome' | 'reforming'>;
  config: BattleConfig;
  rawExpression: string;
  settings: GameSettings;
  outcome: BattleResult | null;
  localUserId?: string;
  coopParticipants?: GameSessionParticipant[];
  onRegisterScene?: (scene: CombatScene | null) => void;
  onCoopHeartMove?: (x: number, y: number, hp: number, alive: boolean) => void;
  onCoopStateChange?: (hp: number, alive: boolean, survivalMs: number, attacksDodged: number) => void;
  onCoopBossDamage?: (damage: number) => void;
  onFractureReady: () => void;
  onBattleComplete: (result: BattleResult) => void;
  onRetry: () => void;
  onReturnToCalculator: () => void;
}

function formatBindLabel(code: string): string {
  return (code || '')
    .replace('Digit', '')
    .replace('Key', '')
    .replace('Arrow', '↑')
    .replace('Space', 'ESP');
}

type FractureStep =
  | 'result_hold'
  | 'first_fracture'
  | 'separating'
  | 'arena_reveal'
  | 'heart_emerge'
  | 'your_move';

// Clean geometric fracture paths centered around x=180 on a 360x480 overlay
const GEOMETRIC_CRACKS: Array<{
  d: string;
  len: number;
  width: number;
  delay: number;
  dur: number;
  color: string;
}> = [
  // Primary hairline vertical fracture down the exact center
  { d: 'M180 8 L180 472', len: 470, width: 1.6, delay: 0, dur: 260, color: '#f4f4f2' },
  // Clean geometric screen-shatter branches radiating toward edges (varied lengths)
  { d: 'M180 118 L152 104 L116 112 L78 96', len: 120, width: 1.25, delay: 90, dur: 250, color: '#f4f4f2' },
  { d: 'M180 144 L212 128 L258 134 L296 118', len: 135, width: 1.2, delay: 120, dur: 260, color: '#e4e4e0' },
  { d: 'M180 226 L138 242 L94 236 L44 260', len: 155, width: 1.3, delay: 140, dur: 280, color: '#f4f4f2' },
  { d: 'M180 264 L224 278 L272 268 L322 290', len: 160, width: 1.25, delay: 165, dur: 270, color: '#f4f4f2' },
  { d: 'M180 346 L146 364 L108 360 L72 384', len: 125, width: 1.1, delay: 200, dur: 250, color: '#b8b8be' },
  { d: 'M180 378 L216 394 L256 388 L286 408', len: 120, width: 1.1, delay: 220, dur: 240, color: '#b8b8be' },
  // Fine secondary geometric sub-branches
  { d: 'M152 104 L140 78', len: 36, width: 0.9, delay: 210, dur: 160, color: '#9a9aa2' },
  { d: 'M224 278 L242 308', len: 42, width: 0.9, delay: 250, dur: 160, color: '#9a9aa2' },
];

// Minimal pixel fragments released briefly during separation
const SPLIT_SHARDS: Array<{ top: string; sx: string; sy: string; sr: string; size: number }> = [
  { top: '20%', sx: '-34px', sy: '-22px', sr: '-35deg', size: 4 },
  { top: '28%', sx: '36px', sy: '-16px', sr: '42deg', size: 3 },
  { top: '42%', sx: '-44px', sy: '8px', sr: '-50deg', size: 5 },
  { top: '50%', sx: '42px', sy: '14px', sr: '28deg', size: 4 },
  { top: '62%', sx: '-28px', sy: '24px', sr: '-24deg', size: 3 },
  { top: '72%', sx: '32px', sy: '28px', sr: '48deg', size: 4 },
  { top: '82%', sx: '-22px', sy: '18px', sr: '-40deg', size: 3 },
  { top: '36%', sx: '24px', sy: '-28px', sr: '60deg', size: 3 },
];

export const BattleStage: React.FC<BattleStageProps> = ({
  phase,
  config,
  rawExpression,
  settings,
  outcome,
  localUserId,
  coopParticipants,
  onRegisterScene,
  onCoopHeartMove,
  onCoopStateChange,
  onCoopBossDamage,
  onFractureReady,
  onBattleComplete,
  onRetry,
  onReturnToCalculator,
}) => {
  const phaserHostRef = useRef<HTMLDivElement | null>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const sceneRef = useRef<CombatScene | null>(null);
  const touchVectorRef = useRef<TouchInputVector>({ x: 0, y: 0 });
  const padRef = useRef<HTMLDivElement | null>(null);

  const [fractureStep, setFractureStep] = useState<FractureStep>('result_hold');
  const [padThumb, setPadThumb] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const initialEnemyHp = config.rpg?.enemy.maxHp ?? 60;
  const initialMaxHp = config.rpg?.playerStats.maxHp ?? config.maxHp;
  const [telemetry, setTelemetry] = useState<BattleTelemetry>({
    hp: initialMaxHp,
    maxHp: initialMaxHp,
    shieldHp: 0,
    enemyHp: initialEnemyHp,
    enemyMaxHp: initialEnemyHp,
    enemyName: config.rpg?.enemy.name ?? 'LA MANO DEL RESULTADO',
    enemyTitle: config.rpg?.enemy.title ?? config.difficulty.rankTitle,
    enemyLevel: config.difficulty.level,
    enemyIsBoss: config.rpg?.enemy.isBoss ?? false,
    enemyPhase: 1,
    enemyPhaseCount: config.rpg?.enemy.phaseCount ?? 1,
    elapsedMs: 0,
    durationMs: config.difficulty.durationMs,
    attacksDodged: 0,
    damageDealt: 0,
    damageTaken: 0,
    healingDone: 0,
    skillsCast: 0,
    criticalHits: 0,
    highestHit: 0,
    consumableRemaining: config.rpg?.consumableCount ?? 0,
    skillSlots: (config.rpg?.equippedSkills ?? ['binary_slash', null, null, null]).map(
      (skillId, slotIndex) => ({
        slotIndex,
        skillId,
        level: skillId ? config.rpg?.skillLevels[skillId] ?? 1 : 1,
        cooldownRemainingMs: 0,
        cooldownTotalMs: 1000,
        charging: false,
      })
    ),
    activeEffects: [],
    currentAttackLabel: 'EN POSICIÓN',
    bossStateText: config.rpg?.enemy.taunts[0] ?? 'LA MANO DEL RESULTADO te observa.',
  });

  // Sequential 6-phase cinematic choreography for calculator fracture
  useEffect(() => {
    if (phase !== 'fracturing') return;

    setFractureStep('result_hold');
    const reduce = settings.visual.reduceMotion;

    const schedule = reduce
      ? {
          firstFracture: 60,
          separating: 140,
          arenaReveal: 220,
          heartEmerge: 300,
          yourMove: 380,
          combatStart: 480,
        }
      : {
          firstFracture: 360,
          separating: 940,
          arenaReveal: 1560,
          heartEmerge: 2000,
          yourMove: 2380,
          combatStart: 3000,
        };

    const timers: number[] = [];

    timers.push(
      window.setTimeout(() => {
        setFractureStep('first_fracture');
      }, schedule.firstFracture)
    );

    timers.push(
      window.setTimeout(() => {
        setFractureStep('separating');
        soundEngine.playFractureSplit();
      }, schedule.separating)
    );

    timers.push(
      window.setTimeout(() => {
        setFractureStep('arena_reveal');
      }, schedule.arenaReveal)
    );

    timers.push(
      window.setTimeout(() => {
        setFractureStep('heart_emerge');
        soundEngine.playHeartSpawn();
      }, schedule.heartEmerge)
    );

    timers.push(
      window.setTimeout(() => {
        setFractureStep('your_move');
      }, schedule.yourMove)
    );

    timers.push(
      window.setTimeout(() => {
        soundEngine.setMusic('combat', config.difficulty.level);
        onFractureReady();
      }, schedule.combatStart)
    );

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [phase, settings.visual.reduceMotion, config.difficulty.level, onFractureReady]);

  // Mount Phaser CombatScene when combat begins
  useEffect(() => {
    if (phase !== 'combat' || !phaserHostRef.current) return;

    if (gameRef.current) {
      gameRef.current.destroy(true);
      gameRef.current = null;
      sceneRef.current = null;
    }

    const scene = new CombatScene({
      config,
      keyBindings: settings.gameplay.keyBindings,
      screenShakeEnabled: settings.visual.screenShake,
      reduceMotion: settings.visual.reduceMotion,
      getTouchVector: () => touchVectorRef.current,
      onTelemetry: (t) => setTelemetry(t),
      onCoopHeartMove,
      onCoopStateChange,
      onCoopBossDamage,
      onBattleComplete: (res) => {
        soundEngine.setMusic('ambient');
        onBattleComplete(res);
      },
    });
    sceneRef.current = scene;
    onRegisterScene?.(scene);

    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: phaserHostRef.current,
      width: 500,
      height: 430,
      pixelArt: true,
      antialias: false,
      backgroundColor: '#050506',
      physics: {
        default: 'arcade',
        arcade: {
          debug: false,
        },
      },
      scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
      },
      scene: [scene],
    });
    gameRef.current = game;

    return () => {
      onRegisterScene?.(null);
      game.destroy(true);
      gameRef.current = null;
      sceneRef.current = null;
    };
    // Intentionally recreate Phaser scene only on new combat start / retry
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, config]);

  // Keep CombatScene synchronized with updated remote teammates' states
  useEffect(() => {
    if (coopParticipants && sceneRef.current) {
      sceneRef.current.syncCoopParticipants(coopParticipants);
    }
  }, [coopParticipants]);

  // Live-update settings inside active CombatScene
  useEffect(() => {
    sceneRef.current?.updateVisualPrefs(
      settings.visual.screenShake,
      settings.visual.reduceMotion,
      settings.gameplay.keyBindings
    );
  }, [settings.visual.screenShake, settings.visual.reduceMotion, settings.gameplay.keyBindings]);

  // Touch virtual joystick handlers for mobile/tablet
  const updateTouchFromPointer = useCallback((clientX: number, clientY: number) => {
    const pad = padRef.current;
    if (!pad) return;
    const rect = pad.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxRadius = rect.width * 0.36;

    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clampedDist = Math.min(dist, maxRadius);
    const angle = Math.atan2(dy, dx);

    const nx = dist > 4 ? (Math.cos(angle) * clampedDist) / maxRadius : 0;
    const ny = dist > 4 ? (Math.sin(angle) * clampedDist) / maxRadius : 0;

    touchVectorRef.current = { x: nx, y: ny };
    setPadThumb({ x: nx * maxRadius, y: ny * maxRadius });
  }, []);

  const resetTouch = useCallback(() => {
    touchVectorRef.current = { x: 0, y: 0 };
    setPadThumb({ x: 0, y: 0 });
  }, []);

  const hasSplitOccurred =
    phase === 'combat' ||
    phase === 'outcome' ||
    (phase === 'fracturing' &&
      (fractureStep === 'separating' ||
        fractureStep === 'arena_reveal' ||
        fractureStep === 'heart_emerge' ||
        fractureStep === 'your_move'));

  const showArenaRevealStage =
    phase === 'fracturing' &&
    (fractureStep === 'arena_reveal' ||
      fractureStep === 'heart_emerge' ||
      fractureStep === 'your_move');

  const showEmergedHeart =
    phase === 'fracturing' &&
    (fractureStep === 'heart_emerge' || fractureStep === 'your_move');

  const isReforming = phase === 'reforming';
  const isFirstFracture = phase === 'fracturing' && fractureStep === 'first_fracture';
  const isSeparatingNow = phase === 'fracturing' && fractureStep === 'separating';

  const isCoop = Boolean(config.coopSessionId && coopParticipants && coopParticipants.length > 0);
  const localParticipant = isCoop
    ? coopParticipants?.find((p) => p.user_id === localUserId) ?? null
    : null;
  const isLocalSpectator =
    isCoop && phase === 'combat' && (telemetry.hp <= 0 || localParticipant?.alive === false);

  const hpPct = Math.max(0, Math.min(100, (telemetry.hp / Math.max(1, telemetry.maxHp)) * 100));
  const enemyHpPct = Math.max(
    0,
    Math.min(100, (telemetry.enemyHp / Math.max(1, telemetry.enemyMaxHp)) * 100)
  );
  const elapsedSec = Math.floor(telemetry.elapsedMs / 1000);
  const skillBindCodes = [
    settings.gameplay.keyBindings.skill1,
    settings.gameplay.keyBindings.skill2,
    settings.gameplay.keyBindings.skill3,
    settings.gameplay.keyBindings.skill4,
  ];
  const equippedConsumable = config.rpg?.consumableId
    ? CONSUMABLES_BY_ID[config.rpg.consumableId] ?? null
    : null;

  return (
    <div className="relative w-full min-h-[calc(100dvh-72px)] flex flex-col items-center justify-center px-5 sm:px-3 py-4 overflow-hidden">
      {/* Main Split Choreography Stage */}
      <div className="relative w-full max-w-[1180px] flex items-center justify-center min-h-[480px] sm:min-h-[540px]">
        {/* LEFT SPLIT HALF OF THE CALCULATOR */}
        <div
          aria-hidden="true"
          className={`pointer-events-none transition-[transform,opacity,filter] duration-[660ms] ease-[cubic-bezier(0.28,0,0.2,1)] ${
            hasSplitOccurred
              ? 'z-0 md:z-20 -translate-x-[176px] sm:-translate-x-[252px] md:-translate-x-[295px] lg:-translate-x-[345px] xl:-translate-x-[390px] scale-[0.68] sm:scale-[0.76] md:scale-[0.82] lg:scale-90 xl:scale-95 -rotate-2 lg:-rotate-3 opacity-45 md:opacity-70 lg:opacity-90 drop-shadow-[0_18px_28px_rgba(0,0,0,0.95)]'
              : isReforming
              ? 'z-20 translate-x-0 scale-100 rotate-0 opacity-100'
              : 'z-20 translate-x-0 scale-100 rotate-0 opacity-100'
          }`}
          style={{
            position: 'absolute',
            clipPath: 'inset(0 50% 0 0)',
          }}
        >
          <CalculatorChassis
            expression={rawExpression}
            resultPreview={config.formattedResult}
            errorText={null}
            difficultyLabel={`NV.${config.difficulty.level}`}
            isHighMagnitude={config.difficulty.level >= 101}
            interactive={false}
            activeKey={null}
            resultAnimated={phase === 'fracturing' && fractureStep === 'result_hold'}
            distorting={isFirstFracture && !settings.visual.reduceMotion}
            onButtonPress={() => {}}
          />
        </div>

        {/* RIGHT SPLIT HALF OF THE CALCULATOR */}
        <div
          aria-hidden="true"
          className={`pointer-events-none transition-[transform,opacity,filter] duration-[660ms] ease-[cubic-bezier(0.28,0,0.2,1)] ${
            hasSplitOccurred
              ? 'z-0 md:z-20 translate-x-[176px] sm:translate-x-[252px] md:translate-x-[295px] lg:translate-x-[345px] xl:translate-x-[390px] scale-[0.68] sm:scale-[0.76] md:scale-[0.82] lg:scale-90 xl:scale-95 rotate-2 lg:rotate-3 opacity-45 md:opacity-70 lg:opacity-90 drop-shadow-[0_18px_28px_rgba(0,0,0,0.95)]'
              : isReforming
              ? 'z-20 translate-x-0 scale-100 rotate-0 opacity-100'
              : 'z-20 translate-x-0 scale-100 rotate-0 opacity-100'
          }`}
          style={{
            position: 'absolute',
            clipPath: 'inset(0 0 0 50%)',
          }}
        >
          <CalculatorChassis
            expression={rawExpression}
            resultPreview={config.formattedResult}
            errorText={null}
            difficultyLabel={`NV.${config.difficulty.level}`}
            isHighMagnitude={config.difficulty.level >= 101}
            interactive={false}
            activeKey={null}
            resultAnimated={phase === 'fracturing' && fractureStep === 'result_hold'}
            distorting={isFirstFracture && !settings.visual.reduceMotion}
            onButtonPress={() => {}}
          />
        </div>

        {/* FASE 2: ULTRA-THIN WHITE CENTER LINE + CLEAN GEOMETRIC SCREEN FRACTURES */}
        {isFirstFracture && (
          <div className="pointer-events-none absolute z-30 flex items-center justify-center">
            <svg
              width="360"
              height="480"
              viewBox="0 0 360 480"
              className="w-[314px] sm:w-[356px] h-auto"
            >
              {GEOMETRIC_CRACKS.map((crack, idx) => (
                <path
                  key={idx}
                  d={crack.d}
                  stroke={crack.color}
                  strokeWidth={crack.width}
                  strokeLinecap="square"
                  fill="none"
                  className="animate-crack-draw"
                  style={
                    {
                      '--crack-len': crack.len,
                      '--crack-dur': `${crack.dur}ms`,
                      '--crack-delay': `${crack.delay}ms`,
                    } as React.CSSProperties
                  }
                />
              ))}
            </svg>
          </div>
        )}

        {/* FASE 3: SUBTLE MONOCHROME FLASH + TINY FAST-FADING PIXEL SHARDS */}
        {isSeparatingNow && !settings.visual.reduceMotion && (
          <>
            <div className="pointer-events-none fixed inset-0 bg-[#f4f4f2] z-40 animate-subtle-flash" />
            <div className="pointer-events-none absolute z-30 h-[430px] w-1 flex items-center justify-center">
              {SPLIT_SHARDS.map((shard, idx) => (
                <span
                  key={idx}
                  className="absolute bg-[#f4f4f2] animate-shard-fly"
                  style={
                    {
                      top: shard.top,
                      width: `${shard.size}px`,
                      height: `${shard.size}px`,
                      '--sx': shard.sx,
                      '--sy': shard.sy,
                      '--sr': shard.sr,
                    } as React.CSSProperties
                  }
                />
              ))}
            </div>
          </>
        )}

        {/* FASES 4, 5 & 6: ARENA STROKE DRAW, HEART EMERGE & "YOUR MOVE." */}
        {showArenaRevealStage && (
          <div className="relative z-10 w-full max-w-[500px] flex flex-col items-center">
            <div className="relative w-full aspect-[500/430] max-h-[62dvh] bg-[#050506] overflow-hidden flex items-center justify-center">
              {/* Top Result Sigil aligning with CombatScene (y=54) */}
              <div
                className="pointer-events-none absolute left-0 right-0 text-center font-display text-sm sm:text-base text-[#f4f4f2]/85 transition-opacity duration-300"
                style={{ top: '10%' }}
              >
                = {config.formattedResult}
              </div>

              {/* SVG Crisp White Arena Stroke Draw matching Phaser arenaX=50, arenaY=112, arenaW=400, arenaH=294 */}
              <svg
                viewBox="0 0 500 430"
                className="w-full h-full"
                aria-hidden="true"
              >
                <rect
                  x="50"
                  y="112"
                  width="400"
                  height="294"
                  fill="#030304"
                  stroke="#f4f4f2"
                  strokeWidth="2"
                  className="animate-arena-draw"
                />
                {/* Crisp 4px corner pixel anchors */}
                <rect x="48" y="110" width="4" height="4" fill="#f4f4f2" />
                <rect x="448" y="110" width="4" height="4" fill="#f4f4f2" />
                <rect x="48" y="404" width="4" height="4" fill="#f4f4f2" />
                <rect x="448" y="404" width="4" height="4" fill="#f4f4f2" />
              </svg>

              {/* FASE 5: Crimson Pixel Heart emerging from dark silhouette at exact center (250, 259 -> 50%, 60.23%) */}
              {showEmergedHeart && (
                <div
                  className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 animate-heart-emerge"
                  style={{ left: '50%', top: '60.23%' }}
                >
                  <PixelHeartIcon size={18} />
                </div>
              )}

              {/* FASE 6: "YOUR MOVE." crisp typographic prompt */}
              {fractureStep === 'your_move' && (
                <div
                  className="pointer-events-none absolute left-0 right-0 text-center font-pixel text-xs sm:text-sm text-[#f4f4f2] animate-your-move"
                  style={{ top: '42%' }}
                >
                  YOUR MOVE.
                </div>
              )}
            </div>
          </div>
        )}

        {/* CENTER BATTLE ARENA + RPG HUD */}
        {(phase === 'combat' || phase === 'outcome') && (
          <div className="relative z-10 w-full max-w-[520px] flex flex-col items-center">
            {/* Enemy Name, Level, Phase & Boss HP Bar */}
            <div className="w-full px-3 py-2 mb-2 bg-[#0d0d10] border border-[#2c2c34]">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <div className="min-w-0 flex items-center gap-2">
                  {telemetry.enemyIsBoss && (
                    <span className="px-1.5 py-0.5 bg-[#c82832] text-[#f4f4f2] font-pixel text-[8px] shrink-0">
                      JEFE
                    </span>
                  )}
                  <span className="font-pixel text-[10px] sm:text-[11px] text-[#f4f4f2] truncate">
                    {telemetry.enemyName}
                  </span>
                  <span className="font-display text-[10px] text-[#9a9aa2] shrink-0">
                    NV.{telemetry.enemyLevel}
                  </span>
                  {telemetry.enemyPhaseCount > 1 && (
                    <span className="px-1.5 py-0.5 border border-[#4a4a55] bg-[#141418] font-display text-[9px] text-[#f59e0b] shrink-0">
                      F{telemetry.enemyPhase}/{telemetry.enemyPhaseCount}
                    </span>
                  )}
                </div>

                <div className="text-right shrink-0 flex items-center gap-2">
                  <span className="font-mono-rpg text-[10px] text-[#9a9aa2] tabular-nums">
                    {config.expression} = <strong className="text-[#f4f4f2]">{config.formattedResult}</strong>
                  </span>
                  <span className="font-pixel text-[10px] text-[#787882] tabular-nums">
                    {elapsedSec}s
                  </span>
                </div>
              </div>

              {/* Enemy HP Bar */}
              <div className="flex items-center gap-2">
                <div className="flex-1 h-2.5 bg-[#121216] border border-[#3a3a44] relative overflow-hidden">
                  <div
                    className="h-full transition-all duration-150"
                    style={{
                      width: `${enemyHpPct}%`,
                      backgroundColor: telemetry.enemyIsBoss ? '#f59e0b' : '#f4f4f2',
                    }}
                  />
                </div>
                <span className="font-mono-rpg text-[10px] font-semibold text-[#f4f4f2] tabular-nums shrink-0">
                  {telemetry.enemyHp}/{telemetry.enemyMaxHp} HP
                </span>
              </div>

              {/* Active Effects Strip */}
              {telemetry.activeEffects.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-1.5">
                  {telemetry.activeEffects.map((ef, idx) => (
                    <span
                      key={`${ef.type}-${ef.target}-${idx}`}
                      className={`px-1.5 py-0.5 text-[9px] font-display border ${
                        ef.target === 'player'
                          ? 'border-[#38bdf8] bg-[#0b1722] text-[#38bdf8]'
                          : ef.type === 'poison'
                          ? 'border-[#4ade80] bg-[#0c1912] text-[#4ade80]'
                          : ef.type === 'burn'
                          ? 'border-[#fb923c] bg-[#21120a] text-[#fb923c]'
                          : 'border-[#9a9aa2] bg-[#141418] text-[#9a9aa2]'
                      }`}
                    >
                      {ef.type === 'shield'
                        ? `ESCUDO ${ef.potency}`
                        : ef.type === 'fury'
                        ? `FURIA +${ef.potency}%`
                        : ef.type === 'regen'
                        ? `REGEN +${ef.potency}`
                        : ef.type === 'poison'
                        ? `VENENO (${Math.ceil(ef.remainingMs / 1000)}s)`
                        : ef.type === 'burn'
                        ? `QUEMADURA (${Math.ceil(ef.remainingMs / 1000)}s)`
                        : `LENTO`}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Co-op Party HUD Strip (Leader always first with Crimson Heart + Crown) */}
            {isCoop && coopParticipants && (
              <div
                data-testid="coop-party-hud"
                className="w-full grid grid-cols-2 sm:grid-cols-4 gap-1.5 mb-2"
              >
                {coopParticipants.map((member) => {
                  const isSelf = member.user_id === localUserId;
                  const liveHp = isSelf ? Math.min(member.hp, telemetry.hp) : member.hp;
                  const isAlive = isSelf ? liveHp > 0 && member.alive : member.alive;
                  const memberPct = Math.max(0, Math.min(100, (liveHp / member.max_hp) * 100));

                  return (
                    <div
                      key={member.user_id}
                      data-testid="coop-hud-member"
                      className={`px-2 py-1.5 border bg-[#0b0b0e] flex flex-col gap-1 ${
                        isSelf ? 'border-[#5c5c68]' : 'border-[#25252d]'
                      } ${!isAlive ? 'opacity-65' : ''}`}
                    >
                      <div className="flex items-center justify-between gap-1 min-w-0">
                        <div className="flex items-center gap-1 min-w-0">
                          <CoopHeartIcon
                            slotIndex={member.is_leader ? 0 : Math.max(1, member.slot_index)}
                            alive={isAlive}
                            size={11}
                          />
                          {member.is_leader && (
                            <span title="Líder de sala" data-testid="coop-hud-crown">
                              <PixelCrownIcon size={10} />
                            </span>
                          )}
                          <span className="font-mono-rpg text-[10px] text-[#f4f4f2] truncate">
                            {member.username}
                          </span>
                        </div>
                        {!isAlive && (
                          <span
                            data-testid="coop-spectator-badge"
                            className="font-display text-[8px] px-1 border border-[#4a4a55] text-[#9a9aa2] shrink-0"
                          >
                            ESP
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <div className="flex-1 h-1.5 bg-[#150c0e] border border-[#321a1e]">
                          <div
                            className="h-full transition-all duration-150 bg-[#c82832]"
                            style={{ width: `${memberPct}%` }}
                          />
                        </div>
                        <span className="font-mono-rpg text-[9px] text-[#9a9aa2] tabular-nums shrink-0">
                          {liveHp}/{member.max_hp}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Phaser 2D Arena Mount */}
            <div className="relative w-full aspect-[500/430] max-h-[54dvh] sm:max-h-[60dvh] bg-[#050506] overflow-hidden">
              <div ref={phaserHostRef} className="w-full h-full" />

              {isLocalSpectator && (
                <div
                  data-testid="spectator-banner"
                  className="pointer-events-none absolute top-2.5 left-1/2 -translate-x-1/2 z-20 px-3 py-1 bg-[#0a0a0c]/92 border border-[#5a5a66] text-center whitespace-nowrap"
                >
                  <span className="font-display text-[10px] tracking-[0.14em] text-[#f4f4f2]">
                    MODO ESPECTADOR · ESPERANDO AL EQUIPO
                  </span>
                </div>
              )}

              {/* Victory / Defeat Overlay inside Arena */}
              {phase === 'outcome' && outcome && (
                <div
                  data-testid="battle-outcome-overlay"
                  className="absolute inset-0 z-30 bg-[#050506]/95 flex flex-col items-center justify-start sm:justify-center p-4 sm:p-5 text-center animate-panel-enter overflow-y-auto"
                >
                  <div className="flex items-center gap-2.5 mb-1.5">
                    <PixelHeartIcon
                      size={18}
                      className={outcome.won ? 'animate-heart-beat' : 'opacity-45'}
                    />
                    <span className="font-display text-[10px] tracking-[0.2em] text-[#9a9aa2]">
                      {outcome.enemyName ?? 'ECUACIÓN'} · {outcome.won ? 'DERROTADO' : 'FRACTURA CRÍTICA'}
                    </span>
                  </div>

                  <h2
                    className={`font-pixel text-lg sm:text-2xl mb-2 ${
                      outcome.won ? 'text-[#f4f4f2]' : 'text-[#c82832]'
                    }`}
                  >
                    {outcome.won ? 'VICTORIA' : 'DERROTA'}
                  </h2>

                  {outcome.won && outcome.newlyUnlockedLevel && (
                    <div
                      data-testid="level-unlocked-banner"
                      className="mb-2 px-3 py-1 border border-[#c82832] bg-[#160a0c] text-[#f4f4f2] font-pixel text-[10px] animate-level-unlock"
                    >
                      ★ NIVEL {outcome.newlyUnlockedLevel} DESBLOQUEADO ★
                    </div>
                  )}

                  {outcome.rpgRewards?.leveledUpTo && (
                    <div className="mb-2 px-3 py-1 border border-[#fde047] bg-[#221d08] text-[#fde047] font-pixel text-[10px]">
                      ▲ ¡PERSONAJE SUBIÓ A NV.{outcome.rpgRewards.leveledUpTo}! (+{outcome.rpgRewards.attributePointsGained} PTS ATRIBUTO)
                    </div>
                  )}

                  <div className="w-full max-w-[380px] border border-[#32323a] bg-[#0d0d10] p-3 text-left space-y-1 text-[11px] font-mono-rpg mb-3">
                    <div className="flex justify-between">
                      <span className="text-[#8e8e96]">Operación / Dificultad:</span>
                      <span className="text-[#f4f4f2]">{outcome.formattedResult} · {outcome.rankTitle}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#8e8e96]">Duración / Vida restante:</span>
                      <span className="text-[#f4f4f2] tabular-nums">
                        {(outcome.survivalMs / 1000).toFixed(1)}s · {outcome.hpRemaining}/{outcome.maxHp} HP
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#8e8e96]">Daño infligido / Críticos:</span>
                      <span className="text-[#f4f4f2] tabular-nums">
                        {outcome.damageDealt ?? 0} DMG ({outcome.criticalHits ?? 0} CRIT)
                      </span>
                    </div>

                    {outcome.rpgRewards && (
                      <div className="pt-1.5 border-t border-[#222228] space-y-1">
                        <div className="flex justify-between font-semibold text-[#fde047]">
                          <span>Puntos de Tienda:</span>
                          <span data-testid="outcome-reward-points">
                            +{outcome.rpgRewards.shopPointsEarned} PTS
                          </span>
                        </div>
                        <div className="flex justify-between text-[#38bdf8]">
                          <span>Experiencia RPG:</span>
                          <span>+{outcome.rpgRewards.charXpEarned} XP</span>
                        </div>
                        {outcome.rpgRewards.isFirstVictoryEver && (
                          <div className="text-[10px] text-[#4ade80]">★ Bonus Primera Victoria aplicado</div>
                        )}
                        {outcome.rpgRewards.noDamageBonus && (
                          <div className="text-[10px] text-[#4ade80]">★ Victoria Intocable (+Bonus sin daño)</div>
                        )}
                        {outcome.rpgRewards.materialsGained.length > 0 && (
                          <div className="flex flex-wrap gap-1 pt-0.5">
                            {outcome.rpgRewards.materialsGained.map((m) => (
                              <span
                                key={m.id}
                                className="px-1.5 py-0.5 border text-[10px]"
                                style={{
                                  borderColor: getRarityMeta(m.rarity).borderColor,
                                  color: getRarityMeta(m.rarity).color,
                                }}
                              >
                                +{m.qty} {m.name}
                              </span>
                            ))}
                          </div>
                        )}
                        {outcome.rpgRewards.consumablesGained.map((c) => (
                          <div key={c.id} className="text-[10px] text-[#4ade80]">
                            + {c.qty}× {c.name}
                          </div>
                        ))}
                        {outcome.rpgRewards.specialItemsGained.map((s) => (
                          <div key={s.id} className="text-[10px] text-[#f59e0b]">
                            ★ Objeto Especial: {s.name}
                          </div>
                        ))}
                      </div>
                    )}

                    {!outcome.rpgRewards && (
                      <div className="pt-1.5 border-t border-[#222228] flex justify-between font-semibold">
                        <span className="text-[#9a9aa2]">Recompensa:</span>
                        <span data-testid="outcome-reward-points" className="text-[#ffffff] tabular-nums">
                          +{outcome.rewardPoints} PTS
                        </span>
                      </div>
                    )}

                    {isCoop && outcome.coopParticipants && (
                      <div className="pt-1.5 border-t border-[#222228] space-y-1">
                        <div className="flex justify-between text-[11px]">
                          <span className="text-[#8e8e96]">Estado del equipo:</span>
                          <span className="text-[#f4f4f2]">
                            {outcome.allSurvived ? 'TODOS VIVOS' : 'CON BAJAS'}
                          </span>
                        </div>
                        {outcome.coopParticipants.map((p) => {
                          const isMe = p.user_id === localUserId;
                          const pts = p.reward_points ?? 0;
                          const detail = p.alive ? `VIVO (${p.hp} HP)` : `CAÍDO`;
                          return (
                            <div
                              key={p.user_id}
                              data-testid="outcome-participant-row"
                              className={`flex items-center justify-between gap-2 text-[10px] px-1.5 py-0.5 ${
                                isMe ? 'bg-[#17171c] border border-[#3a3a44]' : ''
                              }`}
                            >
                              <span className="text-[#f4f4f2] truncate max-w-[140px]">
                                {p.is_leader ? '★ ' : ''}
                                {p.username}
                                {isMe ? ' (TÚ)' : ''}
                              </span>
                              <div className="flex items-center gap-2 shrink-0 tabular-nums">
                                <span className={p.alive ? 'text-[#c8c8d0]' : 'text-[#7c7c86]'}>
                                  {detail}
                                </span>
                                <span className="font-semibold text-[#ffffff]">+{pts} PTS</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-3 w-full max-w-[340px]">
                    {!isCoop && !outcome.won && (
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playKeyPress();
                          onRetry();
                        }}
                        className="rpg-btn rpg-btn--primary flex-1 text-xs py-2.5"
                      >
                        REINTENTAR
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playReform();
                        onReturnToCalculator();
                      }}
                      data-testid="outcome-return-btn"
                      className={`rpg-btn flex-1 text-xs py-2.5 ${
                        outcome.won || isCoop ? 'rpg-btn--primary' : ''
                      }`}
                    >
                      {isCoop ? 'VOLVER A LA SALA' : 'VOLVER AL MENÚ'}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Player HP + Shield + Boss Telemetry Bar */}
            <div className="w-full mt-2 px-3 py-2 bg-[#0d0d10] border border-[#2c2c34] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <PixelHeartIcon size={15} />
                <span className="font-pixel text-[10px] text-[#f4f4f2]">HP</span>
                <div className="w-24 sm:w-32 h-3 bg-[#1a0b0d] border border-[#4a181e]">
                  <div
                    className="h-full bg-[#c82832] transition-all duration-150"
                    style={{ width: `${hpPct}%` }}
                  />
                </div>
                <span className="font-mono-rpg text-xs font-semibold text-[#f4f4f2] tabular-nums">
                  {telemetry.hp}/{telemetry.maxHp}
                </span>
                {(telemetry.shieldHp ?? 0) > 0 && (
                  <span className="font-display text-[10px] text-[#38bdf8] border border-[#38bdf8]/60 px-1">
                    +{telemetry.shieldHp}
                  </span>
                )}
              </div>

              <div className="text-[10px] font-mono-rpg text-[#9a9aa2] truncate max-w-[230px]">
                <span className="text-[#f4f4f2] mr-1">[{telemetry.currentAttackLabel}]</span>
                {telemetry.bossStateText}
              </div>
            </div>

            {/* 4 Active Skills + Quick Consumable Bar (Desktop clickable & Mobile touch friendly) */}
            {phase === 'combat' && (
              <div className="w-full mt-2 grid grid-cols-5 gap-1.5">
                {telemetry.skillSlots.map((slot, idx) => {
                  const skill = getSkillById(slot.skillId);
                  const rarity = skill ? getRarityMeta(skill.rarity) : null;
                  const onCd = slot.cooldownRemainingMs > 0;
                  const cdPct =
                    onCd && slot.cooldownTotalMs > 0
                      ? Math.min(100, (slot.cooldownRemainingMs / slot.cooldownTotalMs) * 100)
                      : 0;
                  const keyLabel = formatBindLabel(skillBindCodes[idx] ?? String(idx + 1));

                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={!skill || onCd || isLocalSpectator}
                      onClick={() => sceneRef.current?.triggerSkillSlot(idx as 0 | 1 | 2 | 3)}
                      className="relative h-14 sm:h-15 border bg-[#0e0e12] flex flex-col items-center justify-center p-1 overflow-hidden cursor-pointer disabled:cursor-not-allowed transition-transform active:scale-95"
                      style={{
                        borderColor: skill && !onCd ? rarity?.borderColor : '#27272f',
                      }}
                      title={skill ? `${skill.name} (Nv.${slot.level})` : 'Ranura vacía'}
                    >
                      {onCd && (
                        <div
                          className="absolute bottom-0 left-0 right-0 bg-black/75 pointer-events-none transition-all duration-75"
                          style={{ height: `${cdPct}%` }}
                        />
                      )}
                      <span className="absolute top-0.5 left-1 font-mono-rpg text-[8px] text-[#7c7c86]">
                        {keyLabel}
                      </span>
                      {skill ? (
                        <>
                          <span
                            className="text-base leading-none relative z-10"
                            style={{ color: onCd ? '#64646d' : skill.accentColor }}
                          >
                            {skill.glyph}
                          </span>
                          <span className="mt-0.5 font-display text-[8px] text-[#f4f4f2] truncate w-full text-center relative z-10">
                            {onCd
                              ? `${(slot.cooldownRemainingMs / 1000).toFixed(1)}s`
                              : skill.name.split(' ')[0]}
                          </span>
                        </>
                      ) : (
                        <span className="font-display text-[8px] text-[#45454e]">VACÍO</span>
                      )}
                    </button>
                  );
                })}

                {/* Quick Consumable Slot */}
                <button
                  type="button"
                  disabled={!equippedConsumable || telemetry.consumableRemaining <= 0 || isLocalSpectator}
                  onClick={() => sceneRef.current?.triggerConsumable()}
                  className="relative h-14 sm:h-15 border border-[#2f4534] bg-[#0b130e] flex flex-col items-center justify-center p-1 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed active:scale-95"
                  title={
                    equippedConsumable
                      ? `${equippedConsumable.name} (${telemetry.consumableRemaining})`
                      : 'Sin consumible'
                  }
                >
                  <span className="absolute top-0.5 left-1 font-mono-rpg text-[8px] text-[#7c7c86]">
                    {formatBindLabel(settings.gameplay.keyBindings.consumable || 'KeyQ')}
                  </span>
                  <span className="text-sm text-[#4ade80] leading-none">⚗</span>
                  <span className="mt-0.5 font-display text-[8px] text-[#f4f4f2] truncate w-full text-center">
                    {equippedConsumable ? `×${telemetry.consumableRemaining}` : 'ITEM'}
                  </span>
                </button>
              </div>
            )}

            {/* Desktop Controls Hint */}
            {settings.gameplay.showControls && (
              <p className="hidden md:block mt-1.5 text-[10px] font-display tracking-wider text-[#62626c]">
                MOVER: {formatBindLabel(settings.gameplay.keyBindings.up)}/{formatBindLabel(settings.gameplay.keyBindings.left)}/{formatBindLabel(settings.gameplay.keyBindings.down)}/{formatBindLabel(settings.gameplay.keyBindings.right)} o FLECHAS · HABILIDADES: {skillBindCodes.map(formatBindLabel).join(' / ')} · CONSUMIBLE: {formatBindLabel(settings.gameplay.keyBindings.consumable)}
              </p>
            )}

            {/* Mobile/Touch Virtual Pad (never covers combat box) */}
            {phase === 'combat' && (
              <div className="mt-2.5 md:hidden flex items-center justify-center gap-5 w-full">
                <div className="flex flex-col items-center">
                  <div
                    ref={padRef}
                    onPointerDown={(e) => {
                      e.currentTarget.setPointerCapture(e.pointerId);
                      updateTouchFromPointer(e.clientX, e.clientY);
                    }}
                    onPointerMove={(e) => {
                      if (e.buttons > 0 || e.pointerType === 'touch') {
                        updateTouchFromPointer(e.clientX, e.clientY);
                      }
                    }}
                    onPointerUp={resetTouch}
                    onPointerCancel={resetTouch}
                    className="relative w-24 h-24 rounded-full border border-[#44444e] bg-[#0d0d10]/95 touch-none flex items-center justify-center"
                    aria-label="Control táctil de movimiento"
                  >
                    <div className="absolute inset-2.5 rounded-full border border-dashed border-[#2b2b33]" />
                    <div
                      className="w-9 h-9 rounded-full border border-[#f4f4f2] bg-[#1a1a1f] flex items-center justify-center shadow-md"
                      style={{
                        transform: `translate(${padThumb.x}px, ${padThumb.y}px)`,
                      }}
                    >
                      <PixelHeartIcon size={13} />
                    </div>
                  </div>
                  <span className="mt-1 text-[9px] font-display text-[#6e6e78]">
                    ESQUIVAR
                  </span>
                </div>
                <div className="text-[10px] font-mono-rpg text-[#8e8e96] max-w-[160px] text-left leading-snug">
                  Toca los <strong className="text-[#f4f4f2]">4 botones</strong> arriba para lanzar habilidades mientras esquivas.
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
