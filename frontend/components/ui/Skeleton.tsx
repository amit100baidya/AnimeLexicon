export function SkeletonCard() {
  return (
    <div className="bg-dark-card rounded-2xl overflow-hidden border border-dark-border">
      <div className="aspect-[2/3] shimmer" />
      <div className="p-3 space-y-2">
        <div className="h-3.5 shimmer rounded-full w-4/5" />
        <div className="h-3 shimmer rounded-full w-2/5" />
        <div className="h-3 shimmer rounded-full w-3/5" />
      </div>
    </div>
  );
}

export function SkeletonRow({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonCard key={i} />
      ))}
    </div>
  );
}

export function SkeletonHero() {
  return (
    <div className="relative min-h-[70vh] bg-dark-50 flex items-end pb-16">
      <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="max-w-2xl space-y-4">
          <div className="h-4 shimmer rounded-full w-24" />
          <div className="h-12 shimmer rounded-2xl w-3/4" />
          <div className="h-4 shimmer rounded-full w-32" />
          <div className="h-4 shimmer rounded-full w-full" />
          <div className="h-4 shimmer rounded-full w-4/5" />
          <div className="flex gap-3 pt-2">
            <div className="h-11 w-36 shimmer rounded-xl" />
            <div className="h-11 w-36 shimmer rounded-xl" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function SkeletonDetail() {
  return (
    <div className="animate-fade-in">
      <div className="min-h-[60vh] shimmer" />
      <div className="max-w-screen-xl mx-auto px-4 py-12 space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-4">
            <div className="aspect-[2/3] shimmer rounded-2xl" />
          </div>
          <div className="md:col-span-2 space-y-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-4 shimmer rounded-full" style={{ width: `${60 + Math.random() * 30}%` }} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
