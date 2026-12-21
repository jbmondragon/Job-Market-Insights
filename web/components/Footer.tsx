const SOURCES = {
  Arbeitnow: 'https://www.arbeitnow.com',
  Himalayas: 'https://himalayas.app',
  Remotive: 'https://remotive.com',
};

function Source({ name }: { name: keyof typeof SOURCES }) {
  return (
    <a href={SOURCES[name]} target="_blank" rel="noopener" className="inline-block py-3 underline underline-offset-2 hover:text-foreground">
      {name}
    </a>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-zinc-200 dark:border-zinc-800">
      <p className="mx-auto max-w-6xl px-4 py-3 text-sm text-zinc-600 dark:text-zinc-400">
        Job data from <Source name="Arbeitnow" />, <Source name="Himalayas" /> and <Source name="Remotive" />
      </p>
    </footer>
  );
}
