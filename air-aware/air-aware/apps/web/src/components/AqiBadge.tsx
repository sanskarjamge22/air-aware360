import { HEALTH_RISK_CATEGORIES, classifyAqiCategory } from '@air-aware/shared';

interface AqiBadgeProps {
  aqi: number;
  size?: 'sm' | 'md' | 'lg';
  showNumber?: boolean;
}

export function AqiBadge({ aqi, size = 'md', showNumber = true }: AqiBadgeProps) {
  const key = classifyAqiCategory(aqi);
  const info = HEALTH_RISK_CATEGORIES[key];

  const sizeClass =
    size === 'sm'
      ? 'px-2 py-0.5 text-xs'
      : size === 'lg'
        ? 'px-3.5 py-1.5 text-sm'
        : 'px-2.5 py-1 text-xs';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-medium ${info.badgeClass} ${sizeClass}`}
    >
      <span
        aria-hidden="true"
        className="h-2 w-2 rounded-full shrink-0"
        style={{ backgroundColor: info.colorHex }}
      />
      {showNumber && <span className="font-mono font-semibold">{aqi}</span>}
      <span>{info.label}</span>
    </span>
  );
}
