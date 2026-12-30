export function DecorationSvg({ kind, size = 42 }: { kind: string; size?: number }) {
  switch (kind) {
    case 'cabin':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
          <ellipse cx="32" cy="54" rx="22" ry="6" fill="rgba(29,53,37,0.18)" />
          <rect x="16" y="30" width="32" height="22" rx="3" fill="#A26E45" />
          <path d="M12 32L32 14L52 32Z" fill="#466B4D" />
          <path d="M14 32L32 16L50 32" stroke="#2E5339" strokeWidth="2.5" strokeLinejoin="round" />
          <rect x="27" y="38" width="10" height="14" rx="2" fill="#633F24" />
          <rect x="19" y="36" width="6" height="6" rx="1.5" fill="#FBE5A2" />
          <rect x="39" y="36" width="6" height="6" rx="1.5" fill="#FBE5A2" />
          <rect x="41" y="16" width="5" height="10" rx="1" fill="#7B563A" />
        </svg>
      );
    case 'tent':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
          <ellipse cx="32" cy="53" rx="20" ry="5.5" fill="rgba(29,53,37,0.18)" />
          <path d="M12 51L32 18L52 51Z" fill="#EFE4CE" stroke="#9C8464" strokeWidth="2" />
          <path d="M25 51L32 34L39 51Z" fill="#6B523B" />
          <path d="M32 18V51" stroke="#C7B293" strokeWidth="1.5" />
        </svg>
      );
    case 'campfire':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
          <ellipse cx="32" cy="50" rx="15" ry="6" fill="rgba(29,53,37,0.18)" />
          <rect x="18" y="45" width="28" height="6" rx="3" transform="rotate(-10 18 45)" fill="#7A4F2F" />
          <rect x="18" y="44" width="28" height="6" rx="3" transform="rotate(12 18 44)" fill="#633D22" />
          <path d="M32 18C40 27 43 35 40 43C38 47 26 47 24 43C21 35 24 27 32 18Z" fill="#E68A2E" />
          <path d="M32 27C36 32 37 37 35 42C34 44 30 44 29 42C27 37 28 32 32 27Z" fill="#FBE192" />
        </svg>
      );
    case 'pines':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
          <ellipse cx="32" cy="55" rx="18" ry="5" fill="rgba(29,53,37,0.18)" />
          <rect x="20" y="44" width="5" height="10" rx="1.5" fill="#734C30" />
          <path d="M22.5 16L10 38H35Z" fill="#2E5339" />
          <path d="M22.5 24L11 45H34Z" fill="#3C6B49" />
          <rect x="38" y="45" width="5" height="9" rx="1.5" fill="#734C30" />
          <path d="M40.5 22L29 42H52Z" fill="#355E41" />
          <path d="M40.5 30L30 47H51Z" fill="#4D7C5B" />
        </svg>
      );
    case 'wildflowers':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
          <ellipse cx="32" cy="52" rx="18" ry="5" fill="#5D8A5A" opacity="0.35" />
          <path d="M22 50V34M33 50V28M44 50V36" stroke="#3E6B48" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="22" cy="31" r="6" fill="#FCF9F2" />
          <circle cx="22" cy="31" r="2.5" fill="#D48A2E" />
          <circle cx="33" cy="25" r="7" fill="#F6D0B1" />
          <circle cx="33" cy="25" r="2.8" fill="#B86B52" />
          <circle cx="44" cy="33" r="6" fill="#E6EEF2" />
          <circle cx="44" cy="33" r="2.5" fill="#4E7A8C" />
        </svg>
      );
    case 'lantern':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
          <circle cx="36" cy="30" r="14" fill="#FBE5A2" opacity="0.45" />
          <path d="M22 54V16H36V22" stroke="#424C45" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="30" y="22" width="12" height="15" rx="3" fill="#F6C86E" stroke="#424C45" strokeWidth="2.2" />
          <circle cx="36" cy="29.5" r="3" fill="#FFF8DC" />
        </svg>
      );
    case 'pond':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
          <ellipse cx="32" cy="40" rx="24" ry="13" fill="#6AA0B2" stroke="#9FC5D1" strokeWidth="2.5" />
          <ellipse cx="26" cy="38" rx="6" ry="3.5" fill="#5D8A5A" />
          <circle cx="27" cy="37" r="2.2" fill="#F7D6D0" />
          <ellipse cx="42" cy="43" rx="5" ry="3" fill="#4D7C5B" />
          <path d="M20 44Q28 46 35 44" stroke="#E4EFF3" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'mushrooms':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
          <ellipse cx="32" cy="52" rx="18" ry="5" fill="rgba(29,53,37,0.16)" />
          <rect x="20" y="37" width="7" height="13" rx="3" fill="#EFE4CE" />
          <path d="M13 38C13 28 34 28 34 38Z" fill="#C47B38" />
          <circle cx="21" cy="33" r="1.8" fill="#FCF9F2" />
          <circle cx="27" cy="34" r="1.5" fill="#FCF9F2" />
          <rect x="38" y="40" width="6" height="10" rx="2.5" fill="#EFE4CE" />
          <path d="M32 41C32 33 50 33 50 41Z" fill="#B85C43" />
          <circle cx="41" cy="37" r="1.5" fill="#FCF9F2" />
        </svg>
      );
    case 'bridge':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
          <path d="M10 46Q32 26 54 46" stroke="#8C5E3C" strokeWidth="8" strokeLinecap="round" />
          <path d="M12 38Q32 20 52 38" stroke="#A6744E" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="18" y1="35" x2="18" y2="43" stroke="#734C30" strokeWidth="2.5" />
          <line x1="32" y1="29" x2="32" y2="38" stroke="#734C30" strokeWidth="2.5" />
          <line x1="46" y1="35" x2="46" y2="43" stroke="#734C30" strokeWidth="2.5" />
        </svg>
      );
    case 'bookshelf':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
          <rect x="16" y="16" width="32" height="36" rx="4" fill="#8C5E3C" />
          <rect x="20" y="21" width="24" height="10" rx="1.5" fill="#5D3E26" />
          <rect x="22" y="22" width="5" height="9" fill="#4D7C5B" />
          <rect x="28" y="23" width="4" height="8" fill="#D48A2E" />
          <rect x="34" y="22" width="5" height="9" fill="#4E7A8C" />
          <rect x="20" y="36" width="24" height="10" rx="1.5" fill="#5D3E26" />
          <rect x="22" y="37" width="6" height="9" fill="#B86B52" />
          <rect x="30" y="38" width="5" height="8" fill="#A6C4AA" />
        </svg>
      );
    case 'waterfall':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
          <path d="M12 48L20 20H44L52 48Z" fill="#7D8882" />
          <path d="M26 20H38V48H26Z" fill="#82B6C7" />
          <path d="M29 24V44M35 26V45" stroke="#E4EFF3" strokeWidth="2" strokeLinecap="round" />
          <ellipse cx="32" cy="49" rx="18" ry="6" fill="#6AA0B2" />
        </svg>
      );
    default:
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
          <ellipse cx="32" cy="54" rx="14" ry="4.5" fill="rgba(29,53,37,0.16)" />
          <path d="M22 18H42V30C42 36 37.5 40 32 40C26.5 40 22 36 22 30V18Z" fill="#D48A2E" />
          <rect x="29" y="40" width="6" height="8" fill="#B8701F" />
          <rect x="22" y="47" width="20" height="5" rx="2" fill="#8C5E3C" />
        </svg>
      );
  }
}
