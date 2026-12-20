import React from 'react';
import type { EquipmentSlot, VisualVisibilityPrefs } from '../../types/rpg';
import { getEquipmentById } from '../../rpg/equipment';

interface CharacterSpritePreviewProps {
  equippedGear: Record<EquipmentSlot, string | null>;
  visibleGear: VisualVisibilityPrefs;
  size?: number;
}

export const CharacterSpritePreview: React.FC<CharacterSpritePreviewProps> = ({
  equippedGear,
  visibleGear,
  size = 132,
}) => {
  const helmet = visibleGear.helmet ? getEquipmentById(equippedGear.helmet) : null;
  const chest = visibleGear.chest ? getEquipmentById(equippedGear.chest) : null;
  const gloves = visibleGear.gloves ? getEquipmentById(equippedGear.gloves) : null;
  const boots = visibleGear.boots ? getEquipmentById(equippedGear.boots) : null;
  const acc1 = visibleGear.accessories ? getEquipmentById(equippedGear.accessory1) : null;
  const acc2 = visibleGear.accessories ? getEquipmentById(equippedGear.accessory2) : null;

  const chestPrimary = chest?.visualStyle.primaryColor ?? '#282830';
  const chestSecondary = chest?.visualStyle.secondaryColor ?? '#15151a';
  const chestTrim = chest?.visualStyle.trimColor ?? '#5e5e66';

  const gloveColor = gloves?.visualStyle.primaryColor ?? '#d8d8d4';
  const bootColor = boots?.visualStyle.primaryColor ?? '#3f3f48';

  return (
    <div
      className="relative flex items-center justify-center bg-[#070709] border border-[#2c2c34] p-2"
      style={{ width: size, height: size }}
    >
      <svg
        viewBox="0 0 32 32"
        width={size - 16}
        height={size - 16}
        shapeRendering="crispEdges"
        aria-label="Vista previa visual del personaje"
      >
        {/* Subtle floor shadow */}
        <rect x="8" y="29" width="16" height="2" fill="#18181f" />

        {/* Accessory 2 Aura Sparkles */}
        {acc2 && (
          <>
            <rect x="3" y="8" width="2" height="2" fill={acc2.visualStyle.primaryColor} />
            <rect x="27" y="8" width="2" height="2" fill={acc2.visualStyle.primaryColor} />
            <rect x="4" y="22" width="1" height="2" fill={acc2.visualStyle.trimColor} />
            <rect x="27" y="22" width="1" height="2" fill={acc2.visualStyle.trimColor} />
          </>
        )}

        {/* Wings (if mythic/divine chest pattern) */}
        {chest?.visualStyle.pattern === 'wings' && (
          <>
            <rect x="2" y="12" width="5" height="2" fill={chestPrimary} />
            <rect x="1" y="14" width="6" height="3" fill={chestSecondary} />
            <rect x="3" y="17" width="4" height="2" fill={chestPrimary} />
            <rect x="25" y="12" width="5" height="2" fill={chestPrimary} />
            <rect x="25" y="14" width="6" height="3" fill={chestSecondary} />
            <rect x="25" y="17" width="4" height="2" fill={chestPrimary} />
          </>
        )}

        {/* Legs & Boots */}
        <rect x="11" y="21" width="4" height="4" fill="#1a1a20" />
        <rect x="17" y="21" width="4" height="4" fill="#1a1a20" />
        <rect x="10" y="25" width="5" height="4" fill={bootColor} />
        <rect x="17" y="25" width="5" height="4" fill={bootColor} />
        {boots && (
          <>
            <rect x="10" y="25" width="5" height="1" fill={boots.visualStyle.trimColor} />
            <rect x="17" y="25" width="5" height="1" fill={boots.visualStyle.trimColor} />
            {boots.visualStyle.pattern === 'thruster' && (
              <>
                <rect x="9" y="27" width="1" height="2" fill={boots.visualStyle.trimColor} />
                <rect x="22" y="27" width="1" height="2" fill={boots.visualStyle.trimColor} />
              </>
            )}
          </>
        )}

        {/* Torso / Chest Armor */}
        <rect x="10" y="13" width="12" height="9" fill={chestSecondary} />
        <rect x="11" y="14" width="10" height="7" fill={chestPrimary} />
        {/* Crimson Soul Heart Core in Center */}
        <rect x="15" y="16" width="2" height="2" fill="#c82832" />
        {chest && (
          <>
            <rect x="9" y="13" width="3" height="3" fill={chestPrimary} />
            <rect x="20" y="13" width="3" height="3" fill={chestPrimary} />
            <rect x="11" y="13" width="10" height="1" fill={chestTrim} />
          </>
        )}

        {/* Accessory 1 Amulet / Ring Glow */}
        {acc1 && (
          <rect x="14" y="13" width="4" height="2" fill={acc1.visualStyle.primaryColor} />
        )}

        {/* Arms & Gloves */}
        <rect x="7" y="14" width="3" height="4" fill={chestSecondary} />
        <rect x="22" y="14" width="3" height="4" fill={chestSecondary} />
        <rect x="6" y="18" width="4" height="4" fill={gloveColor} />
        <rect x="22" y="18" width="4" height="4" fill={gloveColor} />
        {gloves?.visualStyle.pattern === 'claw' && (
          <>
            <rect x="6" y="22" width="1" height="2" fill={gloves.visualStyle.trimColor} />
            <rect x="8" y="22" width="1" height="2" fill={gloves.visualStyle.trimColor} />
            <rect x="23" y="22" width="1" height="2" fill={gloves.visualStyle.trimColor} />
            <rect x="25" y="22" width="1" height="2" fill={gloves.visualStyle.trimColor} />
          </>
        )}

        {/* Head */}
        <rect x="11" y="6" width="10" height="7" fill="#f4f4f2" />
        <rect x="13" y="9" width="2" height="2" fill="#050506" />
        <rect x="17" y="9" width="2" height="2" fill="#050506" />

        {/* Helmet Overlays */}
        {helmet && (
          <>
            {helmet.visualStyle.pattern === 'halo' ? (
              <>
                <rect x="10" y="2" width="12" height="2" fill={helmet.visualStyle.primaryColor} />
                <rect x="12" y="1" width="8" height="1" fill={helmet.visualStyle.trimColor} />
              </>
            ) : helmet.visualStyle.pattern === 'crown' ? (
              <>
                <rect x="10" y="5" width="12" height="2" fill={helmet.visualStyle.primaryColor} />
                <rect x="10" y="3" width="2" height="2" fill={helmet.visualStyle.primaryColor} />
                <rect x="15" y="2" width="2" height="3" fill={helmet.visualStyle.trimColor} />
                <rect x="20" y="3" width="2" height="2" fill={helmet.visualStyle.primaryColor} />
              </>
            ) : helmet.visualStyle.pattern === 'horns' ? (
              <>
                <rect x="10" y="5" width="12" height="3" fill={helmet.visualStyle.primaryColor} />
                <rect x="8" y="2" width="2" height="4" fill={helmet.visualStyle.trimColor} />
                <rect x="22" y="2" width="2" height="4" fill={helmet.visualStyle.trimColor} />
              </>
            ) : (
              <>
                <rect x="10" y="5" width="12" height="3" fill={helmet.visualStyle.primaryColor} />
                <rect x="11" y="8" width="10" height="2" fill={helmet.visualStyle.secondaryColor} />
                <rect x="12" y="8" width="8" height="1" fill={helmet.visualStyle.trimColor} />
              </>
            )}
          </>
        )}
      </svg>
    </div>
  );
};
