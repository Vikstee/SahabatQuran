export default function HomeDaylight() {
  return (
    <div className="home-daylight" aria-hidden="true">
      <svg className="home-sun" viewBox="-300 -100 600 500">
        <defs>
          <radialGradient id="home-sun-halo">
            <stop stopColor="#ffe5af" stopOpacity="0.44" />
            <stop offset="0.35" stopColor="#ffe5af" stopOpacity="0.18" />
            <stop offset="1" stopColor="#ffe5af" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="home-sun-face" cx="35%" cy="28%" r="75%">
            <stop stopColor="#fff3ca" />
            <stop offset="0.65" stopColor="#f3d794" />
            <stop offset="1" stopColor="#ddb77c" />
          </radialGradient>
          <linearGradient
            id="home-ray-fade"
            x1="0"
            y1="0"
            x2="0"
            y2="310"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="#ffe8b6" stopOpacity="0.8" />
            <stop offset="1" stopColor="#ffe8b6" stopOpacity="0" />
          </linearGradient>
        </defs>
        <g className="home-sun-rays" fill="url(#home-ray-fade)">
          <path d="M0 0-290 190-255 226ZM0 0-162 303-116 310ZM0 0-12 310 27 302Z" />
        </g>
        <circle className="home-sun-glow" r="112" fill="url(#home-sun-halo)" />
        <circle className="home-sun-disc" r="23" fill="url(#home-sun-face)" />
      </svg>
      <svg className="home-cloudscape" viewBox="0 0 600 500" preserveAspectRatio="none">
        <defs>
          <linearGradient id="home-cloud-volume" x1="65%" y1="0" x2="35%" y2="100%">
            <stop stopColor="#fffdf5" />
            <stop offset="0.48" stopColor="currentColor" />
            <stop offset="1" stopColor="#7e9ba9" />
          </linearGradient>
          <radialGradient id="home-cloud-puff" cx="65%" cy="20%" r="80%">
            <stop stopColor="#fffdf5" stopOpacity="0.9" />
            <stop offset="0.55" stopColor="currentColor" stopOpacity="0.4" />
            <stop offset="1" stopColor="currentColor" stopOpacity="0" />
          </radialGradient>
          <g id="home-cloud-shape">
            <path
              d="M-56 24c-18 0-24-19-11-29 0-15 15-24 29-19 7-30 49-33 62-8 21-7 42 5 43 25 22-3 38 12 31 26-4 8-14 10-27 10Z"
              fill="url(#home-cloud-volume)"
            />
            <ellipse cx="-8" cy="-17" rx="30" ry="28" fill="url(#home-cloud-puff)" />
            <ellipse cx="39" cy="-5" rx="25" ry="23" fill="url(#home-cloud-puff)" />
            <path
              d="M-54 20c36 8 98 10 136-2"
              fill="none"
              stroke="#688694"
              strokeOpacity="0.14"
              strokeWidth="5"
              strokeLinecap="round"
            />
          </g>
        </defs>
        <g transform="translate(240 50) scale(0.85)">
          <g className="home-day-clouds home-day-clouds-back">
            <use href="#home-cloud-shape" />
          </g>
        </g>
        <g transform="translate(5 422) scale(1.1)">
          <g className="home-day-clouds home-day-clouds-back home-cloud-offset">
            <use href="#home-cloud-shape" />
          </g>
        </g>
        <g transform="translate(345 54) scale(0.75)">
          <g className="home-day-clouds">
            <use href="#home-cloud-shape" />
          </g>
        </g>
        <g transform="translate(555 84) scale(0.95)">
          <g className="home-day-clouds home-cloud-offset">
            <use href="#home-cloud-shape" />
          </g>
        </g>
        <g transform="translate(417 149) scale(0.8)">
          <g className="home-day-clouds home-day-clouds-front">
            <use href="#home-cloud-shape" />
          </g>
        </g>
        <g transform="translate(606 192)">
          <g className="home-day-clouds home-day-clouds-front home-cloud-offset">
            <use href="#home-cloud-shape" />
          </g>
        </g>
        <g className="home-day-wisps">
          <path
            d="M-25 108c40-7 72-2 99-9s53-5 83-1M374 17c37-5 68-2 103-9M390 449c51-8 101-2 149-11"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </g>
      </svg>
    </div>
  );
}
