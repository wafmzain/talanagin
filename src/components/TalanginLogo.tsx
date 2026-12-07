interface TalanginLogoProps {
  className?: string;
}

export function TalanginLogo({ className = 'h-9 w-9' }: TalanginLogoProps) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Pop emerald sticker base with bold ink border */}
      <rect
        x="1.25"
        y="1.25"
        width="37.5"
        height="37.5"
        rx="11"
        fill="#10B981"
        stroke="#141413"
        strokeWidth="2.5"
      />

      {/* Left torn receipt half (white, tilted left) */}
      <g transform="rotate(-6 14 20)">
        <path
          d="M8.5 10H18.2L16.3 14.5L18.6 18.5L16.3 22.5L18.6 26.5L16.8 30H8.5C7.4 30 6.5 29.1 6.5 28V12C6.5 10.9 7.4 10 8.5 10Z"
          fill="#FFFFFF"
          stroke="#141413"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <line
          x1="9.8"
          y1="15.5"
          x2="14.2"
          y2="15.5"
          stroke="#141413"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <line
          x1="9.8"
          y1="20"
          x2="13.4"
          y2="20"
          stroke="#141413"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <line
          x1="9.8"
          y1="24.5"
          x2="14.5"
          y2="24.5"
          stroke="#10B981"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </g>

      {/* Right torn receipt half (pop yellow with ÷ split sign, tilted right) */}
      <g transform="rotate(7 26 20)">
        <path
          d="M22.5 10H31.5C32.6 10 33.5 10.9 33.5 12V28C33.5 29.1 32.6 30 31.5 30H21.2L23.1 26.5L20.8 22.5L23.1 18.5L20.8 14.5L22.5 10Z"
          fill="#FDE047"
          stroke="#141413"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <line
          x1="24.8"
          y1="20"
          x2="30.2"
          y2="20"
          stroke="#141413"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <circle cx="27.5" cy="15.6" r="1.4" fill="#141413" />
        <circle cx="27.5" cy="24.4" r="1.4" fill="#141413" />
      </g>
    </svg>
  );
}
