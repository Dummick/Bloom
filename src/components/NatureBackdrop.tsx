import { useEffect, useRef, useState } from 'react';
import { Pause, Play, RefreshCw } from 'lucide-react';
import type { PageId } from '../types/bloom';
import { playSoftTap } from '../utils/sound';

export interface CalmNatureScene {
  id: string;
  label: string;
  sources: { src: string; type: string }[];
  poster: string;
}

// Steady-camera, sunny, peaceful pure-nature hardware-decoded H.264 MP4 loops (zero zoos, zero manmade items)
const CALM_SCENES: CalmNatureScene[] = [
  {
    id: 'sunlit-stream',
    label: 'Sunlit Forest Stream',
    sources: [
      { src: 'https://assets.mixkit.co/videos/529/529-720.mp4', type: 'video/mp4' },
      { src: 'https://assets.mixkit.co/videos/preview/mixkit-forest-stream-in-the-sunlight-529-large.mp4', type: 'video/mp4' },
      {
        src: 'https://upload.wikimedia.org/wikipedia/commons/transcoded/4/41/American_River_at_Coloma_-_Sarah_Stierch_-_Aug_2019.ogv/American_River_at_Coloma_-_Sarah_Stierch_-_Aug_2019.ogv.480p.vp9.webm',
        type: 'video/webm',
      },
    ],
    poster: '/bg-home-forest.jpg',
  },
  {
    id: 'sunny-waterfall',
    label: 'Sunny Forest Waterfall',
    sources: [
      { src: 'https://assets.mixkit.co/videos/8088/8088-720.mp4', type: 'video/mp4' },
      { src: 'https://assets.mixkit.co/videos/preview/mixkit-landscape-shot-of-a-waterfall-8088-large.mp4', type: 'video/mp4' },
      {
        src: 'https://upload.wikimedia.org/wikipedia/commons/transcoded/8/8c/South_Fork_Clackamas_Wild_and_Scenic_River_(28539305236).webm/South_Fork_Clackamas_Wild_and_Scenic_River_(28539305236).webm.480p.vp9.webm',
        type: 'video/webm',
      },
    ],
    poster: '/bg-world-island.jpg',
  },
  {
    id: 'emerald-river',
    label: 'Emerald Woodland River',
    sources: [
      { src: 'https://assets.mixkit.co/videos/22374/22374-720.mp4', type: 'video/mp4' },
      { src: 'https://assets.mixkit.co/videos/preview/mixkit-river-and-forest-in-vietnam-22374-large.mp4', type: 'video/mp4' },
      {
        src: 'https://upload.wikimedia.org/wikipedia/commons/transcoded/4/41/American_River_at_Coloma_-_Sarah_Stierch_-_Aug_2019.ogv/American_River_at_Coloma_-_Sarah_Stierch_-_Aug_2019.ogv.480p.vp9.webm',
        type: 'video/webm',
      },
    ],
    poster: '/bg-missions-meadow.jpg',
  },
  {
    id: 'mountain-lake',
    label: 'Sunny Mountain Lake',
    sources: [
      { src: 'https://assets.mixkit.co/videos/4249/4249-720.mp4', type: 'video/mp4' },
      { src: 'https://assets.mixkit.co/videos/preview/mixkit-aerial-panorama-of-a-landscape-with-mountains-and-a-lake-4249-large.mp4', type: 'video/mp4' },
      {
        src: 'https://upload.wikimedia.org/wikipedia/commons/transcoded/4/41/American_River_at_Coloma_-_Sarah_Stierch_-_Aug_2019.ogv/American_River_at_Coloma_-_Sarah_Stierch_-_Aug_2019.ogv.480p.vp9.webm',
        type: 'video/webm',
      },
    ],
    poster: '/bg-stats-lake.jpg',
  },
  {
    id: 'sunlit-water',
    label: 'Calm Sunlit Water',
    sources: [
      { src: 'https://assets.mixkit.co/videos/1164/1164-720.mp4', type: 'video/mp4' },
      { src: 'https://assets.mixkit.co/videos/preview/mixkit-waves-in-the-water-1164-large.mp4', type: 'video/mp4' },
      {
        src: 'https://upload.wikimedia.org/wikipedia/commons/transcoded/4/41/American_River_at_Coloma_-_Sarah_Stierch_-_Aug_2019.ogv/American_River_at_Coloma_-_Sarah_Stierch_-_Aug_2019.ogv.480p.vp9.webm',
        type: 'video/webm',
      },
    ],
    poster: '/bg-profile-grove.jpg',
  },
];

const TAB_DEFAULT_INDEX: Record<PageId, number> = {
  home: 0,
  world: 1,
  missions: 2,
  stats: 3,
  profile: 4,
};

export function NatureBackdrop({ activePage }: { activePage: PageId }) {
  const [sceneIndex, setSceneIndex] = useState<number>(() => TAB_DEFAULT_INDEX[activePage] ?? 0);
  const [videoReady, setVideoReady] = useState(false);
  const [paused, setPaused] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  // Set each tab to its own calm sunny nature backdrop without jarring auto-cuts
  useEffect(() => {
    setSceneIndex(TAB_DEFAULT_INDEX[activePage] ?? 0);
    setVideoReady(false);
  }, [activePage]);

  const scene = CALM_SCENES[sceneIndex] || CALM_SCENES[0];

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (paused) {
      v.pause();
    } else {
      v.play().catch(() => {
        /* browser autoplay fallback handled by poster */
      });
    }
  }, [paused, scene.id]);

  const handleNextScene = () => {
    playSoftTap();
    setVideoReady(false);
    setSceneIndex((prev) => (prev + 1) % CALM_SCENES.length);
  };

  return (
    <>
      <div className="nature-backdrop" aria-hidden="true">
        {/* Instant sunny nature backdrop underneath while the lightweight H.264 stream buffers */}
        <img
          src={scene.poster}
          alt=""
          className={`nature-poster-fallback ${videoReady ? 'is-hidden' : 'is-visible'}`}
        />

        {/* Single hardware-decoded calm sunny looping background video (zero dual-deck lag) */}
        <video
          key={scene.id}
          ref={videoRef}
          className={`nature-video-layer ${videoReady ? 'is-active' : ''}`}
          autoPlay={!paused}
          loop
          muted
          playsInline
          preload="auto"
          disablePictureInPicture
          poster={scene.poster}
          onCanPlay={() => {
            const v = videoRef.current;
            if (!v) return;
            v.playbackRate = 0.85; // slightly calmer, gentler peaceful motion
            if (!paused) {
              v.play().catch(() => {});
            }
          }}
          onPlaying={() => setVideoReady(true)}
        >
          {scene.sources.map((s) => (
            <source key={s.src} src={s.src} type={s.type} />
          ))}
        </video>

        {/* Subtle warm sunny glow so every frame stays bright and cheerful */}
        <div className="nature-sun-wash" />
      </div>

      {/* Tiny unobtrusive background switcher + pause control in top-right */}
      <div className="scene-float-cluster" role="region" aria-label="Background nature controls">
        <button
          type="button"
          className="scene-float-bubble"
          title="Switch calm nature view"
          onClick={handleNextScene}
        >
          <span>{scene.label}</span>
          <RefreshCw size={12} />
        </button>

        <button
          type="button"
          className="scene-float-icon-btn"
          title={paused ? 'Resume background video' : 'Pause background video'}
          aria-label={paused ? 'Resume background video' : 'Pause background video'}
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
