export function HelperStar({ size = 20 }: { size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      className="shrink-0"
    >
      <path d="M12 1.5c1 6.4 4.1 9.5 10.5 10.5C16.1 13 13 16.1 12 22.5 11 16.1 7.9 13 1.5 12 7.9 11 11 7.9 12 1.5Z" />
    </svg>
  );
}
