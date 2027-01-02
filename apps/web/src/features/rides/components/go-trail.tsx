const MOST_SPARKS = 6;
const FIRST_ANGLE = 165;
const CENTRE = 26;
const RADIUS = 29.5;

const onRim = (degrees: number) => {
  const radians = (degrees * Math.PI) / 180;
  return { x: CENTRE + RADIUS * Math.cos(radians), y: CENTRE + RADIUS * Math.sin(radians) };
};

const spark = ({ x, y }: { x: number; y: number }, r: number) =>
  `M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z`;

/** Drawn round a ride's picture: one spark for each go, up to what fits beside the plus. */
export function GoTrail({ goes }: { goes: number }) {
  const angles = Array.from(
    { length: Math.min(goes, MOST_SPARKS) },
    (_, go) => FIRST_ANGLE + go * 30,
  );
  const start = onRim(FIRST_ANGLE);
  const end = onRim(FIRST_ANGLE + Math.max(1, angles.length - 1) * 30);
  return (
    <svg
      aria-hidden="true"
      data-goes={angles.length}
      viewBox="0 0 52 52"
      className="pointer-events-none absolute inset-0 size-[52px] overflow-visible"
    >
      <path
        d={`M${start.x} ${start.y}A${RADIUS} ${RADIUS} 0 0 1 ${end.x} ${end.y}`}
        fill="none"
        strokeWidth="1.6"
        strokeLinecap="round"
        className="stroke-sunset-start opacity-60"
      />
      {angles.map((angle, go) => (
        <path
          key={angle}
          d={spark(onRim(angle), 3.5 + go * 0.5)}
          strokeWidth="1.6"
          paintOrder="stroke"
          className={`stroke-surface ${go % 2 ? "fill-sunset-middle" : "fill-sunset-start"}`}
        />
      ))}
    </svg>
  );
}
