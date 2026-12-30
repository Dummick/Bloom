import type { PageId } from '../types/bloom';

const SCENES: { id: PageId; src: string; position: string }[] = [
  { id: 'home', src: '/bg-home-forest.jpg', position: 'center 55%' },
  { id: 'world', src: '/bg-world-island.jpg', position: 'center 60%' },
  { id: 'missions', src: '/bg-missions-meadow.jpg', position: 'center 55%' },
  { id: 'stats', src: '/bg-stats-lake.jpg', position: 'center 60%' },
  { id: 'profile', src: '/bg-profile-grove.jpg', position: 'center 55%' },
];

export function NatureBackdrop({ activePage }: { activePage: PageId }) {
  return (
    <div className="nature-backdrop" aria-hidden="true">
      {SCENES.map((scene) => (
        <img
          key={scene.id}
          src={scene.src}
          alt=""
          className={`nature-photo-bg ${activePage === scene.id ? 'is-active' : ''}`}
          style={{ objectPosition: scene.position }}
        />
      ))}

      {/* Subtle sunlit depth & water shimmer without obscuring the wildlife */}
      <div className="nature-sun-wash" />
      <div className="nature-stream-shimmer" />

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
