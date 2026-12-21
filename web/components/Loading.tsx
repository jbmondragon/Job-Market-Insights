/** Grey boxes in the shape of the content that is loading. */
export function Loading({ heights }: { heights: number[] }) {
  return (
    <div role="status" className="space-y-6">
      <span className="sr-only">Loading...</span>
      {heights.map((height, i) => (
        <div key={i} style={{ height }} className="animate-pulse rounded-lg bg-zinc-100 dark:bg-zinc-900" />
      ))}
    </div>
  );
}
