import { Fragment, memo, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { FIREWORK_DELAYS_SECONDS } from "@/components/scene1/birthdaySounds";

const FIREWORK_POSITIONS = [
  { x: 0.2, y: 0.3 },
  { x: 0.76, y: 0.24 },
  { x: 0.48, y: 0.2 },
  { x: 0.32, y: 0.38 },
  { x: 0.84, y: 0.36 },
  { x: 0.14, y: 0.2 },
  { x: 0.64, y: 0.29 },
  { x: 0.43, y: 0.33 },
] as const;

const FIREWORKS = FIREWORK_DELAYS_SECONDS.map((delay, index) => {
  const position = FIREWORK_POSITIONS[index];

  if (!position) {
    throw new Error(`Missing firework position for burst ${index + 1}.`);
  }

  return { ...position, delay };
});

// Rainbow cinematic fireworks palette.
const COLORS = [
  "#ffffff",
  "#fff5c4",
  "#ffd700",
  "#ff9f43",
  "#ff3f68",
  "#ff69b4",
  "#b967ff",
  "#558cff",
  "#40e0d0",
  "#a6ffcb",
];

const ROCKET_DURATION_SECONDS = 1.6;
const BURST_START_DELAY_SECONDS = 0.85;
const BURST_DURATION_SECONDS = 3.4;

const LAST_BURST_END_SECONDS = Math.max(
  ...FIREWORKS.map(({ delay }) => delay + BURST_START_DELAY_SECONDS + BURST_DURATION_SECONDS),
);

export const FIREWORKS_DURATION_MS = Math.ceil((LAST_BURST_END_SECONDS + 0.5) * 1000);

// Generate repeatable particle positions for each explosion.
function createParticles(burstIndex: number) {
  return Array.from({ length: 64 }, (_, index) => {
    const angle = (index / 64) * Math.PI * 2 + burstIndex * 0.17;

    // Alternate particle distances to create a natural explosion.
    const variation = Math.sin(index * 12.9898 + burstIndex * 78.233);

    const radius = (index % 4 === 0 ? 48 : index % 3 === 0 ? 38 : 43) + variation * 7;

    const dx = Math.cos(angle) * radius;
    const dy = Math.sin(angle) * radius;

    const color = COLORS[(index * 3 + burstIndex * 2) % COLORS.length];

    return {
      dx,
      dy,
      color,
      size: index % 7 === 0 ? 2.4 : index % 3 === 0 ? 1.8 : 1.2,
      delay: (index % 8) * 0.025,
    };
  });
}

const PARTICLES_BY_BURST = FIREWORKS.map((_, burstIndex) => createParticles(burstIndex));

const GLITTER_BY_BURST = FIREWORKS.map((_, burstIndex) =>
  Array.from({ length: 28 }, (_, sparkleIndex) => {
    const angle = (sparkleIndex / 28) * Math.PI * 2 + burstIndex * 0.31;

    const radius = 18 + (sparkleIndex % 4) * 8;

    return {
      x: 60 + Math.cos(angle) * radius,
      y: 60 + Math.sin(angle) * radius,
      color: COLORS[(sparkleIndex + burstIndex * 3) % COLORS.length],
      size: sparkleIndex % 5 === 0 ? 1.8 : 1,
      delay: (sparkleIndex % 9) * 0.13,
    };
  }),
);

function FireworkBurst({
  x,
  y,
  delay,
  index,
}: {
  x: number;
  y: number;
  delay: number;
  index: number;
}) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let hideTimer: number | undefined;
    const showTimer = window.setTimeout(
      () => {
        setVisible(true);
        hideTimer = window.setTimeout(() => setVisible(false), BURST_DURATION_SECONDS * 1000);
      },
      (delay + BURST_START_DELAY_SECONDS) * 1000,
    );

    return () => {
      window.clearTimeout(showTimer);
      if (hideTimer !== undefined) window.clearTimeout(hideTimer);
    };
  }, [delay]);

  if (!visible) return null;

  const particles = PARTICLES_BY_BURST[index];
  const glitter = GLITTER_BY_BURST[index];
  const burstElapsedSeconds = delay + BURST_START_DELAY_SECONDS;

  return (
    <div
      className="absolute"
      style={{
        left: `${x * 100}%`,
        top: `${y * 100}%`,
        transform: "translate(-50%, -50%)",
      }}
    >
      <div className="birthday-firework-smoke" />

      <svg
        viewBox="0 0 120 120"
        className="birthday-firework-burst relative z-[1]"
        style={{
          display: "block",
          width: "clamp(6rem, 24vw, 9rem)",
          height: "clamp(6rem, 24vw, 9rem)",
          animation: `birthday-firework-burst ${BURST_DURATION_SECONDS}s ease-out both`,
        }}
      >
        <defs>
          <radialGradient id={`firework-core-${index}`}>
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="30%" stopColor="#fff3bf" />
            <stop offset="100%" stopColor="#ffb347" stopOpacity="0" />
          </radialGradient>

          <filter id={`firework-glow-${index}`}>
            <feGaussianBlur stdDeviation="2.2" />
          </filter>
        </defs>

        <circle cx="60" cy="60" r="13" fill={`url(#firework-core-${index})`} />

        <circle cx="60" cy="60" r="3.5" fill="#ffffff" filter={`url(#firework-glow-${index})`} />

        {particles.map((particle, particleIndex) => (
          <g key={`trail-${particleIndex}`}>
            <line
              x1="60"
              y1="60"
              x2={60 + particle.dx * 0.72}
              y2={60 + particle.dy * 0.72}
              stroke={particle.color}
              strokeWidth={particleIndex % 4 === 0 ? 1.5 : 0.8}
              strokeLinecap="round"
              opacity=".8"
              style={{
                filter: "drop-shadow(0 0 3px currentColor)",
              }}
            />

            <circle
              className="birthday-spark"
              cx="60"
              cy="60"
              r={particle.size}
              fill={particle.color}
              style={
                {
                  "--dx": `${particle.dx}px`,
                  "--dy": `${particle.dy}px`,
                  animationDuration: `${2.1 + (particleIndex % 5) * 0.16}s`,
                  animationDelay: `${0.12 + particle.delay}s`,
                  filter: `drop-shadow(0 0 4px ${particle.color})`,
                } as React.CSSProperties
              }
            />
          </g>
        ))}

        {glitter.map((sparkle, sparkleIndex) => {
          const cycleSeconds = 1.2;
          const phase =
            (((burstElapsedSeconds - sparkle.delay) % cycleSeconds) + cycleSeconds) % cycleSeconds;

          return (
            <circle
              key={`glitter-${sparkleIndex}`}
              className="birthday-twinkle"
              cx={sparkle.x}
              cy={sparkle.y}
              r={sparkle.size}
              fill={sparkle.color}
              style={{
                animationDelay: `${-phase}s`,
                filter: `drop-shadow(0 0 3px ${sparkle.color})`,
              }}
            />
          );
        })}

        <circle cx="60" cy="60" r="2" fill="#ffffff" />
      </svg>
    </div>
  );
}

/**
 * Cinematic rainbow fireworks.
 *
 * Preserves:
 * - Eight original launch positions.
 * - Original launch delays and sound synchronization.
 * - Original celebration duration.
 * - MANASA99 name reveal and position.
 * - Existing onComplete behavior.
 */
export const Fireworks = memo(function Fireworks({
  active,
  onComplete,
}: {
  active: boolean;
  onComplete: () => void;
}) {
  useEffect(() => {
    if (!active) return;

    const timer = window.setTimeout(onComplete, FIREWORKS_DURATION_MS);

    return () => window.clearTimeout(timer);
  }, [active, onComplete]);

  if (!active) return null;

  return createPortal(
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[9999] overflow-hidden">
      <style>{`
        @keyframes birthday-rocket-rise {
          0% {
            opacity: 0;
            transform: translate(-50%, 0) scaleY(.5);
          }
          10% {
            opacity: 1;
          }
          78% {
            opacity: 1;
          }
          100% {
            opacity: 0;
            transform: translate(
              -50%,
              calc(-1 * var(--rise-distance))
            ) scaleY(.7);
          }
        }

        @keyframes birthday-firework-burst {
          0%, 8% {
            opacity: 0;
            transform: scale(.08) rotate(-8deg);
          }
          20% {
            opacity: 1;
            transform: scale(.85) rotate(0deg);
          }
          48% {
            opacity: 1;
            transform: scale(1);
          }
          75% {
            opacity: .85;
            transform: scale(1.12);
          }
          100% {
            opacity: 0;
            transform: scale(1.3);
          }
        }

        @keyframes birthday-spark-flight {
          0% {
            opacity: 0;
            transform: translate(0, 0) scale(.2);
          }
          14% {
            opacity: 1;
          }
          65% {
            opacity: .9;
          }
          100% {
            opacity: 0;
            transform:
              translate(var(--dx), var(--dy))
              scale(.15);
          }
        }

        @keyframes birthday-sparkle {
          0%, 100% {
            opacity: .15;
            transform: scale(.6);
          }
          45% {
            opacity: 1;
            transform: scale(1.5);
          }
        }

        @keyframes birthday-smoke-expand {
          0% {
            opacity: 0;
            transform: scale(.15);
          }
          25% {
            opacity: .24;
          }
          100% {
            opacity: 0;
            transform: scale(2.3);
          }
        }

        @keyframes birthday-rocket-glow {
          0%, 100% {
            filter: brightness(1);
          }
          50% {
            filter: brightness(1.8);
          }
        }

        @keyframes birthday-name-reveal {
          0%, 8% {
            opacity: 0;
            transform: translate(-50%, -50%) scale(.96);
          }
          18%, 82% {
            opacity: 1;
            transform: translate(-50%, -50%) scale(1);
          }
          100% {
            opacity: 0;
            transform: translate(-50%, -50%) scale(1.02);
          }
        }

        .birthday-rocket {
          animation-name: birthday-rocket-rise,
            birthday-rocket-glow;
          animation-timing-function: ease-out, ease-in-out;
          animation-iteration-count: 1, 2;
        }

        .birthday-spark {
          transform-box: fill-box;
          transform-origin: center;
          animation-name: birthday-spark-flight;
          animation-timing-function: cubic-bezier(.16,.65,.3,1);
          animation-fill-mode: both;
        }

        .birthday-twinkle {
          transform-box: fill-box;
          transform-origin: center;
          animation: birthday-sparkle 1.2s ease-in-out infinite;
        }

        .birthday-firework-smoke {
          position: absolute;
          left: 50%;
          top: 50%;
          width: 65%;
          height: 65%;
          border-radius: 50%;
          background: radial-gradient(
            circle,
            rgba(180, 170, 190, .24) 0%,
            rgba(125, 130, 155, .12) 38%,
            transparent 72%
          );
          filter: blur(12px);
          animation: birthday-smoke-expand
            ${BURST_DURATION_SECONDS}s ease-out both;
        }

        .birthday-firework-burst {
          filter: drop-shadow(0 0 5px rgba(255,255,255,.55));
          overflow: visible;
        }

        @media (prefers-reduced-motion: reduce) {
          .birthday-rocket {
            animation-duration: 1s !important;
          }

          .birthday-firework-burst {
            animation-duration: 2s !important;
          }

          .birthday-spark {
            animation-duration: 2s !important;
          }

          .birthday-name-reveal {
            animation-duration: 7s !important;
          }
        }
      `}</style>

      {FIREWORKS.map(({ x, y, delay }, index) => {
        return (
          <Fragment key={`${x}-${y}`}>
            <div
              className="birthday-rocket absolute h-14 w-[3px] rounded-full"
              style={
                {
                  left: `${x * 100}%`,
                  top: "92%",
                  background: "linear-gradient(to top, transparent, #ffbd70 35%, #fff9e8)",
                  boxShadow: "0 0 10px 3px rgba(255,195,115,.8), 0 0 20px rgba(255,255,255,.4)",
                  animationDuration: `${ROCKET_DURATION_SECONDS}s, .45s`,
                  animationDelay: `${delay}s, ${delay}s`,
                  animationFillMode: "both, both",
                  "--rise-distance": `${(0.92 - y) * 100}vh`,
                } as React.CSSProperties
              }
            />

            <FireworkBurst x={x} y={y} delay={delay} index={index} />
          </Fragment>
        );
      })}

      {/* 6. Birthday name reveal - original position and timing */}
      <h1
        aria-live="polite"
        aria-atomic="true"
        className="birthday-name-reveal absolute left-1/2 top-[58%] z-10 m-0 text-center font-serif font-light leading-none"
        style={{
          width: "calc(100vw - 2rem)",
          maxWidth: "52rem",
          fontSize: "clamp(1.8rem, 8vw, 5rem)",
          letterSpacing: "clamp(0.08em, 1.2vw, 0.16em)",
          paddingLeft: "0.12em",
          color: "#fff2cf",
          textShadow:
            "0 0 12px rgba(255,230,174,.92), 0 0 38px rgba(255,188,115,.78), 0 0 82px rgba(255,131,157,.42)",
          animation: `birthday-name-reveal ${FIREWORKS_DURATION_MS / 1000}s ease-in-out 0.2s both`,
        }}
      >
        MANASA99
      </h1>
    </div>,
    document.body,
  );
});
