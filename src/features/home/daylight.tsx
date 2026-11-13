export default function HomeDaylight() {
  return (
    <svg
      className="home-daylight"
      viewBox="0 0 600 500"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <g className="home-sun-rays" fill="#ffe4b7">
        <path d="M490 96 312 364 356 373ZM490 96 102 288 142 317ZM490 96 489 403 535 397Z" />
      </g>
      <g className="home-day-clouds home-day-clouds-back">
        <path d="M183 47c-4-12 5-24 19-23 8-21 38-21 48 0 18-5 34 7 35 22 16-2 28 5 30 14H188c-14-1-18-9-5-13Z" />
        <path d="M-41 423c-3-13 9-25 23-23 9-21 39-22 49-1 17-5 33 7 34 23 23-4 42 6 43 20H-39c-15-1-16-15-2-19Z" />
      </g>
      <g className="home-day-clouds">
        <path d="M310 55c-2-12 8-22 21-20 4-16 30-20 40-3 14-4 28 5 29 18 18-2 30 6 30 16H308c-9-1-9-11 2-11Z" />
        <path d="M496 87c-5-11 2-23 16-24 8-19 36-19 44 1 18-5 32 8 31 20 16-1 23 4 26 12H499c-8 0-11-6-3-9Z" />
      </g>
      <g className="home-day-clouds home-day-clouds-front">
        <path d="M360 120c-3-10 5-20 17-19 5-17 29-19 39-3 14-5 29 4 31 18 18-2 31 5 34 14H361c-11-1-12-9-1-10Z" />
        <path d="M529 159c-5-12 3-25 17-25 8-23 41-23 51-1 17-5 32 7 33 22 23-4 39 7 42 18H531c-13-1-15-12-2-14Z" />
      </g>
      <g className="home-day-wisps">
        <path
          d="M-25 108c40-7 72-2 99-9s53-5 83-1M374 17c37-5 68-2 103-9M390 449c51-8 101-2 149-11"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d="M-35 123c51-9 83-2 121-8M451 31c37-5 69-1 112-7"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}
