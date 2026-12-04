export function LogoMark({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect width="32" height="32" rx="7" fill="var(--accent-primary)" />
      <path
        d="M8 10.5H24M16 7V24M10 15.5L7.5 20.5C7.5 22.1 9.5 23 11 23C12.5 23 14.5 22.1 14.5 20.5L12 15.5H10ZM22 13.5L19.5 18.5C19.5 20.1 21.5 21 23 21C24.5 21 26.5 20.1 26.5 18.5L24 13.5H22Z"
        stroke="#FFFFFF"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M12 24.5H20" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
