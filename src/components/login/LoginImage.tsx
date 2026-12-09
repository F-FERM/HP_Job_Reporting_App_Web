const LoginImage = () => {
  return (
    <div className="relative flex flex-col items-center justify-center w-full h-full overflow-hidden bg-primary">
      {/* Tiled SVG pattern background */}
      <svg
        className="absolute inset-0 w-full h-full"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          {/* Ledger-style grid with small dots at the intersections */}
          <pattern
            id="ledger-grid"
            width="48"
            height="48"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M48 0H0V48"
              fill="none"
              stroke="#8fa9b8"
              strokeWidth="1"
              opacity="0.45"
            />
            <circle cx="0" cy="0" r="2" fill="#5f7f92" opacity="0.7" />
          </pattern>

          {/* Soft fade toward the center */}
          <radialGradient id="center-fade" cx="50%" cy="50%" r="60%">
            <stop offset="0%" stopColor="#000000" stopOpacity="0.25" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0" />
          </radialGradient>
        </defs>

        <rect width="100%" height="100%" fill="url(#ledger-grid)" />
        <rect width="100%" height="100%" fill="url(#center-fade)" />
      </svg>
    </div>
  );
};

export default LoginImage;