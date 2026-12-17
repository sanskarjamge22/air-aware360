import { Shield, Eye, Lock, Info } from 'lucide-react';

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-10 px-4 py-8 sm:px-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-white">About AIR AWARE</h1>
        <p className="mt-2 text-base text-cyan-200">
          &ldquo;See the Air. Understand the Risk. Protect Your Health.&rdquo;
        </p>
        <p className="mt-3 text-sm leading-relaxed text-slate-300">
          AIR AWARE was built to bridge the gap between raw environmental numbers and everyday
          public health understanding. By combining 3D spatial exploration, live mapping,
          explainable machine learning forecasts, and clear health interpretation, citizens can
          understand what is in the air around them and make informed daily decisions.
        </p>
      </div>

      <section id="privacy" className="glass-panel rounded-2xl p-6 space-y-3">
        <div className="flex items-center gap-2">
          <Lock className="h-5 w-5 text-cyan-400" aria-hidden="true" />
          <h2 className="text-xl font-bold text-white">Privacy &amp; Location Policy</h2>
        </div>
        <ul className="list-disc space-y-2 pl-5 text-xs leading-relaxed text-slate-300">
          <li>
            <strong>Explicit Permission Only:</strong> Browser geolocation is requested solely when
            you click &ldquo;Use My Location&rdquo;.
          </li>
          <li>
            <strong>No Permanent Storage of Precise Coordinates:</strong> Latitude and longitude are
            used transiently in-memory to identify your nearest supported city and are never saved
            to our database.
          </li>
          <li>
            <strong>Manual Alternative Always Available:</strong> Every feature works cleanly via
            manual city selection if location access is declined.
          </li>
          <li>
            <strong>Minimal Alert Preferences:</strong> If you opt into threshold alerts, only your
            selected city ID, AQI threshold, and notification preference are stored using a signed
            anonymous session cookie — no names, emails, or personal identifiers are collected.
          </li>
        </ul>
      </section>

      <section id="accessibility" className="glass-panel rounded-2xl p-6 space-y-3">
        <div className="flex items-center gap-2">
          <Eye className="h-5 w-5 text-emerald-400" aria-hidden="true" />
          <h2 className="text-xl font-bold text-white">Accessibility Commitment (WCAG 2.2 AA)</h2>
        </div>
        <ul className="list-disc space-y-2 pl-5 text-xs leading-relaxed text-slate-300">
          <li>Keyboard navigation with skip-to-content link and visible high-contrast focus outlines.</li>
          <li>No information conveyed by color alone — all AQI statuses include numeric values and text labels.</li>
          <li>Built-in Reduced Motion toggle and automatic respect for OS reduced-motion preferences.</li>
          <li>2D SVG/spatial fallback for WebGL 3D globe and keyboard-accessible city directory alongside MapLibre GL.</li>
        </ul>
      </section>

      <section id="contact" className="glass-panel rounded-2xl p-6 space-y-2">
        <div className="flex items-center gap-2">
          <Shield className="h-5 w-5 text-indigo-400" aria-hidden="true" />
          <h2 className="text-xl font-bold text-white">Disclaimers &amp; Project Contact</h2>
        </div>
        <p className="text-xs leading-relaxed text-slate-300">
          <Info className="mr-1 inline h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
          Health interpretations are for public awareness and do not replace professional medical advice.
          AI AQI predictions are statistical estimates and not guaranteed forecasts.
        </p>
        <p className="text-xs text-slate-400">
          Maintained as an open environmental intelligence platform · Contact: airaware-project@example.org
        </p>
      </section>
    </div>
  );
}
