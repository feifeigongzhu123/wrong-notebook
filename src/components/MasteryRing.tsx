import { masteryColor } from "@/lib/review";

export default function MasteryRing({
  value,
  size = 44,
  stroke = 4,
  showLabel = true,
}: {
  value: number;
  size?: number;
  stroke?: number;
  showLabel?: boolean;
}) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const percent = Math.min(1, Math.max(0, value));
  const color = masteryColor(percent);

  return (
    <div
      className="relative shrink-0"
      style={{ width: size, height: size }}
      aria-label={`掌握度 ${Math.round(percent * 100)}%`}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(35,32,27,0.08)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${circumference * percent} ${circumference}`}
        />
      </svg>
      {showLabel ? (
        <span
          className="absolute inset-0 flex items-center justify-center font-semibold tabular-nums"
          style={{ color, fontSize: Math.max(9, size * 0.24) }}
        >
          {Math.round(percent * 100)}
        </span>
      ) : null}
    </div>
  );
}
