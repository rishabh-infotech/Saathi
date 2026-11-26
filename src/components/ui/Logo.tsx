import { useNavigate } from "react-router-dom";

interface LogoProps {
  size?: "sm" | "md" | "lg";
  showTagline?: boolean;
  light?: boolean;
}

const sizes = {
  sm: { orb: "w-7 h-7", name: "text-base", tag: "text-[10px]", icon: 14 },
  md: { orb: "w-8 h-8", name: "text-lg", tag: "text-[11px]", icon: 16 },
  lg: { orb: "w-10 h-10", name: "text-2xl", tag: "text-xs", icon: 20 },
};

export default function Logo({
  size = "md",
  showTagline = false,
  light = true,
}: LogoProps) {
  const s = sizes[size];
  const navigate = useNavigate();

  return (
    <button
      onClick={() => navigate("/")}
      className="flex items-center gap-2.5 cursor-pointer group"
    >
      <div
        className={`${s.orb} rounded-full bg-gradient-to-br from-sage-300 to-sage-500
        flex items-center justify-center shadow-glow-sage group-hover:shadow-lg transition-shadow`}
      >
        <svg width={s.icon} height={s.icon} viewBox="0 0 20 20" fill="none">
          <circle cx="10" cy="8" r="3.5" fill="#1a3020" />
          <path
            d="M3 18c0-3.9 3.1-7 7-7s7 3.1 7 7"
            stroke="#1a3020"
            strokeWidth="2"
            strokeLinecap="round"
            fill="none"
          />
        </svg>
      </div>
      <div>
        <div
          className={`${s.name} font-serif ${light ? "text-[var(--text-primary)]" : "text-white"} leading-none`}
        >
          Saathi
        </div>
        {showTagline && (
          <div
            className={`${s.tag} text-sage-300 font-medium leading-none mt-0.5`}
          >
            — your companion
          </div>
        )}
      </div>
    </button>
  );
}
