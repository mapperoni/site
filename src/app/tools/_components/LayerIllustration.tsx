// A decorative stack of survey layers. Only shown on the directory.
export function LayerIllustration() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 360 235"
      className="pointer-events-none absolute top-5 right-2 w-[31%] sm:hidden lg:top-1/2 lg:right-4 lg:block lg:w-[33%] lg:-translate-y-1/2"
      fill="none"
    >
      <defs>
        <pattern id="dots" width="18" height="18" patternUnits="userSpaceOnUse">
          <circle cx="1.5" cy="1.5" r="1.4" fill="#9acbc0" />
        </pattern>
        <linearGradient id="sheet" x1="0" y1="0" x2="0.9" y2="1">
          <stop stopColor="#ffffff" />
          <stop offset="1" stopColor="#c9f2e0" />
        </linearGradient>
        <path
          id="paper"
          d="M50 88Q42 84 51 79L173 16Q181 12 189 16L309 78Q319 83 310 88L189 153Q181 157 173 153Z"
        />
        <clipPath id="top">
          <use href="#paper" />
        </clipPath>
      </defs>
      <rect width="360" height="228" fill="url(#dots)" opacity=".65" />
      <use
        href="#paper"
        y="61"
        fill="#a8dacd"
        stroke="#5da599"
        strokeWidth="2"
      />
      <use
        href="#paper"
        y="52"
        fill="#207a78"
        stroke="#296b6c"
        strokeWidth="1.5"
      />
      <use
        href="#paper"
        y="27"
        fill="#91dae0"
        stroke="#408f94"
        strokeWidth="1.5"
      />
      <use
        href="#paper"
        fill="url(#sheet)"
        stroke="#47978d"
        strokeWidth="1.8"
      />
      <g clipPath="url(#top)">
        <path
          d="M74 41L110 59L94 72L129 91L171 66L153 54L190 33L240 39L180 8Z M187 153L263 114L225 91L202 102L182 92L143 116Z"
          fill="#acdfb8"
        />
        <path
          d="M86 43L121 65C156 88 195 59 225 77L275 111"
          stroke="#8dd4ea"
          strokeWidth="13"
        />
        <path
          d="M60 62L212 143M82 112L228 30M126 134L271 51M161 34L286 102M102 53L230 127M44 101L194 18M102 113L217 52M155 155L303 71"
          stroke="white"
          strokeWidth="5"
        />
        <path
          d="M86 85L134 112L184 83L213 97L260 72"
          stroke="#087666"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="3"
          strokeDasharray="5 6"
        />
        <circle
          cx="86"
          cy="85"
          r="6"
          fill="#079579"
          stroke="white"
          strokeWidth="3"
        />
        <circle
          cx="259"
          cy="73"
          r="6"
          fill="#079579"
          stroke="white"
          strokeWidth="3"
        />
      </g>
      <ellipse cx="184" cy="85" rx="15" ry="7" fill="#086458" opacity=".18" />
      <path
        d="M184 83C181 79 160 54 160 40A24 24 0 1 1 208 40C208 54 187 79 184 83Z"
        fill="#fa8860"
        stroke="#ce593b"
        strokeWidth="1.5"
      />
      <circle cx="184" cy="40" r="9" fill="white" />
    </svg>
  );
}
