import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center justify-center px-4 py-20 text-center">
      <h1 className="font-display text-3xl font-bold text-white">Page Not Found</h1>
      <p className="mt-2 text-sm text-slate-400">
        No verified environmental intelligence route exists at this address.
      </p>
      <Link
        href="/"
        className="mt-6 rounded-xl bg-cyan-400 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-cyan-300"
      >
        Return to AIR AWARE Home
      </Link>
    </div>
  );
}
