export function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      aria-hidden="true"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={3.4}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M9.8 7.6v24.8" />
      <circle cx="20.1" cy="16" r="8.7" />
      <path d="M26.3 22.2 31.9 28" />
      <path d="M20.1 11.7 24 16l-3.9 4.3L16.2 16z" fill="currentColor" stroke="none" />
    </svg>
  );
}
