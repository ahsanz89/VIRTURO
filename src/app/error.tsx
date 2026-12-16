"use client";
export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="grid min-h-[60dvh] place-items-center px-5 text-center">
      <div>
        <h1 className="font-display text-3xl font-semibold">Something went wrong.</h1>
        <p className="mt-3 text-titanium">Please try again. If it keeps happening, the service may be temporarily unavailable.</p>
        <button onClick={reset} className="mt-6 inline-flex h-11 items-center rounded-full bg-champagne px-6 text-sm font-medium text-midnight">Try again</button>
      </div>
    </main>
  );
}
