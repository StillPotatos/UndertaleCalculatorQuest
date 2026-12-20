import React, { useState } from 'react';
import type { RpgSaveState } from '../../types/rpg';
import {
  PITY_EPIC_THRESHOLD,
  PITY_LEGENDARY_THRESHOLD,
  PITY_MYTHIC_THRESHOLD,
  SUMMON_SINGLE_COST,
  SUMMON_TEN_COST,
  type SummonOutcomeItem,
} from '../../rpg/gacha';
import { getRarityMeta, isHighRarity, RARITY_ORDER } from '../../rpg/rarities';
import { soundEngine } from '../../audio/soundEngine';

interface SummonPanelProps {
  save: RpgSaveState;
  onSummon: (count: 1 | 10) => SummonOutcomeItem[] | null;
}

export const SummonPanel: React.FC<SummonPanelProps> = ({ save, onSummon }) => {
  const [animating, setAnimating] = useState(false);
  const [revealedItems, setRevealedItems] = useState<SummonOutcomeItem[] | null>(null);
  const [showRates, setShowRates] = useState(false);

  const handlePull = (count: 1 | 10) => {
    if (animating) return;
    soundEngine.unlock();
    const res = onSummon(count);
    if (!res || res.length === 0) {
      soundEngine.playErrorBeep();
      return;
    }

    setAnimating(true);
    setRevealedItems(null);
    soundEngine.playSummonRoll();

    const hasHigh = res.some((it) => isHighRarity(it.rarity));
    window.setTimeout(() => {
      setAnimating(false);
      setRevealedItems(res);
      soundEngine.playSummonReveal(hasHigh);
    }, 680);
  };

  const epicLeft = Math.max(1, PITY_EPIC_THRESHOLD - save.pity.pullsSinceEpic);
  const legLeft = Math.max(1, PITY_LEGENDARY_THRESHOLD - save.pity.pullsSinceLegendary);
  const mythLeft = Math.max(1, PITY_MYTHIC_THRESHOLD - save.pity.pullsSinceMythic);

  return (
    <div className="w-full max-w-[960px] mx-auto px-3 py-4 space-y-4 animate-panel-enter">
      {/* Summon Banner */}
      <div className="rpg-panel pixel-corners p-5 space-y-4 text-center">
        <div className="flex flex-wrap items-center justify-between gap-2 text-left">
          <div>
            <h2 className="font-pixel text-sm text-[#fde047]">INVOCACIONES DE FRACTURA</h2>
            <p className="text-xs font-mono-rpg text-[#b8b8c2] mt-1">
              Obtén nuevas <strong className="text-[#f4f4f2]">Habilidades, Armaduras y Accesorios</strong>. Los duplicados se convierten en Fragmentos de mejora.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              soundEngine.playKeyPress();
              setShowRates((v) => !v);
            }}
            className="rpg-btn text-[10px] px-3 py-1.5"
          >
            {showRates ? 'OCULTAR PROBABILIDADES' : 'VER PROBABILIDADES'}
          </button>
        </div>

        {/* Visible Probabilities Table */}
        {showRates && (
          <div className="p-3 bg-[#0a0a0c] border border-[#2c2c34] text-left">
            <div className="font-display text-[10px] text-[#f4f4f2] mb-2">
              TABLA OFICIAL DE PROBABILIDADES (SUMA EXACTA 100%)
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 text-center text-[10px] font-mono-rpg">
              {RARITY_ORDER.map((r) => {
                const meta = getRarityMeta(r);
                return (
                  <div
                    key={r}
                    className="p-2 border"
                    style={{ borderColor: meta.borderColor, backgroundColor: meta.bgColor }}
                  >
                    <div className="font-display" style={{ color: meta.color }}>
                      {meta.label}
                    </div>
                    <div className="text-[#f4f4f2] font-semibold mt-0.5">
                      {meta.dropRatePct}%
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Pity System Progress */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-left text-[11px] font-mono-rpg">
          <div className="p-2.5 bg-[#0a0a0c] border border-[#2c2c34]">
            <div className="flex justify-between">
              <span className="text-[#c084fc]">Pity Épico+</span>
              <span className="text-[#f4f4f2]">Faltan {epicLeft}</span>
            </div>
            <div className="w-full h-1.5 bg-[#16161d] mt-1.5">
              <div
                className="h-full bg-[#c084fc]"
                style={{ width: `${Math.min(100, (save.pity.pullsSinceEpic / PITY_EPIC_THRESHOLD) * 100)}%` }}
              />
            </div>
          </div>
          <div className="p-2.5 bg-[#0a0a0c] border border-[#2c2c34]">
            <div className="flex justify-between">
              <span className="text-[#f59e0b]">Pity Legendario+</span>
              <span className="text-[#f4f4f2]">Faltan {legLeft}</span>
            </div>
            <div className="w-full h-1.5 bg-[#16161d] mt-1.5">
              <div
                className="h-full bg-[#f59e0b]"
                style={{ width: `${Math.min(100, (save.pity.pullsSinceLegendary / PITY_LEGENDARY_THRESHOLD) * 100)}%` }}
              />
            </div>
          </div>
          <div className="p-2.5 bg-[#0a0a0c] border border-[#2c2c34]">
            <div className="flex justify-between">
              <span className="text-[#fb7185]">Pity Mítico/Divino</span>
              <span className="text-[#f4f4f2]">Faltan {mythLeft}</span>
            </div>
            <div className="w-full h-1.5 bg-[#16161d] mt-1.5">
              <div
                className="h-full bg-[#fb7185]"
                style={{ width: `${Math.min(100, (save.pity.pullsSinceMythic / PITY_MYTHIC_THRESHOLD) * 100)}%` }}
              />
            </div>
          </div>
        </div>

        {/* Summon Animation / Reveal Stage */}
        {animating && (
          <div className="py-10 flex flex-col items-center justify-center space-y-3 bg-[#070709] border border-[#f59e0b]">
            <div className="w-14 h-14 border-2 border-[#fde047] animate-spin flex items-center justify-center font-pixel text-lg text-[#fde047]">
              Ω
            </div>
            <div className="font-pixel text-xs text-[#f4f4f2] animate-blink-prompt">
              ABRIENDO GRIETA DE INVOCACIÓN...
            </div>
          </div>
        )}

        {!animating && revealedItems && (
          <div className="p-4 bg-[#070709] border border-[#3a3a44] space-y-3 animate-panel-enter">
            <div className="font-pixel text-xs text-[#f4f4f2]">
              RESULTADO DE INVOCACIÓN ({revealedItems.length})
            </div>
            <div
              className={`grid gap-2 ${
                revealedItems.length === 1
                  ? 'grid-cols-1 max-w-xs mx-auto'
                  : 'grid-cols-2 sm:grid-cols-5'
              }`}
            >
              {revealedItems.map((item, idx) => {
                const meta = getRarityMeta(item.rarity);
                const high = isHighRarity(item.rarity);
                return (
                  <div
                    key={idx}
                    className={`p-2.5 border text-left space-y-1 ${
                      high ? 'animate-result-pop' : ''
                    }`}
                    style={{
                      borderColor: meta.borderColor,
                      backgroundColor: meta.bgColor,
                      boxShadow: high ? `0 0 18px ${meta.glowColor}` : undefined,
                    }}
                  >
                    <div className="flex items-center justify-between text-[9px] font-display">
                      <span style={{ color: meta.color }}>{meta.shortLabel}</span>
                      <span className="text-[#9a9aa2]">{item.categoryLabel}</span>
                    </div>
                    <div className="font-display text-[11px] text-[#f4f4f2] leading-tight">
                      {item.name}
                    </div>
                    {item.isDuplicate ? (
                      <div className="text-[9px] font-mono-rpg text-[#c084fc]">
                        DUPLICADO → +{item.shardsGained} FRAG
                      </div>
                    ) : (
                      <div className="text-[9px] font-display text-[#4ade80]">★ NUEVO</div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Pull Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <button
            type="button"
            disabled={animating || save.shopPoints < SUMMON_SINGLE_COST}
            onClick={() => handlePull(1)}
            data-testid="summon-1-btn"
            className="rpg-btn px-5 py-3 text-xs min-w-[200px]"
          >
            INVOCAR ×1 ({SUMMON_SINGLE_COST} PTS)
          </button>

          <button
            type="button"
            disabled={animating || save.shopPoints < SUMMON_TEN_COST}
            onClick={() => handlePull(10)}
            data-testid="summon-10-btn"
            className="rpg-btn rpg-btn--primary px-6 py-3 text-xs min-w-[230px]"
          >
            INVOCAR ×10 ({SUMMON_TEN_COST} PTS · ÉPICO+ GARANTIZADO)
          </button>
        </div>
      </div>

      {/* Summon History */}
      <div className="rpg-panel p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-xs text-[#f4f4f2]">HISTORIAL DE INVOCACIONES</h3>
          <span className="font-mono-rpg text-[10px] text-[#8e8e96]">
            Total tiradas: {save.pity.totalPulls}
          </span>
        </div>

        {save.summonHistory.length === 0 ? (
          <p className="text-xs font-mono-rpg text-[#8e8e96]">
            Aún no has realizado invocaciones.
          </p>
        ) : (
          <div className="space-y-1 max-h-[220px] overflow-y-auto pr-1">
            {save.summonHistory.slice(0, 30).map((entry) => {
              const meta = getRarityMeta(entry.rarity);
              return (
                <div
                  key={entry.id}
                  className="flex items-center justify-between gap-2 px-2.5 py-1.5 bg-[#0a0a0c] border border-[#22222a] text-[11px] font-mono-rpg"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-display text-[9px] shrink-0" style={{ color: meta.color }}>
                      [{meta.shortLabel}]
                    </span>
                    <span className="text-[#f4f4f2] truncate">{entry.itemName}</span>
                    <span className="text-[10px] text-[#7c7c86] shrink-0">
                      ({entry.kind === 'skill' ? 'Habilidad' : 'Equipo'})
                    </span>
                  </div>
                  <span className="text-[10px] shrink-0">
                    {entry.isDuplicate ? (
                      <span className="text-[#c084fc]">+{entry.shardsGained} FRAG</span>
                    ) : (
                      <span className="text-[#4ade80]">NUEVO</span>
                    )}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
