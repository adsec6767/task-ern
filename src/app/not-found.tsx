import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center p-5">
      <div className="w-full max-w-md rounded-3xl bg-white p-10 text-center shadow-lg">
        <p className="text-sm font-semibold text-primary">404</p>
        <h1 className="mt-2 text-xl font-bold">Page not found</h1>
        <p className="mt-2 text-sm text-text-secondary">
          The page you are looking for does not exist or has moved.
        </p>
        <Link href="/dashboard" className="btn-primary mx-auto mt-6 justify-center">
          Go to dashboard
        </Link>
      </div>
    </div>
  );
}
