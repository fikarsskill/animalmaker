import React, { useEffect, useState } from 'react';

interface EditableNumberInputProps {
  value: number;
  min: number;
  max: number;
  step?: number;
  decimals?: number;
  suffix?: string;
  ariaLabel?: string;
  onChange: (val: number) => void;
}

export const EditableNumberInput: React.FC<EditableNumberInputProps> = ({
  value,
  min,
  max,
  step = 0.01,
  decimals,
  suffix,
  ariaLabel,
  onChange,
}) => {
  const precision =
    decimals !== undefined ? decimals : step >= 1 ? 0 : step < 0.01 ? 3 : 2;
  const formatVal = (v: number) =>
    Number.isFinite(v) ? v.toFixed(precision) : '0';

  const [focused, setFocused] = useState(false);
  const [draft, setDraft] = useState(() => formatVal(value));

  useEffect(() => {
    if (!focused) {
      setDraft(formatVal(value));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, precision, focused]);

  const clampValue = (n: number) => Math.max(min, Math.min(max, n));

  const commitDraft = () => {
    const normalized = draft.replace(',', '.').trim();
    const parsed = parseFloat(normalized);
    if (Number.isFinite(parsed)) {
      const clamped = clampValue(parsed);
      onChange(clamped);
      setDraft(formatVal(clamped));
    } else {
      setDraft(formatVal(value));
    }
  };

  return (
    <div className="inline-flex items-center gap-1 shrink-0">
      <input
        type="text"
        inputMode="decimal"
        aria-label={ariaLabel}
        value={focused ? draft : formatVal(value)}
        onFocus={(e) => {
          setFocused(true);
          setDraft(formatVal(value));
          e.currentTarget.select();
        }}
        onChange={(e) => {
          const next = e.target.value;
          setDraft(next);
          const normalized = next.replace(',', '.').trim();
          if (
            normalized === '' ||
            normalized === '-' ||
            normalized === '.' ||
            normalized === '-.' ||
            normalized.endsWith('.')
          ) {
            return;
          }
          const parsed = parseFloat(normalized);
          if (Number.isFinite(parsed) && parsed >= min && parsed <= max) {
            onChange(parsed);
          }
        }}
        onBlur={() => {
          setFocused(false);
          commitDraft();
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            commitDraft();
            e.currentTarget.blur();
          } else if (e.key === 'Escape') {
            e.preventDefault();
            setDraft(formatVal(value));
            setFocused(false);
            e.currentTarget.blur();
          }
        }}
        className="w-16 text-right font-mono-tabular text-[11px] bg-white/6 hover:bg-white/10 focus:bg-[#23252C] text-neutral-100 border border-white/10 focus:border-[#E58B49] rounded px-1.5 py-0.5 outline-none transition-colors"
      />
      {suffix && (
        <span className="text-[10px] text-neutral-400 font-mono-tabular">
          {suffix}
        </span>
      )}
    </div>
  );
};
