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
    className={`${className} ${onClick ? 'cursor-pointer transition-colors hover:text-[var(--color-primary)]' : ''}`}
    onClick={onClick}
  >
    <span
      lang={/\p{Script=Han}/u.test(String(value)) ? 'zh-CN' : undefined}
      className={`editorial-display text-[var(--color-text-primary)] tabular-nums ${
        citySize ? `text-${citySize}xl` : 'text-3xl sm:text-4xl'
      }`}
    >
      {intComma(value.toString())}
    </span>
    <span className="editorial-mono ml-2 text-xs font-medium tracking-wider text-[var(--color-text-muted)] uppercase">
      {description}
    </span>
  </div>
);

export default Stat;
