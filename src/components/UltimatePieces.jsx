/**
 * Custom 3D-shaded sculpted chess pieces inspired by "The Ultimate Chess Game":
 * - White Team: Luminous Celestial Alabaster & Radiant Gold
 * - Black Team: Glossy Volcanic Obsidian & Burnished Gold Armor
 */

function PieceShell({ color, idSuffix, children, svgStyle }) {
  const isWhite = color === 'w';
  const bodyGradId = `ult-body-${color}-${idSuffix}`;
  const trimGradId = `ult-trim-${color}-${idSuffix}`;
  const glowId = `ult-glow-${color}-${idSuffix}`;

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{
        width: '100%',
        height: '100%',
        overflow: 'visible',
        ...svgStyle,
      }}
    >
      <defs>
        {isWhite ? (
          <>
            <linearGradient id={bodyGradId} x1="14" y1="8" x2="50" y2="58" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="45%" stopColor="#f3efe6" />
              <stop offset="85%" stopColor="#cfc5b2" />
              <stop offset="100%" stopColor="#9c907c" />
            </linearGradient>
            <linearGradient id={trimGradId} x1="16" y1="10" x2="48" y2="54" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="50%" stopColor="#eab308" />
              <stop offset="100%" stopColor="#a16207" />
            </linearGradient>
          </>
        ) : (
          <>
            <linearGradient id={bodyGradId} x1="14" y1="6" x2="52" y2="58" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#4b4744" />
              <stop offset="30%" stopColor="#23201e" />
              <stop offset="75%" stopColor="#0f0e0d" />
              <stop offset="100%" stopColor="#050505" />
            </linearGradient>
            <linearGradient id={trimGradId} x1="16" y1="8" x2="48" y2="56" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#fde047" />
              <stop offset="48%" stopColor="#d97706" />
              <stop offset="100%" stopColor="#78350f" />
            </linearGradient>
          </>
        )}
        <radialGradient id={glowId} cx="50%" cy="88%" r="48%">
          <stop
            offset="0%"
            stopColor={isWhite ? 'rgba(255,250,235,0.65)' : 'rgba(217,119,6,0.45)'}
          />
          <stop offset="100%" stopColor="rgba(0,0,0,0)" />
        </radialGradient>
      </defs>

      {/* Ground 3D pedestal shadow & subtle energy aura */}
      <ellipse cx="32" cy="56" rx="20" ry="5.5" fill="rgba(0,0,0,0.55)" />
      <ellipse cx="32" cy="55" rx="18" ry="4.5" fill={`url(#${glowId})`} />

      {children({
        body: `url(#${bodyGradId})`,
        trim: `url(#${trimGradId})`,
        stroke: isWhite ? '#786c5a' : '#b47824',
        eye: isWhite ? '#38bdf8' : '#facc15',
        highlight: isWhite ? 'rgba(255,255,255,0.85)' : 'rgba(255,220,130,0.35)',
      })}
    </svg>
  );
}

function Pedestal({ body, trim, stroke }) {
  return (
    <g>
      <path
        d="M15 53C15 50.5 22.5 49 32 49C41.5 49 49 50.5 49 53L47 56.5C47 57.6 40.3 58.5 32 58.5C23.7 58.5 17 57.6 17 56.5L15 53Z"
        fill={body}
        stroke={stroke}
        strokeWidth="1.3"
      />
      <ellipse cx="32" cy="50.2" rx="14.5" ry="2.6" fill={trim} opacity="0.9" />
    </g>
  );
}

export function createUltimatePieces() {
  const make = (color, type) => {
    return function UltimatePiece(props = {}) {
      return (
        <PieceShell color={color} idSuffix={type} svgStyle={props.svgStyle}>
          {({ body, trim, stroke, eye, highlight }) => {
            if (type === 'P') {
              return (
                <g>
                  <Pedestal body={body} trim={trim} stroke={stroke} />
                  {/* Armored body */}
                  <path
                    d="M22 49C23 41 26 36 27 31H37C38 36 41 41 42 49H22Z"
                    fill={body}
                    stroke={stroke}
                    strokeWidth="1.3"
                  />
                  {/* Shoulder collar */}
                  <ellipse cx="32" cy="31" rx="8.5" ry="2.8" fill={trim} stroke={stroke} strokeWidth="1" />
                  {/* Helmet / orb head */}
                  <circle cx="32" cy="21" r="8.2" fill={body} stroke={stroke} strokeWidth="1.4" />
                  {/* Visor / celestial gleam */}
                  <path d="M27.5 21.5Q32 24 36.5 21.5" stroke={eye} strokeWidth="2.1" strokeLinecap="round" />
                  <ellipse cx="29" cy="17.5" rx="2.8" ry="1.8" fill={highlight} transform="rotate(-20 29 17.5)" />
                </g>
              );
            }

            if (type === 'R') {
              return (
                <g>
                  <Pedestal body={body} trim={trim} stroke={stroke} />
                  {/* Fortress tower body */}
                  <path
                    d="M20 49L23 26H41L44 49H20Z"
                    fill={body}
                    stroke={stroke}
                    strokeWidth="1.4"
                  />
                  {/* Gold armor bands */}
                  <rect x="22.5" y="34" width="19" height="3" rx="1" fill={trim} opacity="0.85" />
                  {/* Battlement crown */}
                  <path
                    d="M18 26V14H23.5V19H28.5V14H35.5V19H40.5V14H46V26H18Z"
                    fill={body}
                    stroke={stroke}
                    strokeWidth="1.4"
                    strokeLinejoin="round"
                  />
                  <rect x="19" y="23.5" width="26" height="2.8" rx="1" fill={trim} />
                  {/* Glowing embrasure slit */}
                  <rect x="30.5" y="29" width="3" height="12" rx="1.5" fill={eye} opacity="0.9" />
                </g>
              );
            }

            if (type === 'N') {
              return (
                <g>
                  <Pedestal body={body} trim={trim} stroke={stroke} />
                  {/* Sculpted war-horse silhouette */}
                  <path
                    d="M21 49C21.5 40 24 35 28 31C24 31.5 20.5 30.5 18.5 28C17.5 26.5 18 23.5 21 21L26 17L24.5 11.5L31.5 14.5C37 14 43 18.5 44.5 26C46 33.5 44 42 43 49H21Z"
                    fill={body}
                    stroke={stroke}
                    strokeWidth="1.4"
                    strokeLinejoin="round"
                  />
                  {/* Armored golden mane & breastplate */}
                  <path
                    d="M34 15.5C39.5 18 42.5 24 41.5 33C40.8 39 39.5 44 38.5 48.5"
                    stroke={trim}
                    strokeWidth="3.2"
                    strokeLinecap="round"
                  />
                  {/* Glowing eye */}
                  <circle cx="27.5" cy="21" r="2" fill={eye} />
                  <path d="M23 26.5L29 25" stroke={trim} strokeWidth="1.6" strokeLinecap="round" />
                </g>
              );
            }

            if (type === 'B') {
              return (
                <g>
                  <Pedestal body={body} trim={trim} stroke={stroke} />
                  {/* Robed body */}
                  <path
                    d="M21 49C23 40 25.5 34 26 28H38C38.5 34 41 40 43 49H21Z"
                    fill={body}
                    stroke={stroke}
                    strokeWidth="1.4"
                  />
                  {/* Mitre helmet */}
                  <path
                    d="M23 28C22.5 20 26.5 13 32 9.5C37.5 13 41.5 20 41 28H23Z"
                    fill={body}
                    stroke={stroke}
                    strokeWidth="1.4"
                  />
                  {/* Top finial orb */}
                  <circle cx="32" cy="8.5" r="3.2" fill={trim} stroke={stroke} strokeWidth="1" />
                  {/* Diagonal mystic visor */}
                  <path d="M27.5 22L36.5 16.5" stroke={eye} strokeWidth="2.3" strokeLinecap="round" />
                  <ellipse cx="32" cy="28" rx="9.5" ry="2.4" fill={trim} />
                </g>
              );
            }

            if (type === 'Q') {
              return (
                <g>
                  <Pedestal body={body} trim={trim} stroke={stroke} />
                  {/* Regal hourglass armor */}
                  <path
                    d="M20 49C22.5 40 25 34 25.5 26H38.5C39 34 41.5 40 44 49H20Z"
                    fill={body}
                    stroke={stroke}
                    strokeWidth="1.4"
                  />
                  {/* 5-spire crown */}
                  <path
                    d="M17 26L14 14L23.5 20L27 11L32 19L37 11L40.5 20L50 14L47 26H17Z"
                    fill={body}
                    stroke={stroke}
                    strokeWidth="1.4"
                    strokeLinejoin="round"
                  />
                  {/* Crown jewels */}
                  {[
                    [14, 13],
                    [27, 10],
                    [37, 10],
                    [50, 13],
                  ].map(([cx, cy], i) => (
                    <circle key={i} cx={cx} cy={cy} r="2.2" fill={trim} />
                  ))}
                  <circle cx="32" cy="23.5" r="2.4" fill={eye} />
                  <rect x="20" y="25" width="24" height="3" rx="1.5" fill={trim} />
                </g>
              );
            }

            // King ('K')
            return (
              <g>
                <Pedestal body={body} trim={trim} stroke={stroke} />
                {/* Sovereign armored torso */}
                <path
                  d="M19 49C21.5 39 24 33 24 25H40C40 33 42.5 39 45 49H19Z"
                  fill={body}
                  stroke={stroke}
                  strokeWidth="1.4"
                />
                {/* Heavy royal crown */}
                <path
                  d="M19 25L17 15.5C22 17 26 14 32 13C38 14 42 17 47 15.5L45 25H19Z"
                  fill={body}
                  stroke={stroke}
                  strokeWidth="1.4"
                  strokeLinejoin="round"
                />
                {/* Golden royal cross */}
                <path
                  d="M32 4V13M27.5 8H36.5"
                  stroke={trim}
                  strokeWidth="3.2"
                  strokeLinecap="round"
                />
                {/* Glowing sovereign core & belt */}
                <rect x="20" y="24" width="24" height="3.2" rx="1.5" fill={trim} />
                <polygon points="32,30 36,36 32,42 28,36" fill={eye} opacity="0.92" />
                <path d="M25 36H39" stroke={trim} strokeWidth="1.4" opacity="0.7" />
              </g>
            );
          }}
        </PieceShell>
      );
    };
  };

  return {
    wP: make('w', 'P'),
    wR: make('w', 'R'),
    wN: make('w', 'N'),
    wB: make('w', 'B'),
    wQ: make('w', 'Q'),
    wK: make('w', 'K'),
    bP: make('b', 'P'),
    bR: make('b', 'R'),
    bN: make('b', 'N'),
    bB: make('b', 'B'),
    bQ: make('b', 'Q'),
    bK: make('b', 'K'),
  };
}
