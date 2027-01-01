/** A wishing star with the trail it leaves behind. */
export function StardustIcon({ size = 24, className = "" }: { size?: number; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path
        fill="currentColor"
        strokeWidth={1.2}
        d="M15.6 2.6l1.9 3.8 4.2.6-3 3 .7 4.2-3.8-2-3.8 2 .7-4.2-3-3 4.2-.6z"
      />
      <path d="M9.2 13.4 3 19.6" />
      <path d="M13 15.8 9 19.8" />
      <path d="M6.2 11.6 3.4 14.4" />
    </svg>
  );
}
