/**
 * Fondo de bar sencillo: tono marrón con resplandor dorado y viñeta.
 * Es solo decoración, se dibuja una vez en el servidor.
 */
export function BarBackground() {
  return (
    <div className="bar-bg" aria-hidden="true">
      <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
        <defs>
          <filter id="bokeh-blur" x="-10%" y="-10%" width="120%" height="120%">
            <feGaussianBlur stdDeviation="9" />
          </filter>
          <filter id="light-blur" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="5" />
          </filter>
          <radialGradient id="glow-left" cx="0.12" cy="0.22" r="0.55">
            <stop offset="0" stopColor="#f2b84b" stopOpacity="0.5" />
            <stop offset="1" stopColor="#f2b84b" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="glow-right" cx="0.88" cy="0.3" r="0.45">
            <stop offset="0" stopColor="#c98a2b" stopOpacity="0.32" />
            <stop offset="1" stopColor="#c98a2b" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="1600" height="900" fill="#0b0705" />
        <rect width="1600" height="900" fill="url(#glow-left)" />
        <rect width="1600" height="900" fill="url(#glow-right)" />
      </svg>
      <div className="bar-bg-vignette" />
    </div>
  );
}
