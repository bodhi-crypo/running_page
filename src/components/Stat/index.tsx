import { intComma } from '@/utils/utils';

interface IStatProperties {
  value: string | number;
  description: string;
  className?: string;
  citySize?: number;
  onClick?: () => void;
}

const Stat = ({
  value,
  description,
  className = 'pb-2 w-full',
  citySize,
  onClick,
}: IStatProperties) => (
  <div
    className={`${className} ${onClick ? 'cursor-pointer transition-opacity hover:opacity-80' : ''}`}
    onClick={onClick}
  >
    <span
      className={`font-[var(--font-mono)] font-bold tracking-tight text-[var(--color-primary)] tabular-nums ${
        citySize ? `text-${citySize}xl` : 'text-3xl sm:text-4xl'
      }`}
    >
      {intComma(value.toString())}
    </span>
    <span className="ml-1.5 text-sm font-medium text-[var(--color-text-muted)]">
      {description}
    </span>
  </div>
);

export default Stat;
