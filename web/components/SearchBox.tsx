'use client';
import { useEffect, useRef } from 'react';
import { MAX_SEARCH_LENGTH } from '@/lib/filters';

/** Searches 400 ms after the last key press. */
export function SearchBox({ value, onSearch }: { value: string; onSearch: (text: string) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const timer = useRef<number>(undefined);

  // Follows the URL, for example after the back button, but never overwrites text being typed.
  useEffect(() => {
    if (input.current && input.current !== document.activeElement) input.current.value = value;
  }, [value]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  return (
    <input
      ref={input}
      type="search"
      aria-label="Search jobs"
      placeholder="Search title or company"
      defaultValue={value}
      maxLength={MAX_SEARCH_LENGTH}
      onChange={(e) => {
        const text = e.target.value.trim();
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => onSearch(text), 400);
      }}
      className="h-11 min-w-56 flex-1 rounded-md border border-zinc-300 bg-background px-3 text-sm dark:border-zinc-700"
    />
  );
}
