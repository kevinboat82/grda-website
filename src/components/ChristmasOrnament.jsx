import React from 'react';

/** Festive bauble with GRDA green glass and gold cap. */
const ChristmasOrnament = ({
    size = 36,
    className = '',
    title = 'Season\'s greetings from GRDA',
}) => (
    <svg
        className={className}
        width={size}
        height={size}
        viewBox="0 0 64 64"
        role="img"
        aria-label={title}
    >
        <title>{title}</title>
        <defs>
            <radialGradient id="xmasBaubleGlass" cx="35%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#4ADE80" />
                <stop offset="45%" stopColor="#006B3F" />
                <stop offset="100%" stopColor="#003d23" />
            </radialGradient>
            <linearGradient id="xmasBaubleCap" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FFE566" />
                <stop offset="100%" stopColor="#C9A227" />
            </linearGradient>
            <linearGradient id="xmasBaubleShine" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#fff" stopOpacity="0.55" />
                <stop offset="100%" stopColor="#fff" stopOpacity="0" />
            </linearGradient>
        </defs>

        {/* Hanger loop */}
        <path
            d="M32 10 C32 4 40 4 40 10"
            fill="none"
            stroke="#C9A227"
            strokeWidth="2.2"
            strokeLinecap="round"
        />

        {/* Cap */}
        <rect x="24" y="10" width="16" height="7" rx="1.5" fill="url(#xmasBaubleCap)" />
        <rect x="26" y="11.5" width="12" height="1.4" fill="#FFE566" opacity="0.7" />

        {/* Glass body */}
        <circle cx="32" cy="38" r="18" fill="url(#xmasBaubleGlass)" />
        <ellipse cx="25" cy="30" rx="5" ry="8" fill="url(#xmasBaubleShine)" />

        {/* Gold equator band */}
        <path
            d="M15 38 Q32 44 49 38"
            fill="none"
            stroke="#FFD700"
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.9"
        />
        <path
            d="M16 36 Q32 30 48 36"
            fill="none"
            stroke="#FFE566"
            strokeWidth="1.2"
            strokeLinecap="round"
            opacity="0.55"
        />

        {/* Tiny star sparkle */}
        <path
            d="M42 28 L43.2 30.8 L46 31 L43.2 31.2 L42 34 L40.8 31.2 L38 31 L40.8 30.8 Z"
            fill="#FFD700"
        />
    </svg>
);

export default ChristmasOrnament;
