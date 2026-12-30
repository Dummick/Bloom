import { useCallback, useEffect, useRef, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import type { PageId } from '../types/bloom';
import { WildlifeCanvas } from './WildlifeCanvas';
import { playSoftTap } from '../utils/sound';

export interface WildlifeScene {
  id: string;
  src: string;
  label: string;
  isArctic?: boolean;
}

const ALL_SCENES: WildlifeScene[] = [
  { id: 'tiger', src: '/wildlife-tiger.jpg', label: 'Bengal Tiger · Jungle Stream' },
  { id: 'wolves', src: '/wildlife-wolves.jpg', label: 'Gray Wolves · Pine River' },
  { id: 'deer', src: '/bg-home-forest.jpg', label: 'Forest Deer & Songbirds' },
  { id: 'elephants', src: '/wildlife-elephants.jpg', label: 'Elephant Herd · River Crossing' },
  { id: 'lions', src: '/wildlife-lions.jpg', label: 'African Lions · Green Savanna' },
  { id: 'otters', src: '/bg-world-island.jpg', label: 'River Otters & Swans · Waterfall Cove' },
  { id: 'polar-bears', src: '/wildlife-polar-bears.jpg', label: 'Polar Bears · Arctic Glaciers', isArctic: true },
  { id: 'fox', src: '/bg-missions-meadow.jpg', label: 'Red Fox & Monarchs · Alpine Meadow' },
  { id: 'pandas', src: '/wildlife-pandas.jpg', label: 'Giant Pandas · Bamboo Waterfall' },
  { id: 'heron', src: '/bg-stats-lake.jpg', label: 'Great Blue Heron · Alpine Lake' },
  { id: 'owl', src: '/bg-profile-grove.jpg', label: 'Woodland Owl & Squirrel · Cedar Grove' },
  { id: 'island', src: '/bloom-world-island.jpg', label: 'Emerald Island · Waterfall Oasis' },
];

// Each tab opens on its own signature wildlife habitat, then flows through all 12 scenes in a long shuffled non-repeating sequence
const TAB_OPENERS: Record<PageId, string[]> = {
  home: ['tiger', 'wolves', 'deer', 'pandas', 'elephants', 'lions'],
  world: ['elephants', 'lions', 'otters', 'island', 'tiger', 'wolves'],
  missions: ['polar-bears', 'wolves', 'fox', 'lions', 'tiger', 'elephants'],
  stats: ['pandas', 'heron', 'elephants', 'polar-bears', 'otters', 'deer'],
  profile: ['owl', 'pandas', 'deer', 'polar-bears', 'fox', 'tiger'],
};

const CAMERA_MOTIONS = [
  'cam-pan-right',
  'cam-pan-left',
  'cam-zoom-in',
  'cam-zoom-out',
  'cam-drift-up',
  'cam-drift-diag',
];

function buildLongPlaylist(tab: PageId): WildlifeScene[] {
  const byId = new Map(ALL_SCENES.map((s) => [s.id, s]));
  const openerIds = TAB_OPENERS[tab] || TAB_OPENERS.home;
  const first = openerIds.slice(0, 3).map((id) => byId.get(id)!).filter(Boolean);
  const rest = ALL_SCENES.filter((s) => !first.some((f) => f.id === s.id));
  // Fisher-Yates shuffle the remaining 9 scenes so sequence never feels repetitive
  for (let i = rest.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [rest[i], rest[j]] = [rest[j], rest[i]];
  }
  return [...first, ...rest];
}

export function NatureBackdrop({ activePage }: { activePage: PageId }) {
  const [playlist, setPlaylist] = useState<WildlifeScene[]>(() => buildLongPlaylist(activePage));
  const [index, setIndex] = useState(0);
  const [motionClass, setMotionClass] = useState(CAMERA_MOTIONS[0]);
  const [motionKey, setMotionKey] = useState(0);
  const lastMotionRef = useRef(0);

  // Switch cleanly to this tab's signature wildlife environment when changing tabs
  useEffect(() => {
    setPlaylist(buildLongPlaylist(activePage));
    setIndex(0);
    const nextM = (lastMotionRef.current + 1 + Math.floor(Math.random() * 4)) % CAMERA_MOTIONS.length;
    lastMotionRef.current = nextM;
    setMotionClass(CAMERA_MOTIONS[nextM]);
    setMotionKey((k) => k + 1);
  }, [activePage]);

  const advanceScene = useCallback(() => {
    setIndex((prev) => {
      const next = prev + 1;
      if (next >= playlist.length) {
        // Reshuffle a fresh long sequence avoiding the current scene as the opener
        const currentId = playlist[prev]?.id;
        const fresh = buildLongPlaylist(activePage);
        if (fresh[0]?.id === currentId && fresh.length > 1) {
          [fresh[0], fresh[1]] = [fresh[1], fresh[0]];
        }
        setPlaylist(fresh);
        return 0;
      }
      return next;
    });
    const nextM = (lastMotionRef.current + 1 + Math.floor(Math.random() * 4)) % CAMERA_MOTIONS.length;
    lastMotionRef.current = nextM;
    setMotionClass(CAMERA_MOTIONS[nextM]);
    setMotionKey((k) => k + 1);
  }, [activePage, playlist]);

  // Randomized 17–24s dwell per scene so transitions feel like a living nature documentary, never a short loop
  useEffect(() => {
    const dwellMs = 17000 + Math.floor(Math.random() * 7000);
    const timer = window.setTimeout(advanceScene, dwellMs);
    return () => window.clearTimeout(timer);
  }, [index, motionKey, advanceScene]);

  const activeScene = playlist[index] || ALL_SCENES[0];
  const nextScene = playlist[(index + 1) % playlist.length] || ALL_SCENES[1];

  return (
    <>
      <div className="nature-backdrop" aria-hidden="true">
        {/* Render all scenes in DOM with smooth 3.4s cinema crossfade + per-shot randomized camera movement */}
        {ALL_SCENES.map((scene) => {
          const isCurrent = scene.id === activeScene.id;
          const isPreload = scene.id === nextScene.id;
          return (
            <img
              key={scene.id}
              src={scene.src}
              alt=""
              loading={isCurrent || isPreload ? 'eager' : 'lazy'}
              className={`nature-photo-bg ${isCurrent ? `is-active ${motionClass}` : ''}`}
            />
          );
        })}

        <div className="nature-sun-wash" />
        <WildlifeCanvas isArctic={Boolean(activeScene.isArctic)} />
      </div>

      {/* Tiny transparent floating wildlife scene switcher bubble in top-right */}
      <button
        type="button"
        className="scene-float-bubble"
        title="Glide to next wildlife scene"
        onClick={() => {
          playSoftTap();
          advanceScene();
        }}
      >
        <span>{activeScene.label}</span>
        <RefreshCw size={12} />
      </button>
    </>
  );
}
