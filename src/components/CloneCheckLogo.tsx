interface CloneCheckLogoProps {
  readonly className?: string;
}

/**
 * Original geometric CloneCheck mark: asymmetric Git tree path nodes
 * converging cleanly into a cross-platform verification checkmark.
 */
export function CloneCheckLogo({ className = 'h-8 w-8' }: CloneCheckLogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect
        x="0.5"
        y="0.5"
        width="31"
        height="31"
        rx="5.5"
        fill="#111318"
        className="stroke-[#111318] dark:stroke-[#282D3A]"
        strokeWidth="1"
      />
      <circle cx="9.5" cy="9" r="2.25" fill="#F7F7F2" />
      <circle cx="9.5" cy="23" r="2.25" fill="#F7F7F2" />
      <path
        d="M9.5 11.25V20.75M9.5 16H14"
        stroke="#F7F7F2"
        strokeWidth="2.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M16 16.5L19.5 20L25.5 11.5"
        stroke="#10B981"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
