import type { AvatarConfig } from '../types/bloom';

interface AvatarSvgProps {
  avatar: AvatarConfig;
  size?: number;
  activityHint?: string | null;
}

export function AvatarSvg({ avatar, size = 76, activityHint = null }: AvatarSvgProps) {
  const skin = avatar?.skinTone || '#E8C5A5';
  const hair = avatar?.hairColor || '#4A3525';
  const outfit = avatar?.outfit || 'forest-tunic';
  const hat = avatar?.hat || 'none';
  const accessory = avatar?.accessory || 'none';

  const outfitColors: Record<string, { main: string; accent: string }> = {
    'forest-tunic': { main: '#3D6B4B', accent: '#A6C4AA' },
    'sage-cloak': { main: '#5D7F68', accent: '#E9C46A' },
    'amber-sweater': { main: '#C47B38', accent: '#F6E4C5' },
  };
  const colors = outfitColors[outfit] || outfitColors['forest-tunic'];

  const lowerActivity = (activityHint || '').toLowerCase();
  const isStudying = lowerActivity.includes('study') || lowerActivity.includes('work');
  const isSleeping = lowerActivity.includes('sleep');
  const isExercising = lowerActivity.includes('exercise');

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      role="img"
      aria-label="Bloom explorer avatar"
    >
      {/* Soft woodland aura */}
      <circle cx="50" cy="52" r="44" fill="#EBF1E8" stroke="#D8E6D6" strokeWidth="2" />

      {/* Optional trail pack behind shoulders */}
      {accessory === 'trail-pack' && (
        <g>
          <rect x="20" y="54" width="16" height="24" rx="6" fill="#8C5E3C" />
          <rect x="64" y="54" width="16" height="24" rx="6" fill="#8C5E3C" />
          <rect x="22" y="59" width="12" height="5" rx="2" fill="#C48F5A" />
        </g>
      )}

      {/* Body / Outfit */}
      <path
        d="M27 88C27 69 36 60 50 60C64 60 73 69 73 88"
        fill={colors.main}
      />
      {outfit === 'sage-cloak' && (
        <path
          d="M32 63L50 74L68 63"
          stroke={colors.accent}
          strokeWidth="3"
          strokeLinecap="round"
        />
      )}
      <circle cx="50" cy="69" r="3.2" fill={colors.accent} />

      {/* Neck & Head */}
      <rect x="44" y="51" width="12" height="12" rx="5" fill={skin} />
      <circle cx="50" cy="40" r="19" fill={skin} />

      {/* Hair */}
      <path
        d="M30 40C30 26 39 19 50 19C61 19 70 26 70 40C66 33 59 29 50 29C41 29 34 33 30 40Z"
        fill={hair}
      />
      {avatar?.hairStyle === 'bun' && <circle cx="50" cy="18" r="7" fill={hair} />}

      {/* Eyes & serene expression */}
      {isSleeping ? (
        <>
          <path d="M40 41Q43 44 46 41" stroke="#2C352E" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M54 41Q57 44 60 41" stroke="#2C352E" strokeWidth="2.2" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="43" cy="41" r="2.2" fill="#2C352E" />
          <circle cx="57" cy="41" r="2.2" fill="#2C352E" />
        </>
      )}
      <circle cx="38" cy="45" r="2.6" fill="#E39B84" opacity="0.55" />
      <circle cx="62" cy="45" r="2.6" fill="#E39B84" opacity="0.55" />
      <path d="M46 48Q50 51.5 54 48" stroke="#2C352E" strokeWidth="2" strokeLinecap="round" />

      {/* Hats */}
      {hat === 'explorer-hat' && (
        <g>
          <ellipse cx="50" cy="24" rx="26" ry="5.5" fill="#D5B075" />
          <path d="M35 24C36 14 42 11 50 11C58 11 64 14 65 24Z" fill="#DFBE86" />
          <path d="M36 22H64" stroke="#3D6B4B" strokeWidth="3" />
        </g>
      )}
      {hat === 'flower-crown' && (
        <g>
          <path d="M32 27Q50 20 68 27" stroke="#4D7C5B" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="37" cy="25" r="3.4" fill="#FDF2DC" />
          <circle cx="37" cy="25" r="1.4" fill="#D48A2E" />
          <circle cx="50" cy="22" r="3.8" fill="#FCE5D8" />
          <circle cx="50" cy="22" r="1.5" fill="#C26F50" />
          <circle cx="63" cy="25" r="3.4" fill="#FDF2DC" />
          <circle cx="63" cy="25" r="1.4" fill="#D48A2E" />
        </g>
      )}

      {/* Subtle activity props when visible */}
      {isStudying && (
        <g transform="translate(66, 62)">
          <rect x="0" y="4" width="18" height="14" rx="3" fill="#FCF9F2" stroke="#3E6B48" strokeWidth="2" />
          <line x1="9" y1="4" x2="9" y2="18" stroke="#3E6B48" strokeWidth="1.5" />
        </g>
      )}
      {isExercising && (
        <g transform="translate(68, 14)">
          <circle cx="9" cy="9" r="9" fill="#5F8D4E" />
          <path d="M6 12L9 6L12 12" stroke="#FCF9F2" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
      {isSleeping && (
        <g transform="translate(68, 12)">
          <circle cx="9" cy="9" r="9" fill="#546685" />
          <path d="M11 5.5A4.2 4.2 0 1 0 12.5 12.5A3.4 3.4 0 1 1 11 5.5Z" fill="#FDF2DC" />
        </g>
      )}
    </svg>
  );
}
