type Props = {
  label: string;
  all: string;
  options: { value: string; label: string }[];
  value: string | undefined;
  onChange: (value: string) => void;
};

/** A filter dropdown. The first option, `all`, clears the filter. */
export function Select({ label, all, options, value, onChange }: Props) {
  return (
    <select
      aria-label={label}
      value={options.some((o) => o.value === value) ? value : ''}
      onChange={(e) => onChange(e.target.value)}
      className="h-11 max-w-full rounded-md border border-zinc-300 bg-background px-3 text-sm dark:border-zinc-700"
    >
      <option value="">{all}</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>{o.label}</option>
      ))}
    </select>
  );
}
