import React from 'react';
import type { RpgSaveState } from '../../types/rpg';
import { CONSUMABLES_CATALOG, MATERIALS_CATALOG } from '../../rpg/items';
import { getRarityMeta } from '../../rpg/rarities';
import { soundEngine } from '../../audio/soundEngine';

interface ShopPanelProps {
  save: RpgSaveState;
  onBuyConsumable: (id: string) => void;
  onBuyMaterial: (id: string, currency: 'points' | 'shards') => void;
  onGoToSummons: () => void;
}

export const ShopPanel: React.FC<ShopPanelProps> = ({
  save,
  onBuyConsumable,
  onBuyMaterial,
  onGoToSummons,
}) => {
  return (
    <div className="w-full max-w-[960px] mx-auto px-3 py-4 space-y-4 animate-panel-enter">
      {/* Banner to Invocaciones */}
      <div className="rpg-panel pixel-corners p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-[#f59e0b]">
        <div>
          <h2 className="font-pixel text-xs sm:text-sm text-[#fde047]">
            TIENDA DEL ARCHIVO FRACTURADO
          </h2>
          <p className="text-xs font-mono-rpg text-[#c8c8d0] mt-1">
            Adquiere consumibles tácticos y materiales de mejora, o entra en{' '}
            <strong className="text-[#f4f4f2]">INVOCACIONES</strong> para conseguir habilidades y armaduras.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            soundEngine.playEqualsResult();
            onGoToSummons();
          }}
          className="rpg-btn rpg-btn--primary px-4 py-2.5 text-xs shrink-0"
        >
          IR A INVOCACIONES &raquo;
        </button>
      </div>

      {/* Consumables Shop */}
      <div className="rpg-panel p-4 space-y-3">
        <h3 className="font-display text-xs text-[#f4f4f2]">CONSUMIBLES DE COMBATE</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {CONSUMABLES_CATALOG.map((item) => {
            const rMeta = getRarityMeta(item.rarity);
            const owned = save.consumables[item.id] ?? 0;
            const canAfford = save.shopPoints >= item.shopCostPoints;

            return (
              <div
                key={item.id}
                className="p-3 bg-[#0a0a0c] border flex flex-col justify-between gap-2.5"
                style={{ borderColor: rMeta.borderColor }}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-xs" style={{ color: rMeta.color }}>
                      {item.name}
                    </span>
                    <span className="font-mono-rpg text-[10px] text-[#9a9aa2]">
                      Tienes: {owned}
                    </span>
                  </div>
                  <p className="text-[11px] font-mono-rpg text-[#b8b8c2] mt-1">
                    {item.description}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={!canAfford}
                  onClick={() => {
                    soundEngine.playEqualsResult();
                    onBuyConsumable(item.id);
                  }}
                  className="rpg-btn rpg-btn--primary w-full py-1.5 text-[11px]"
                >
                  COMPRAR ({item.shopCostPoints} PTS)
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Materials Shop */}
      <div className="rpg-panel p-4 space-y-3">
        <h3 className="font-display text-xs text-[#f4f4f2]">
          MATERIALES DE MEJORA (PUNTOS O FRAGMENTOS)
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {MATERIALS_CATALOG.map((mat) => {
            const rMeta = getRarityMeta(mat.rarity);
            const owned = save.materials[mat.id] ?? 0;

            return (
              <div
                key={mat.id}
                className="p-3 bg-[#0a0a0c] border flex flex-col justify-between gap-2.5"
                style={{ borderColor: rMeta.borderColor }}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-xs" style={{ color: rMeta.color }}>
                      {mat.name}
                    </span>
                    <span className="font-mono-rpg text-[10px] text-[#9a9aa2]">
                      Tienes: {owned}
                    </span>
                  </div>
                  <p className="text-[11px] font-mono-rpg text-[#b8b8c2] mt-1">
                    {mat.description}
                  </p>
                </div>

                <div className="flex gap-2">
                  {mat.shopCostPoints && (
                    <button
                      type="button"
                      disabled={save.shopPoints < mat.shopCostPoints}
                      onClick={() => {
                        soundEngine.playOperatorPress();
                        onBuyMaterial(mat.id, 'points');
                      }}
                      className="rpg-btn flex-1 py-1.5 text-[10px]"
                    >
                      {mat.shopCostPoints} PTS
                    </button>
                  )}
                  {mat.shopCostShards && (
                    <button
                      type="button"
                      disabled={save.shards < mat.shopCostShards}
                      onClick={() => {
                        soundEngine.playOperatorPress();
                        onBuyMaterial(mat.id, 'shards');
                      }}
                      className="rpg-btn flex-1 py-1.5 text-[10px] border-[#c084fc] text-[#c084fc]"
                    >
                      {mat.shopCostShards} FRAG
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
