import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowDownRight } from "lucide-react";
import { HERO } from "@/data/content";
import { EASE } from "./Reveal";

/* Symmetric hexagon of six triangles — the OrangeTree mark motif */
const TriHex = ({ cx, cy, r, delay = 0, dur = 9, intensity = 1, rotateDur = 0 }) => {
  const angles = [-90, -30, 30, 90, 150, 210].map((d) => (d * Math.PI) / 180);
  const v = angles.map((a) => [cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  const C = [cx, cy];
  // left-right symmetric opacity pattern, heavier toward the base
  const op = [0.13, 0.24, 0.33, 0.33, 0.24, 0.13].map((o) => o * intensity);
  const tri = (i) =>
    `${C[0]},${C[1]} ${v[i][0]},${v[i][1]} ${v[(i + 1) % 6][0]},${v[(i + 1) % 6][1]}`;
  return (
    <motion.g
      initial={{ opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1, y: [0, -8, 0] }}
      transition={{
        opacity: { duration: 1.3, delay: delay * 0.4, ease: EASE },
        scale: { duration: 1.3, delay: delay * 0.4, ease: EASE },
        y: { duration: dur, delay, repeat: Infinity, ease: "easeInOut" },
      }}
      style={{ transformBox: "fill-box", transformOrigin: "center" }}
    >
      {rotateDur > 0 && (
        <animateTransform
          attributeName="transform"
          attributeType="XML"
          type="rotate"
          from={`0 ${cx} ${cy}`}
          to={`360 ${cx} ${cy}`}
          dur={`${rotateDur}s`}
          repeatCount="indefinite"
        />
      )}
      {op.map((o, i) => (
        <polygon
          key={i}
          points={tri(i)}
          fill="#E85D04"
          fillOpacity={o}
          stroke="#FAF8F5"
          strokeWidth={r > 150 ? 5 : 3.5}
          strokeLinejoin="round"
        />
      ))}
    </motion.g>
  );
};

const HeroBackdrop = ({ glowY }) => (
  <div
    aria-hidden="true"
    className="pointer-events-none absolute inset-y-0 right-0 w-full lg:w-[60%]"
  >
    <motion.div
      style={{ y: glowY }}
      className="absolute -top-40 -right-24 w-[44rem] h-[44rem] rounded-full bg-ochre/15 blur-3xl"
    />
    <motion.div
      style={{ y: glowY }}
      className="absolute top-40 right-40 w-[26rem] h-[26rem] rounded-full bg-ochre/10 blur-3xl"
    />
    <svg
      className="absolute inset-0 h-full w-full hidden lg:block"
      viewBox="0 0 600 820"
      fill="none"
      preserveAspectRatio="xMaxYMid slice"
    >
      <defs>
        <linearGradient id="hero-arc-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#E85D04" stopOpacity="0" />
          <stop offset="55%" stopColor="#E85D04" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#E85D04" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="hero-dot-grad">
          <stop offset="0%" stopColor="#E85D04" />
          <stop offset="100%" stopColor="#E85D04" stopOpacity="0" />
        </radialGradient>
      </defs>

      <path
        id="hero-arc"
        d="M 20 30 C 300 140, 560 300, 470 810"
        stroke="url(#hero-arc-grad)"
        strokeWidth="1.5"
      />
      <path
        d="M 90 -20 C 360 110, 600 300, 540 760"
        stroke="#E85D04"
        strokeOpacity="0.1"
        strokeWidth="1"
      />

      {/* Travelling glow dot on the arc */}
      <circle r="22" fill="url(#hero-dot-grad)">
        <animateMotion dur="9s" repeatCount="indefinite" rotate="auto" keyPoints="0;1" keyTimes="0;1" calcMode="linear">
          <mpath href="#hero-arc" />
        </animateMotion>
      </circle>
      <circle r="4" fill="#E85D04">
        <animateMotion dur="9s" repeatCount="indefinite">
          <mpath href="#hero-arc" />
        </animateMotion>
      </circle>

    </svg>
    {/* Hex cluster: own layer below the navbar, scales down on short screens */}
    <svg
      className="absolute inset-x-0 top-20 bottom-0 h-[calc(100%-5rem)] w-full hidden lg:block"
      viewBox="0 289 600 483"
      fill="none"
      preserveAspectRatio="xMaxYMid meet"
      data-testid="hero-hex-cluster"
    >
      <TriHex cx={439} cy={408} r={103} delay={0} dur={9} intensity={1} />
      <TriHex cx={357} cy={565} r={68} delay={0.6} dur={10} intensity={0.7} />
      <TriHex cx={514} cy={588} r={54} delay={1.1} dur={8} intensity={0.5} />
    </svg>
  </div>
);

const Hero = ({ active = true }) => {
  const { scrollY } = useScroll();
  const glowY = useTransform(scrollY, [0, 600], [0, 160]);

  return (
    <section
      id="hero"
      data-testid="hero-section"
      className="relative flex items-center overflow-hidden pt-20 min-h-[calc(100vh-72px)]"
    >
      <HeroBackdrop glowY={glowY} />

      <div className="relative z-10 px-6 sm:px-12 lg:px-20 max-w-7xl mx-auto w-full py-16 lg:py-20">
        <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl leading-[1.08] tracking-tight text-charcoal max-w-3xl">
          {HERO.lines.map((line, i) => (
            <span key={i} className="block overflow-hidden pb-1">
              <motion.span
                className={`block ${i === HERO.lines.length - 1 ? "italic text-ochre" : ""}`}
                initial={{ y: "110%" }}
                animate={active ? { y: 0 } : { y: "110%" }}
                transition={{ duration: 0.9, delay: 0.15 + i * 0.13, ease: EASE }}
                data-testid={`hero-line-${i}`}
              >
                {line}
              </motion.span>
            </span>
          ))}
        </h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={active ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
          transition={{ duration: 0.8, delay: 0.8, ease: EASE }}
          className="mt-8 max-w-xl text-base sm:text-lg font-light leading-relaxed text-slate-warm"
          data-testid="hero-subline"
        >
          <span className="font-medium text-ochre">OrangeTree</span>{" "}
          <span className="font-medium" style={{ color: "#5A5957" }}>Capital</span>{" "}
          is a family office investing across multiple asset classes, spanning private
          companies, funds, and public markets, with a presence in India and Singapore.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={active ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
          transition={{ duration: 0.8, delay: 1, ease: EASE }}
          className="mt-10"
        >
          <a
            href="#pitch-us"
            data-testid="hero-pitch-us-cta"
            className="group inline-flex items-center gap-3 rounded-full bg-charcoal text-ivory px-8 py-4 text-sm font-semibold tracking-wide shadow-lg hover:bg-ochre hover:scale-[1.02] transition-[background-color,transform] duration-300"
          >
            {HERO.cta}
            <ArrowDownRight
              size={18}
              className="transition-transform duration-300 group-hover:rotate-45"
            />
          </a>
        </motion.div>
      </div>
    </section>
  );
};

export default Hero;
