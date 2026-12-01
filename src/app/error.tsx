"use client";

export default function ErrorBoundary({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-screen items-center justify-center p-5">
      <div className="w-full max-w-md rounded-3xl bg-white p-10 text-center shadow-lg">
        <h1 className="text-xl font-bold">Something went wrong</h1>
        <p className="mt-2 text-sm text-text-secondary">
          An unexpected error occurred. Please try again.
        </p>
        <button onClick={reset} className="btn-primary mx-auto mt-6 justify-center">
          Try again
        </button>
      </div>
    </div>
  );
}
