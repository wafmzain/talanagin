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
      <rect width="40" height="40" rx="11" fill="#141413" />
      {/* Left crossbar of T */}
      <path
        d="M11 9.5H23.5L20.2 16H11C9.9 16 9 15.1 9 14V11.5C9 10.4 9.9 9.5 11 9.5Z"
        fill="#FFFFFF"
      />
      {/* Split right stub of T (mint-emerald accent) */}
      <path
        d="M26.7 9.5H29C30.1 9.5 31 10.4 31 11.5V14C31 15.1 30.1 16 29 16H23.4L26.7 9.5Z"
        fill="#34D399"
      />
      {/* Vertical stem of T */}
      <rect x="16.75" y="18.2" width="6.5" height="12.3" rx="2" fill="#FFFFFF" />
    </svg>
  );
}
