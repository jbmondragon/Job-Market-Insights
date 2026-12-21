'use client';

export default function Error({ retry }: { error: Error; retry: () => void }) {
  return (
    <div role="alert" className="space-y-4 py-16 text-center">
      <h1 className="text-xl font-semibold">The data could not be loaded</h1>
      <p className="text-zinc-600 dark:text-zinc-400">The server may be starting up or unavailable. Please try again in a moment.</p>
      <button onClick={() => retry()} className="h-10 cursor-pointer rounded-md border border-zinc-300 px-4 text-sm dark:border-zinc-700">
        Try again
      </button>
    </div>
  );
}
