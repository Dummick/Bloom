import { useCallback, useEffect, useRef, useState } from 'react';
import { Pause, Play, RefreshCw } from 'lucide-react';
import type { PageId } from '../types/bloom';
import { WildlifeCanvas } from './WildlifeCanvas';
import { playSoftTap } from '../utils/sound';

export interface WildlifeVideoScene {
  id: string;
  label: string;
  videoUrls: string[];
  poster: string;
  durationSec: number;
  isArctic?: boolean;
}

const ALL_SCENES: WildlifeVideoScene[] = [
  {
    id: 'wolf-creek-falls',
    label: 'Wolf Creek Falls · Lush Forest Stream',
    videoUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/transcoded/b/b9/Wolf_Creek_Falls_Trail_(25048477884).webm/Wolf_Creek_Falls_Trail_(25048477884).webm.720p.vp9.webm',
      'https://upload.wikimedia.org/wikipedia/commons/transcoded/b/b9/Wolf_Creek_Falls_Trail_(25048477884).webm/Wolf_Creek_Falls_Trail_(25048477884).webm.480p.vp9.webm',
      'https://upload.wikimedia.org/wikipedia/commons/b/b9/Wolf_Creek_Falls_Trail_(25048477884).webm',
    ],
    poster: '/bg-home-forest.jpg',
    durationSec: 28,
  },
  {
    id: 'siberian-tiger',
    label: 'Siberian Tiger · Forest Prowl',
    videoUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/transcoded/8/85/Siberian_tiger_(Panthera_tigris_altaica).webm/Siberian_tiger_(Panthera_tigris_altaica).webm.720p.vp9.webm',
      'https://upload.wikimedia.org/wikipedia/commons/transcoded/8/85/Siberian_tiger_(Panthera_tigris_altaica).webm/Siberian_tiger_(Panthera_tigris_altaica).webm.480p.vp9.webm',
      'https://upload.wikimedia.org/wikipedia/commons/8/85/Siberian_tiger_(Panthera_tigris_altaica).webm',
    ],
    poster: '/wildlife-tiger.jpg',
    durationSec: 109,
  },
  {
    id: 'little-applegate-river',
    label: 'Little Applegate River · Woodland Rapids',
    videoUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/transcoded/d/d1/Little_Applegate_River_(50857222626).webm/Little_Applegate_River_(50857222626).webm.1080p.vp9.webm',
      'https://upload.wikimedia.org/wikipedia/commons/transcoded/d/d1/Little_Applegate_River_(50857222626).webm/Little_Applegate_River_(50857222626).webm.480p.vp9.webm',
    ],
    poster: '/bg-home-forest.jpg',
    durationSec: 63,
  },
  {
    id: 'iberian-wolf',
    label: 'Wild Wolf · Mountain Forest',
    videoUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/transcoded/f/f5/Lobo_ib%C3%A9rico_macho_marcando-Iberian_wolf_male_marking_territory%2C_Galicia.webm/Lobo_ib%C3%A9rico_macho_marcando-Iberian_wolf_male_marking_territory%2C_Galicia.webm.720p.vp9.webm',
      'https://upload.wikimedia.org/wikipedia/commons/transcoded/f/f5/Lobo_ib%C3%A9rico_macho_marcando-Iberian_wolf_male_marking_territory%2C_Galicia.webm/Lobo_ib%C3%A9rico_macho_marcando-Iberian_wolf_male_marking_territory%2C_Galicia.webm.480p.vp9.webm',
      'https://upload.wikimedia.org/wikipedia/commons/f/f5/Lobo_ib%C3%A9rico_macho_marcando-Iberian_wolf_male_marking_territory%2C_Galicia.webm',
    ],
    poster: '/wildlife-wolves.jpg',
    durationSec: 35,
  },
  {
    id: 'clackamas-falls',
    label: 'Clackamas River · Forest Waterfall',
    videoUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/transcoded/8/8c/South_Fork_Clackamas_Wild_and_Scenic_River_(28539305236).webm/South_Fork_Clackamas_Wild_and_Scenic_River_(28539305236).webm.720p.vp9.webm',
      'https://upload.wikimedia.org/wikipedia/commons/transcoded/8/8c/South_Fork_Clackamas_Wild_and_Scenic_River_(28539305236).webm/South_Fork_Clackamas_Wild_and_Scenic_River_(28539305236).webm.480p.vp9.webm',
      'https://upload.wikimedia.org/wikipedia/commons/8/8c/South_Fork_Clackamas_Wild_and_Scenic_River_(28539305236).webm',
    ],
    poster: '/bg-world-island.jpg',
    durationSec: 14,
  },
  {
    id: 'nature-cinematography',
    label: 'Wild Streams & Leaves · Forest Cinema',
    videoUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/transcoded/4/46/4K_Nature_Cinematography_recorded_with_Nikon_D5300.webm/4K_Nature_Cinematography_recorded_with_Nikon_D5300.webm.720p.vp9.webm',
      'https://upload.wikimedia.org/wikipedia/commons/transcoded/4/46/4K_Nature_Cinematography_recorded_with_Nikon_D5300.webm/4K_Nature_Cinematography_recorded_with_Nikon_D5300.webm.480p.vp9.webm',
    ],
    poster: '/bloom-world-island.jpg',
    durationSec: 137,
  },
  {
    id: 'elephants-crossing',
    label: 'Savanna Elephants · River Crossing',
    videoUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/transcoded/7/72/Savanna_Elephants_(Loxodonta_africana)_crossing_..._(Video_JC_PLE).webm/Savanna_Elephants_(Loxodonta_africana)_crossing_..._(Video_JC_PLE).webm.720p.vp9.webm',
      'https://upload.wikimedia.org/wikipedia/commons/transcoded/7/72/Savanna_Elephants_(Loxodonta_africana)_crossing_..._(Video_JC_PLE).webm/Savanna_Elephants_(Loxodonta_africana)_crossing_..._(Video_JC_PLE).webm.480p.vp9.webm',
      'https://upload.wikimedia.org/wikipedia/commons/7/72/Savanna_Elephants_(Loxodonta_africana)_crossing_..._(Video_JC_PLE).webm',
    ],
    poster: '/wildlife-elephants.jpg',
    durationSec: 24,
  },
  {
    id: 'elephants-bathing',
    label: 'Savanna Elephants · Waterhole Splash',
    videoUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/transcoded/b/bc/Savanna_Elephants_(Loxodonta_africana)_bathing_....webm/Savanna_Elephants_(Loxodonta_africana)_bathing_....webm.720p.vp9.webm',
      'https://upload.wikimedia.org/wikipedia/commons/transcoded/b/bc/Savanna_Elephants_(Loxodonta_africana)_bathing_....webm/Savanna_Elephants_(Loxodonta_africana)_bathing_....webm.480p.vp9.webm',
      'https://upload.wikimedia.org/wikipedia/commons/b/bc/Savanna_Elephants_(Loxodonta_africana)_bathing_....webm',
    ],
    poster: '/wildlife-elephants.jpg',
    durationSec: 23,
  },
  {
    id: 'lion-cubs',
    label: 'Serengeti Lion Cubs · Green Plains',
    videoUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/2/2d/Lion_cubs_(Panthera_leo).webm',
      'https://upload.wikimedia.org/wikipedia/commons/transcoded/2/2d/Lion_cubs_(Panthera_leo).webm/Lion_cubs_(Panthera_leo).webm.480p.vp9.webm',
    ],
    poster: '/wildlife-lions.jpg',
    durationSec: 53,
  },
  {
    id: 'african-lion',
    label: 'African Lion · Kruger Savanna',
    videoUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/transcoded/5/5d/Lion_(Panthera_leo).webm/Lion_(Panthera_leo).webm.720p.vp9.webm',
      'https://upload.wikimedia.org/wikipedia/commons/transcoded/5/5d/Lion_(Panthera_leo).webm/Lion_(Panthera_leo).webm.480p.vp9.webm',
      'https://upload.wikimedia.org/wikipedia/commons/5/5d/Lion_(Panthera_leo).webm',
    ],
    poster: '/wildlife-lions.jpg',
    durationSec: 17,
  },
  {
    id: 'white-lions',
    label: 'White Lions · Savanna Pride',
    videoUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/transcoded/d/d5/Affectionate_lions.webm/Affectionate_lions.webm.720p.vp9.webm',
      'https://upload.wikimedia.org/wikipedia/commons/d/d5/Affectionate_lions.webm',
    ],
    poster: '/wildlife-lions.jpg',
    durationSec: 29,
  },
  {
    id: 'polar-bears-alaska',
    label: 'Polar Bears · Wild Alaska Coast',
    videoUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/transcoded/4/4b/Polar_bears_in_Alaska.webm/Polar_bears_in_Alaska.webm.1080p.vp9.webm',
      'https://upload.wikimedia.org/wikipedia/commons/transcoded/4/4b/Polar_bears_in_Alaska.webm/Polar_bears_in_Alaska.webm.720p.vp9.webm',
      'https://upload.wikimedia.org/wikipedia/commons/4/4b/Polar_bears_in_Alaska.webm',
    ],
    poster: '/wildlife-polar-bears.jpg',
    durationSec: 20,
    isArctic: true,
  },
  {
    id: 'polar-bear-cub',
    label: 'Polar Bear Cub · Arctic Play',
    videoUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/transcoded/f/f5/Polar_bear_Anori_Wuppertal_Zoo.webm/Polar_bear_Anori_Wuppertal_Zoo.webm.720p.vp9.webm',
      'https://upload.wikimedia.org/wikipedia/commons/transcoded/f/f5/Polar_bear_Anori_Wuppertal_Zoo.webm/Polar_bear_Anori_Wuppertal_Zoo.webm.480p.vp9.webm',
      'https://upload.wikimedia.org/wikipedia/commons/f/f5/Polar_bear_Anori_Wuppertal_Zoo.webm',
    ],
    poster: '/wildlife-polar-bears.jpg',
    durationSec: 42,
    isArctic: true,
  },
  {
    id: 'giant-panda-bamboo',
    label: 'Giant Panda · Bamboo Grove',
    videoUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/transcoded/c/cf/Panda_San_Diego_Zoo.ogv/Panda_San_Diego_Zoo.ogv.720p.vp9.webm',
      'https://upload.wikimedia.org/wikipedia/commons/transcoded/c/cf/Panda_San_Diego_Zoo.ogv/Panda_San_Diego_Zoo.ogv.480p.vp9.webm',
    ],
    poster: '/wildlife-pandas.jpg',
    durationSec: 43,
  },
  {
    id: 'giant-panda-play',
    label: 'Giant Panda · Forest Glade',
    videoUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/transcoded/1/1c/Giant_panda_(Ailuropoda_melanoleuca)_in_a_zoo.webm/Giant_panda_(Ailuropoda_melanoleuca)_in_a_zoo.webm.1080p.vp9.webm',
      'https://upload.wikimedia.org/wikipedia/commons/1/1c/Giant_panda_(Ailuropoda_melanoleuca)_in_a_zoo.webm',
    ],
    poster: '/wildlife-pandas.jpg',
    durationSec: 39,
  },
  {
    id: 'brown-bear',
    label: 'Grizzly Brown Bear · Wild Riverbank',
    videoUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/transcoded/5/5a/Brown_Bear_(Ursus_arctos).webm/Brown_Bear_(Ursus_arctos).webm.720p.vp9.webm',
      'https://upload.wikimedia.org/wikipedia/commons/transcoded/5/5a/Brown_Bear_(Ursus_arctos).webm/Brown_Bear_(Ursus_arctos).webm.1080p.vp9.webm',
      'https://upload.wikimedia.org/wikipedia/commons/5/5a/Brown_Bear_(Ursus_arctos).webm',
    ],
    poster: '/bg-profile-grove.jpg',
    durationSec: 40,
  },
  {
    id: 'roosevelt-elk',
    label: 'Roosevelt Elk Herd · Green Valley',
    videoUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/transcoded/f/f5/Roosevelt_elk_(Cervus_canadensis_roosevelti).webm/Roosevelt_elk_(Cervus_canadensis_roosevelti).webm.720p.vp9.webm',
      'https://upload.wikimedia.org/wikipedia/commons/transcoded/f/f5/Roosevelt_elk_(Cervus_canadensis_roosevelti).webm/Roosevelt_elk_(Cervus_canadensis_roosevelti).webm.480p.vp9.webm',
      'https://upload.wikimedia.org/wikipedia/commons/f/f5/Roosevelt_elk_(Cervus_canadensis_roosevelti).webm',
    ],
    poster: '/bg-missions-meadow.jpg',
    durationSec: 49,
  },
  {
    id: 'forest-deer',
    label: 'White-Tailed Deer · Mountain Meadow',
    videoUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/transcoded/e/e5/Venezuelan_white-tailed_deer_(Odocoileus_lasiotis).webm/Venezuelan_white-tailed_deer_(Odocoileus_lasiotis).webm.720p.vp9.webm',
      'https://upload.wikimedia.org/wikipedia/commons/transcoded/e/e5/Venezuelan_white-tailed_deer_(Odocoileus_lasiotis).webm/Venezuelan_white-tailed_deer_(Odocoileus_lasiotis).webm.480p.vp9.webm',
      'https://upload.wikimedia.org/wikipedia/commons/e/e5/Venezuelan_white-tailed_deer_(Odocoileus_lasiotis).webm',
    ],
    poster: '/bg-profile-grove.jpg',
    durationSec: 80,
  },
  {
    id: 'cosumnes-birds',
    label: 'Cosumnes River · Migrating Waterfowl',
    videoUrls: [
      'https://upload.wikimedia.org/wikipedia/commons/transcoded/6/66/Cosumnes_River_Preserve_(38396309891).webm/Cosumnes_River_Preserve_(38396309891).webm.720p.vp9.webm',
      'https://upload.wikimedia.org/wikipedia/commons/transcoded/6/66/Cosumnes_River_Preserve_(38396309891).webm/Cosumnes_River_Preserve_(38396309891).webm.480p.vp9.webm',
      'https://upload.wikimedia.org/wikipedia/commons/6/66/Cosumnes_River_Preserve_(38396309891).webm',
    ],
    poster: '/bg-stats-lake.jpg',
    durationSec: 10,
  },
];

// Each tab opens on its own distinct real-video wildlife & nature environment, then streams through all 19 clips in a long shuffled non-repeating sequence
const TAB_OPENERS: Record<PageId, string[]> = {
  home: ['clackamas-falls', 'siberian-tiger', 'nature-cinematography', 'iberian-wolf', 'little-applegate-river'],
  world: ['elephants-crossing', 'lion-cubs', 'elephants-bathing', 'african-lion', 'clackamas-falls'],
  missions: ['polar-bears-alaska', 'iberian-wolf', 'polar-bear-cub', 'roosevelt-elk', 'white-lions'],
  stats: ['giant-panda-bamboo', 'brown-bear', 'giant-panda-play', 'cosumnes-birds', 'forest-deer'],
  profile: ['forest-deer', 'brown-bear', 'siberian-tiger', 'clackamas-falls', 'giant-panda-bamboo'],
};

function buildLongVideoPlaylist(tab: PageId): WildlifeVideoScene[] {
  const byId = new Map(ALL_SCENES.map((s) => [s.id, s]));
  const openerIds = TAB_OPENERS[tab] || TAB_OPENERS.home;
  const openers = openerIds.slice(0, 4).map((id) => byId.get(id)!).filter(Boolean);
  const rest = ALL_SCENES.filter((s) => !openers.some((o) => o.id === s.id));
  // Fisher-Yates shuffle the remaining 15 live-action videos so playback stays fresh for a long time
  for (let i = rest.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [rest[i], rest[j]] = [rest[j], rest[i]];
  }
  return [...openers, ...rest];
}

interface DeckSlot {
  scene: WildlifeVideoScene;
  loadId: number;
  ready: boolean;
}

export function NatureBackdrop({ activePage }: { activePage: PageId }) {
  const initialPlaylistRef = useRef<WildlifeVideoScene[] | null>(null);
  if (!initialPlaylistRef.current) {
    initialPlaylistRef.current = buildLongVideoPlaylist(activePage);
  }

  const [playlist, setPlaylist] = useState<WildlifeVideoScene[]>(initialPlaylistRef.current);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const playlistRef = useRef<WildlifeVideoScene[]>(playlist);
  const indexRef = useRef<number>(0);
  playlistRef.current = playlist;
  indexRef.current = index;

  // Dual-deck seamless video player (Deck 0 & Deck 1 crossfade into each other)
  const [activeDeck, setActiveDeck] = useState<0 | 1>(0);
  const [decks, setDecks] = useState<[DeckSlot | null, DeckSlot | null]>([
    { scene: initialPlaylistRef.current[0], loadId: 1, ready: false },
    null,
  ]);

  const videoRefs = useRef<[HTMLVideoElement | null, HTMLVideoElement | null]>([null, null]);
  const loadCounterRef = useRef(1);
  const activeDeckRef = useRef<0 | 1>(0);
  const clipTimerRef = useRef<number | null>(null);
  const stallTimerRef = useRef<number | null>(null);

  const activeScene = playlist[index] || ALL_SCENES[0];

  const loadIntoNextDeck = useCallback((scene: WildlifeVideoScene) => {
    const targetDeck: 0 | 1 = activeDeckRef.current === 0 ? 1 : 0;
    loadCounterRef.current += 1;
    const nextLoadId = loadCounterRef.current;

    setDecks((prev) => {
      const updated: [DeckSlot | null, DeckSlot | null] = [...prev];
      updated[targetDeck] = { scene, loadId: nextLoadId, ready: false };
      return updated;
    });
  }, []);

  // Switch cleanly to this tab's signature wildlife environment when changing tabs
  const firstMountRef = useRef(true);
  useEffect(() => {
    if (firstMountRef.current) {
      firstMountRef.current = false;
      return;
    }
    const fresh = buildLongVideoPlaylist(activePage);
    playlistRef.current = fresh;
    indexRef.current = 0;
    setPlaylist(fresh);
    setIndex(0);
    if (fresh[0]) {
      loadIntoNextDeck(fresh[0]);
    }
  }, [activePage, loadIntoNextDeck]);

  const advanceScene = useCallback(() => {
    const currList = playlistRef.current;
    const prevIdx = indexRef.current;
    const nextIdx = prevIdx + 1;

    if (nextIdx >= currList.length) {
      const currentId = currList[prevIdx]?.id;
      const fresh = buildLongVideoPlaylist(activePage);
      if (fresh[0]?.id === currentId && fresh.length > 1) {
        [fresh[0], fresh[1]] = [fresh[1], fresh[0]];
      }
      playlistRef.current = fresh;
      indexRef.current = 0;
      setPlaylist(fresh);
      setIndex(0);
      if (fresh[0]) loadIntoNextDeck(fresh[0]);
      return;
    }

    indexRef.current = nextIdx;
    setIndex(nextIdx);
    const nextScene = currList[nextIdx];
    if (nextScene) loadIntoNextDeck(nextScene);
  }, [activePage, loadIntoNextDeck]);

  // Keep active video element synced with paused state
  useEffect(() => {
    const currentVideo = videoRefs.current[activeDeck];
    if (!currentVideo) return;
    if (paused) {
      currentVideo.pause();
    } else {
      currentVideo.play().catch(() => {
        /* autoplay fallback handled gracefully */
      });
    }
  }, [paused, activeDeck]);

  // Cap very long videos (e.g. 1–2 min clips) to 26–32s slices so wildlife & nature keep evolving smoothly
  useEffect(() => {
    if (clipTimerRef.current) window.clearTimeout(clipTimerRef.current);
    if (paused) return undefined;

    const maxPlaySec = Math.min(Math.max(activeScene.durationSec, 14), 32);
    clipTimerRef.current = window.setTimeout(() => {
      advanceScene();
    }, maxPlaySec * 1000);

    return () => {
      if (clipTimerRef.current) window.clearTimeout(clipTimerRef.current);
    };
  }, [activeScene, index, paused, advanceScene]);

  // Watchdog: if a newly requested video takes > 9.5s to start playing, skip seamlessly to next video
  useEffect(() => {
    if (stallTimerRef.current) window.clearTimeout(stallTimerRef.current);
    if (paused) return undefined;

    const currentSlot = decks[activeDeck];
    const otherDeck: 0 | 1 = activeDeck === 0 ? 1 : 0;
    const pendingSlot = decks[otherDeck];

    const isLoadingPending = pendingSlot && pendingSlot.loadId === loadCounterRef.current && !pendingSlot.ready;
    const isInitialUnready = currentSlot && !currentSlot.ready;

    if (isLoadingPending || isInitialUnready) {
      stallTimerRef.current = window.setTimeout(() => {
        advanceScene();
      }, 9500);
    }

    return () => {
      if (stallTimerRef.current) window.clearTimeout(stallTimerRef.current);
    };
  }, [decks, activeDeck, paused, advanceScene]);

  const handleLoadedMetadata = (deckIdx: 0 | 1, slot: DeckSlot) => {
    const vid = videoRefs.current[deckIdx];
    if (!vid) return;
    // On long videos (> 50s), jump to a random segment so repeated viewings never look the same
    if (Number.isFinite(vid.duration) && vid.duration > 50) {
      const maxStart = Math.max(0, vid.duration - 32);
      const startAt = Math.random() > 0.35 ? Math.floor(Math.random() * maxStart) : 0;
      if (startAt > 2) {
        try {
          vid.currentTime = startAt;
        } catch {
          /* ignore seek before buffer */
        }
      }
    }
    if (!paused && slot.loadId === loadCounterRef.current) {
      vid.play().catch(() => {
        /* ignore */
      });
    }
  };

  const handleVideoPlaying = (deckIdx: 0 | 1, slot: DeckSlot) => {
    if (slot.loadId !== loadCounterRef.current) return;

    setDecks((prev) => {
      const updated: [DeckSlot | null, DeckSlot | null] = [...prev];
      const existing = updated[deckIdx];
      if (existing && existing.loadId === slot.loadId && !existing.ready) {
        updated[deckIdx] = { ...existing, ready: true };
        return updated;
      }
      return prev;
    });

    if (activeDeckRef.current !== deckIdx) {
      const oldDeck = activeDeckRef.current;
      activeDeckRef.current = deckIdx;
      setActiveDeck(deckIdx);
      // Pause old deck right after crossfade finishes so CPU stays super low
      window.setTimeout(() => {
        if (activeDeckRef.current !== oldDeck) {
          videoRefs.current[oldDeck]?.pause();
        }
      }, 2100);
    }
  };

  const handleVideoEnded = (deckIdx: 0 | 1, slot: DeckSlot) => {
    if (deckIdx === activeDeckRef.current && slot.loadId === loadCounterRef.current && !paused) {
      advanceScene();
    }
  };

  const handleLastSourceError = (slot: DeckSlot) => {
    if (slot.loadId === loadCounterRef.current) {
      advanceScene();
    }
  };

  const anyVideoReady = Boolean(decks[activeDeck]?.ready);

  return (
    <>
      <div className="nature-backdrop" aria-hidden="true">
        {/* Instant lush photorealistic fallback poster underneath while video buffers */}
        <img
          src={activeScene.poster}
          alt=""
          className={`nature-poster-fallback ${anyVideoReady ? 'is-hidden' : 'is-visible'}`}
        />

        {/* Dual-deck real HD live-action HTML5 video engine with seamless cinema crossfade */}
        {([0, 1] as const).map((deckIdx) => {
          const slot = decks[deckIdx];
          if (!slot) return null;
          const isVisible = activeDeck === deckIdx && slot.ready;
          const lastIdx = slot.scene.videoUrls.length - 1;
          return (
            <video
              key={`${deckIdx}-${slot.loadId}-${slot.scene.id}`}
              ref={(el) => {
                videoRefs.current[deckIdx] = el;
              }}
              className={`nature-video-layer ${isVisible ? 'is-active' : ''}`}
              autoPlay={!paused}
              muted
              playsInline
              preload="auto"
              poster={slot.scene.poster}
              onLoadedMetadata={() => handleLoadedMetadata(deckIdx, slot)}
              onCanPlay={() => {
                const v = videoRefs.current[deckIdx];
                if (v && !paused) {
                  v.play().catch(() => {});
                }
              }}
              onPlaying={() => handleVideoPlaying(deckIdx, slot)}
              onEnded={() => handleVideoEnded(deckIdx, slot)}
            >
              {slot.scene.videoUrls.map((url, idx) => (
                <source
                  key={url}
                  src={url}
                  type="video/webm"
                  onError={idx === lastIdx ? () => handleLastSourceError(slot) : undefined}
                />
              ))}
            </video>
          );
        })}

        <div className="nature-sun-wash" />
        <WildlifeCanvas isArctic={Boolean(activeScene.isArctic)} />
      </div>

      {/* Tiny clear transparent glass live-video controller bubble in top-right */}
      <div className="scene-float-cluster" role="region" aria-label="Background wildlife video controls">
        <button
          type="button"
          className="scene-float-bubble"
          title="Next live wildlife video"
          onClick={() => {
            playSoftTap();
            advanceScene();
          }}
        >
          <span className={`scene-live-dot ${paused ? 'is-paused' : ''}`} aria-hidden="true" />
          <span>{activeScene.label}</span>
          <RefreshCw size={12} />
        </button>

        <button
          type="button"
          className="scene-float-icon-btn"
          title={paused ? 'Resume wildlife video' : 'Pause wildlife video'}
          aria-label={paused ? 'Resume wildlife video' : 'Pause wildlife video'}
          onClick={() => {
            playSoftTap();
            setPaused((p) => !p);
          }}
        >
          {paused ? <Play size={12} /> : <Pause size={12} />}
        </button>
      </div>
    </>
  );
}
