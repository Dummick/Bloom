export function NatureBackdrop() {
  return (
    <div className="nature-backdrop" aria-hidden="true">
      {/* Real photorealistic lush emerald forest & rushing stream */}
      <img
        src="/forest-stream-bg.jpg"
        alt=""
        className="nature-photo-bg"
      />
      {/* Gentle sunlit depth & subtle animated water shimmer over the stream */}
      <div className="nature-sun-wash" />
      <div className="nature-stream-shimmer" />

      {/* Subtle sunlit pollen motes drifting gently through the sunbeams */}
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
