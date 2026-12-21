'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const LINKS = [
  { href: '/', label: 'Overview' },
  { href: '/skills', label: 'Skills' },
  { href: '/salaries', label: 'Salaries' },
  { href: '/jobs', label: 'Jobs' },
  { href: '/fit', label: 'My fit' },
  { href: '/quality', label: 'Quality' },
  { href: '/methodology', label: 'Methodology' },
];

export function NavBar() {
  const pathname = usePathname();
  return (
    <header className="border-b border-zinc-200 dark:border-zinc-800">
      <nav aria-label="Main" className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 px-4 py-2 text-sm">
        <Link href="/" className="flex min-h-11 items-center font-semibold">Job Market Insights</Link>
        {LINKS.map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            aria-current={pathname === href ? 'page' : undefined}
            className="flex min-h-11 min-w-11 items-center text-zinc-600 hover:text-foreground aria-[current=page]:font-medium aria-[current=page]:text-foreground aria-[current=page]:underline aria-[current=page]:underline-offset-8 dark:text-zinc-400"
          >
            {label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
