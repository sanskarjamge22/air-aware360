import Link from 'next/link';
import { Wind } from 'lucide-react';

export function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-800/80 bg-[#04070e] text-slate-400">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2 text-slate-100">
              <Wind className="h-5 w-5 text-cyan-400" aria-hidden="true" />
              <span className="text-base font-bold tracking-wider">AIR AWARE</span>
            </div>
            <p className="mt-2 text-sm text-slate-300">
              &ldquo;See the Air. Understand the Risk. Protect Your Health.&rdquo;
            </p>
            <p className="mt-3 max-w-md text-xs text-slate-400">
              Built for environmental awareness and public information. Environmental and health metrics
              include source attribution and clear separation between verified feeds, statistical estimates,
              and fallback baseline datasets.
            </p>
          </div>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-200">
              Intelligence
            </h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link href="/live" className="hover:text-cyan-300">Live AQI Dashboard</Link></li>
              <li><Link href="/map" className="hover:text-cyan-300">Interactive Map</Link></li>
              <li><Link href="/predictions" className="hover:text-cyan-300">AI Predictions</Link></li>
              <li><Link href="/population" className="hover:text-cyan-300">Population Exposure</Link></li>
              <li><Link href="/compare" className="hover:text-cyan-300">Compare Cities</Link></li>
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-200">
              Governance &amp; Trust
            </h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link href="/about" className="hover:text-cyan-300">About Air Aware</Link></li>
              <li><Link href="/sources" className="hover:text-cyan-300">Data Sources</Link></li>
              <li><Link href="/architecture" className="hover:text-cyan-300">Methodology &amp; Architecture</Link></li>
              <li><Link href="/about#privacy" className="hover:text-cyan-300">Privacy</Link></li>
              <li><Link href="/about#accessibility" className="hover:text-cyan-300">Accessibility</Link></li>
              <li>
                <a
                  href="https://github.com/air-aware/air-aware"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-cyan-300"
                >
                  GitHub Repository
                </a>
              </li>
              <li><Link href="/about#contact" className="hover:text-cyan-300">Contact</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-start justify-between gap-2 border-t border-slate-800/80 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center">
          <p>Built for environmental awareness and public information.</p>
          <p>
            Health &amp; prediction outputs are educational estimates — not medical diagnoses or guaranteed forecasts.
          </p>
        </div>
      </div>
    </footer>
  );
}
