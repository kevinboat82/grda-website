import React, { useMemo } from 'react';

const FLAKE_COUNT = 48;

/** Soft CSS snowfall overlay — decorative only, ignores pointer events. */
const ChristmasSnowfall = () => {
    const flakes = useMemo(
        () =>
            Array.from({ length: FLAKE_COUNT }, (_, i) => {
                const size = 2 + ((i * 7) % 5);
                const left = (i * 17 + (i % 9) * 3) % 100;
                const delay = ((i * 0.37) % 8).toFixed(2);
                const duration = (9 + (i % 7) * 1.4).toFixed(1);
                const opacity = (0.35 + (i % 5) * 0.1).toFixed(2);
                const drift = i % 2 === 0 ? -28 : 32;
                return { id: i, size, left, delay, duration, opacity, drift };
            }),
        []
    );

    return (
        <div className="christmas-snowfall" aria-hidden="true">
            {flakes.map((flake) => (
                <span
                    key={flake.id}
                    className="christmas-flake"
                    style={{
                        left: `${flake.left}%`,
                        width: flake.size,
                        height: flake.size,
                        opacity: flake.opacity,
                        animationDelay: `${flake.delay}s`,
                        animationDuration: `${flake.duration}s`,
                        ['--flake-drift']: `${flake.drift}px`,
                    }}
                />
            ))}
        </div>
    );
};

export default ChristmasSnowfall;
