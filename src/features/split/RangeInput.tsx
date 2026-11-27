import { MESSAGES } from '@/core/messages';

interface RangeInputProps {
  value: string;
  onChange: (value: string) => void;
  pageCount: number;
  errors: string[];
  disabled?: boolean;
}

export function RangeInput({
  value,
  onChange,
  pageCount,
  errors,
  disabled = false,
}: RangeInputProps) {
  const hasError = errors.length > 0;

  return (
    <div>
      <label className="block text-sm font-medium text-heading mb-2" htmlFor="split-range-input">
        Pages to extract
      </label>
      <input
        id="split-range-input"
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        placeholder={MESSAGES.split.rangePlaceholder}
        aria-invalid={hasError}
        aria-describedby="split-range-help"
        className={`w-full px-3 py-2 border rounded-md font-mono text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 ${
          hasError
            ? 'border-error focus:border-error'
            : 'border-border focus:border-primary'
        } disabled:opacity-50`}
      />
      <div id="split-range-help" className="mt-1.5 min-h-5 text-xs">
        {hasError ? (
          <p className="text-error">{errors[0]}</p>
        ) : (
          <p className="text-body">
            Use 1-based page numbers, e.g. <span className="font-mono">1-3, 5, 8-12</span>.
            Valid range: 1–{pageCount}.
          </p>
        )}
      </div>
    </div>
  );
}
