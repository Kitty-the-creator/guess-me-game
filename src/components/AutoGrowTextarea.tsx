import { useLayoutEffect, useRef, type TextareaHTMLAttributes } from 'react';

interface AutoGrowTextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  value: string;
}

export function AutoGrowTextarea({
  value,
  className = '',
  rows = 1,
  ...rest
}: AutoGrowTextareaProps) {
  const ref = useRef<HTMLTextAreaElement | null>(null);

  useLayoutEffect(() => {
    const syncHeight = () => {
      const el = ref.current;
      if (!el) return;
      el.style.height = 'auto';
      el.style.height = `${el.scrollHeight}px`;
    };

    syncHeight();
    window.addEventListener('resize', syncHeight);
    return () => window.removeEventListener('resize', syncHeight);
  }, [value]);

  return (
    <textarea
      ref={ref}
      rows={rows}
      value={value}
      className={`overflow-hidden resize-none whitespace-pre-wrap wrap-anywhere ${className}`}
      {...rest}
    />
  );
}
