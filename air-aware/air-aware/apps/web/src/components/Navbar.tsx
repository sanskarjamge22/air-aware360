'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  MapPin,
  Menu,
  X,
  Wind,
  Sparkles,
  Eye,
  Loader2
} from 'lucide-react';
import { useAirAware } from '@/context/AirAwareContext';

const NAV_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/live', label: 'Live AQI' },
  { href: '/map', label: 'Live Map' },
  { href: '/cities', label: 'Cities' },
  { href: '/compare', label: 'Compare' },
  { href: '/predictions', label: 'Prediction' },
  { href: '/health', label: 'Health' },
  { href: '/awareness', label: 'Awareness' },
  { href: '/sources', label: 'Data Sources' }
];

export function Navbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const {
    requestUserLocation,
    locationState,
    reducedMotion,
    toggleReducedMotion,
    airaOpen,
    setAiraOpen
  } = useAirAware();

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#050912]/90 backdrop-blur-md">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-cyan-400 focus:px-4 focus:py-2 focus:font-semibold focus:text-slate-950"
      >
        Skip to main content
      </a>

      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2.5 text-slate-100 hover:text-cyan-300"
          aria-label="AIR AWARE Home"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-400/40 bg-cyan-500/15 text-cyan-300">
            <Wind className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="flex flex-col leading-tight">
            <span className="text-base font-bold tracking-wider">AIR AWARE</span>
            <span className="hidden text-[10px] uppercase tracking-widest text-slate-400 xl:block">
              Environmental Intelligence
            </span>
          </span>
        </Link>

        <nav aria-label="Primary navigation" className="hidden items-center gap-1 lg:flex">
          {NAV_LINKS.map((link) => {
            const active =
              link.href === '/'
                ? pathname === '/'
                : pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-400/30'
                    : 'text-slate-300 hover:bg-slate-800/70 hover:text-white border border-transparent'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={requestUserLocation}
            disabled={locationState.status === 'requesting'}
            title="Request browser geolocation (only used transiently to match nearest city)"
            className="inline-flex whitespace-nowrap items-center gap-1.5 rounded-lg border border-cyan-400/40 bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25 disabled:opacity-60"
          >
            {locationState.status === 'requesting' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">Use My Location</span>
            <span className="sm:hidden">Locate</span>
          </button>

          <button
            type="button"
            onClick={() => setAiraOpen(!airaOpen)}
            aria-expanded={airaOpen}
            aria-label="Toggle AIRA Environmental Guide"
            className="hidden items-center gap-1.5 rounded-lg border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25 sm:inline-flex"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>AIRA</span>
          </button>

          <button
            type="button"
            onClick={toggleReducedMotion}
            aria-pressed={reducedMotion}
            title={reducedMotion ? 'Reduced motion enabled' : 'Enable reduced motion'}
            className={`hidden rounded-lg border px-2 py-1.5 text-xs md:inline-flex items-center gap-1 ${
              reducedMotion
                ? 'border-amber-400/40 bg-amber-500/15 text-amber-200'
                : 'border-slate-700 bg-slate-900/70 text-slate-300 hover:text-white'
            }`}
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="sr-only">Toggle Reduced Motion</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-expanded={mobileOpen}
            aria-label="Toggle navigation menu"
            className="rounded-lg border border-slate-700 bg-slate-900/80 p-2 text-slate-200 lg:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {locationState.message && (
        <div
          role="status"
          aria-live="polite"
          className="border-t border-slate-800/80 bg-slate-900/90 px-4 py-1.5 text-center text-xs text-slate-300"
        >
          {locationState.message}
        </div>
      )}

      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-slate-800 bg-[#070c17] px-4 py-3 lg:hidden"
        >
          <div className="grid grid-cols-2 gap-2">
            {NAV_LINKS.map((link) => {
              const active = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className={`rounded-lg px-3 py-2 text-sm font-medium ${
                    active
                      ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-400/30'
                      : 'bg-slate-900/70 text-slate-300 hover:text-white'
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
            <Link
              href="/population"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg bg-slate-900/70 px-3 py-2 text-sm font-medium text-slate-300"
            >
              Population Exposure
            </Link>
            <Link
              href="/architecture"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg bg-slate-900/70 px-3 py-2 text-sm font-medium text-slate-300"
            >
              Architecture
            </Link>
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-slate-800 pt-3">
            <button
              type="button"
              onClick={toggleReducedMotion}
              className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-200"
            >
              {reducedMotion ? 'Motion: Reduced' : 'Motion: Standard'}
            </button>
            <button
              type="button"
              onClick={() => {
                setAiraOpen(!airaOpen);
                setMobileOpen(false);
              }}
              className="rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200"
            >
              Open AIRA Guide
            </button>
          </div>
        </nav>
      )}
    </header>
  );
}
