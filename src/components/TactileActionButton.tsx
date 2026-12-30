import { useEffect, useRef, useState } from 'react';
import { playStartClick, playStopClick } from '../utils/sound';

interface TactileActionButtonProps {
  id?: string;
  variant: 'start' | 'stop';
  disabled?: boolean;
  onClick: () => void | Promise<void>;
  children: React.ReactNode;
}

interface Burst {
  id: number;
}

export function TactileActionButton({
  id,
  variant,
  disabled = false,
  onClick,
  children,
}: TactileActionButtonProps) {
  const [pressed, setPressed] = useState(false);
  const [bursts, setBursts] = useState<Burst[]>([]);
  const burstCounter = useRef(0);

  useEffect(() => {
    if (bursts.length === 0) return;
    const t = window.setTimeout(() => {
      setBursts((prev) => prev.slice(1));
    }, 650);
    return () => window.clearTimeout(t);
  }, [bursts]);

  const handleClick = () => {
    if (disabled) return;
    if (variant === 'start') {
      playStartClick();
    } else {
      playStopClick();
    }

    setPressed(true);
    window.setTimeout(() => setPressed(false), 180);

    burstCounter.current += 1;
    const nextId = burstCounter.current;
    setBursts((prev) => [...prev.slice(-2), { id: nextId }]);

    void onClick();
  };

  return (
    <span className="tactile-btn-wrap">
      <button
        id={id}
        type="button"
        disabled={disabled}
        className={`tactile-btn tactile-btn-${variant} ${pressed ? 'is-clicked' : ''}`}
        onClick={handleClick}
      >
        <span className="tactile-btn-gloss" aria-hidden="true" />
        <span className="tactile-btn-content">{children}</span>
      </button>

      {/* Expanding sunlit ring + sprouting leaf/sparkle burst on click */}
      {bursts.map((b) => (
        <span key={b.id} className="tactile-burst-layer" aria-hidden="true">
          <span className={`tactile-ripple tactile-ripple-${variant}`} />
          <span className="tactile-particle p1" />
          <span className="tactile-particle p2" />
          <span className="tactile-particle p3" />
          <span className="tactile-particle p4" />
          <span className="tactile-particle p5" />
          <span className="tactile-particle p6" />
          <span className="tactile-particle p7" />
          <span className="tactile-particle p8" />
        </span>
      ))}
    </span>
  );
}
