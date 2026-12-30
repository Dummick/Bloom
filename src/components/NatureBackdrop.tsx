export function NatureBackdrop() {
  return (
    <div className="nature-backdrop" aria-hidden="true">
      {/* Full-viewport scenic meadow, forest trees, sunlit mountains, and flowing stream */}
      <svg
        className="nature-scene-svg"
        viewBox="0 0 1600 1000"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        <defs>
          <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#DCECE3" />
            <stop offset="32%" stopColor="#EDF3E7" />
            <stop offset="68%" stopColor="#F4EFE0" />
            <stop offset="100%" stopColor="#E1EBD8" />
          </linearGradient>

          <radialGradient id="morningSun" cx="76%" cy="12%" r="36%">
            <stop offset="0%" stopColor="#FFF7D6" stopOpacity="0.95" />
            <stop offset="45%" stopColor="#F9E5AF" stopOpacity="0.42" />
            <stop offset="100%" stopColor="#F9E5AF" stopOpacity="0" />
          </radialGradient>

          <linearGradient id="hillFar" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#A9C4B3" />
            <stop offset="100%" stopColor="#8CAE9B" />
          </linearGradient>

          <linearGradient id="hillMid" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#7FA982" />
            <stop offset="100%" stopColor="#5D8963" />
          </linearGradient>

          <linearGradient id="meadowNear" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#6E9C6B" />
            <stop offset="100%" stopColor="#48754B" />
          </linearGradient>

          <linearGradient id="streamWater" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#7BB3C2" />
            <stop offset="45%" stopColor="#5D9CB0" />
            <stop offset="100%" stopColor="#468398" />
          </linearGradient>

          <linearGradient id="sunBeam" x1="0.5" y1="0" x2="0.2" y2="1">
            <stop offset="0%" stopColor="#FFF8DD" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#FFF8DD" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Sunlit sky wash */}
        <rect width="1600" height="1000" fill="url(#skyGrad)" />
        <rect width="1600" height="1000" fill="url(#morningSun)" />

        {/* Soft diagonal sunbeams through canopy */}
        <polygon points="1080,0 1320,0 920,760 660,760" fill="url(#sunBeam)" />
        <polygon points="1340,0 1540,0 1240,820 1020,820" fill="url(#sunBeam)" opacity="0.7" />

        {/* Drifting clouds */}
        <g className="nature-cloud-slow" opacity="0.72">
          <ellipse cx="320" cy="115" rx="95" ry="26" fill="#FCF9F2" />
          <ellipse cx="375" cy="103" rx="64" ry="22" fill="#FCF9F2" />
          <ellipse cx="268" cy="118" rx="52" ry="18" fill="#FCF9F2" />
        </g>
        <g className="nature-cloud-fast" opacity="0.62">
          <ellipse cx="1040" cy="96" rx="110" ry="24" fill="#FCF9F2" />
          <ellipse cx="1105" cy="86" rx="68" ry="20" fill="#FCF9F2" />
        </g>

        {/* Distant misty mountains */}
        <path
          d="M0 540 Q180 395 390 470 T840 420 T1290 465 L1600 405 L1600 1000 L0 1000 Z"
          fill="url(#hillFar)"
          opacity="0.48"
        />

        {/* Midground forested hills */}
        <path
          d="M0 645 Q240 535 510 610 T1060 565 T1600 615 L1600 1000 L0 1000 Z"
          fill="url(#hillMid)"
          opacity="0.56"
        />

        {/* Foreground lush rolling meadow banks */}
        <path
          d="M0 740 Q320 675 680 735 T1360 705 L1600 730 L1600 1000 L0 1000 Z"
          fill="url(#meadowNear)"
          opacity="0.72"
        />

        {/* Winding meadow stream cutting through the valley */}
        <g className="nature-stream">
          {/* Sandy pebble bank */}
          <path
            d="M1190 610 C1030 650, 960 715, 760 770 C540 830, 320 845, 0 925 L0 1000 L420 1000 C660 920, 895 855, 1080 775 C1210 718, 1290 655, 1345 618 Z"
            fill="#D8C8A7"
            opacity="0.65"
          />
          {/* Flowing water body */}
          <path
            d="M1215 612 C1050 654, 980 722, 770 780 C550 840, 325 860, 0 942 L0 1000 L355 1000 C610 916, 865 852, 1060 768 C1190 712, 1272 652, 1320 616 Z"
            fill="url(#streamWater)"
            opacity="0.88"
          />
          {/* Animated sunlit water shimmer currents */}
          <path
            className="stream-ripple stream-ripple-1"
            d="M1245 628 C1085 675, 995 745, 795 802 C610 855, 385 892, 115 958"
            stroke="#E7F5F8"
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeDasharray="34 42"
            opacity="0.78"
          />
          <path
            className="stream-ripple stream-ripple-2"
            d="M1170 672 C1020 722, 905 785, 710 842 C535 894, 345 935, 175 985"
            stroke="#CBE7EE"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeDasharray="24 38"
            opacity="0.72"
          />
          <path
            className="stream-ripple stream-ripple-3"
            d="M1040 738 C895 796, 765 848, 575 902 C430 942, 310 968, 220 992"
            stroke="#FFFFFF"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeDasharray="16 32"
            opacity="0.65"
          />
          {/* Smooth mossy river stones */}
          <ellipse cx="445" cy="872" rx="22" ry="10" fill="#7D8C83" opacity="0.8" />
          <ellipse cx="472" cy="882" rx="14" ry="7" fill="#95A49B" opacity="0.78" />
          <ellipse cx="940" cy="744" rx="19" ry="8" fill="#7A8980" opacity="0.75" />
          <ellipse cx="260" cy="952" rx="26" ry="11" fill="#73837A" opacity="0.82" />
        </g>

        {/* Left edge swaying pine & birch forest cluster */}
        <g className="tree-sway-slow" style={{ transformOrigin: '110px 920px' }}>
          <rect x="64" y="690" width="22" height="230" rx="6" fill="#6D4C32" />
          <path d="M75 340 L-10 560 H160 Z" fill="#2A4D35" />
          <path d="M75 435 L-18 655 H168 Z" fill="#366143" />
          <path d="M75 535 L-22 755 H172 Z" fill="#467754" />
        </g>

        <g className="tree-sway-med" style={{ transformOrigin: '205px 920px' }}>
          <rect x="192" y="725" width="16" height="190" rx="5" fill="#7B563A" />
          <path d="M200 470 L132 645 H268 Z" fill="#335C3F" />
          <path d="M200 555 L124 730 H276 Z" fill="#457552" />
          <path d="M200 630 L118 790 H282 Z" fill="#588A62" />
        </g>

        {/* Right edge swaying evergreen forest cluster */}
        <g className="tree-sway-slow" style={{ transformOrigin: '1510px 940px' }}>
          <rect x="1498" y="670" width="24" height="250" rx="6" fill="#68472E" />
          <path d="M1510 300 L1415 535 H1605 Z" fill="#274932" />
          <path d="M1510 405 L1405 645 H1615 Z" fill="#345E41" />
          <path d="M1510 515 L1400 760 H1620 Z" fill="#447350" />
        </g>

        <g className="tree-sway-med" style={{ transformOrigin: '1390px 920px' }}>
          <rect x="1378" y="720" width="16" height="185" rx="5" fill="#7A5437" />
          <path d="M1386 455 L1318 630 H1454 Z" fill="#366243" />
          <path d="M1386 545 L1308 725 H1464 Z" fill="#4B7C57" />
          <path d="M1386 630 L1304 795 H1468 Z" fill="#5F9167" />
        </g>

        {/* Overhanging sunlit top foliage boughs */}
        <g className="tree-sway-gentle" style={{ transformOrigin: '1600px 0px' }}>
          <path
            d="M1220 -10 Q1320 95 1450 75 Q1530 130 1620 95 L1620 -10 Z"
            fill="#3B6847"
            opacity="0.32"
          />
          <ellipse cx="1410" cy="48" rx="62" ry="28" fill="#4F815B" opacity="0.35" />
          <ellipse cx="1515" cy="72" rx="74" ry="32" fill="#2F573B" opacity="0.3" />
        </g>
        <g className="tree-sway-gentle" style={{ transformOrigin: '0px 0px' }}>
          <path
            d="M-20 -10 L310 -10 Q245 72 135 66 Q65 110 -20 88 Z"
            fill="#3E6B4A"
            opacity="0.28"
          />
          <ellipse cx="120" cy="44" rx="58" ry="24" fill="#598C63" opacity="0.3" />
        </g>

        {/* Foreground wildflowers & ferns along bottom banks */}
        <g opacity="0.88">
          {/* Fern fronds bottom-right */}
          <path d="M1240 995 Q1270 905 1335 875" stroke="#366143" strokeWidth="4" strokeLinecap="round" />
          <path d="M1265 995 Q1315 925 1395 915" stroke="#4D7C5B" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M1480 995 Q1445 900 1390 865" stroke="#2F573B" strokeWidth="4" strokeLinecap="round" />

          {/* Wildflower clusters */}
          <g transform="translate(1150, 915)">
            <line x1="0" y1="40" x2="0" y2="8" stroke="#3C6B49" strokeWidth="3" />
            <circle cx="0" cy="6" r="7" fill="#FCF9F2" />
            <circle cx="0" cy="6" r="3" fill="#D48A2E" />
          </g>
          <g transform="translate(1188, 932)">
            <line x1="0" y1="36" x2="0" y2="8" stroke="#3C6B49" strokeWidth="2.8" />
            <circle cx="0" cy="6" r="6.5" fill="#F8D8BE" />
            <circle cx="0" cy="6" r="2.8" fill="#C26F50" />
          </g>
          <g transform="translate(1310, 944)">
            <line x1="0" y1="36" x2="0" y2="8" stroke="#3C6B49" strokeWidth="2.8" />
            <circle cx="0" cy="6" r="7" fill="#FCF9F2" />
            <circle cx="0" cy="6" r="3" fill="#E09E38" />
          </g>
          <g transform="translate(650, 950)">
            <line x1="0" y1="34" x2="0" y2="8" stroke="#3C6B49" strokeWidth="2.5" />
            <circle cx="0" cy="6" r="6" fill="#FCF9F2" />
            <circle cx="0" cy="6" r="2.6" fill="#D48A2E" />
          </g>
          <g transform="translate(682, 960)">
            <line x1="0" y1="30" x2="0" y2="8" stroke="#3C6B49" strokeWidth="2.5" />
            <circle cx="0" cy="6" r="5.5" fill="#E6EEF2" />
            <circle cx="0" cy="6" r="2.4" fill="#4E7A8C" />
          </g>
        </g>
      </svg>

      {/* Soft sunlit pollen / firefly motes drifting calmly across the landscape */}
      <div className="nature-motes">
        <span className="mote mote-1" />
        <span className="mote mote-2" />
        <span className="mote mote-3" />
        <span className="mote mote-4" />
        <span className="mote mote-5" />
        <span className="mote mote-6" />
        <span className="mote mote-7" />
      </div>
    </div>
  );
}
