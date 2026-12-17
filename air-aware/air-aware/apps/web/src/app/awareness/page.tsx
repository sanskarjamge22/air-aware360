import { BookOpen, CheckCircle2, Wind, Eye, Brain, Heart, Baby, Users } from 'lucide-react';
import { HEALTH_DISCLAIMER } from '@air-aware/shared';

const ORGAN_CARDS = [
  {
    title: 'Lungs & Airways',
    icon: Wind,
    color: 'text-cyan-300',
    body: 'Fine particles (PM2.5) and nitrogen dioxide (NO₂) irritate bronchial linings, trigger inflammation, and can worsen asthma or bronchitis symptoms.'
  },
  {
    title: 'Heart & Vascular System',
    icon: Heart,
    color: 'text-rose-300',
    body: 'Ultrafine particles entering the bloodstream are linked in epidemiological studies to elevated vascular inflammation and blood pressure strain.'
  },
  {
    title: 'Brain & Cognitive Focus',
    icon: Brain,
    color: 'text-indigo-300',
    body: 'Sustained exposure to high particulate levels can contribute to fatigue, headaches, and reduced cognitive performance.'
  },
  {
    title: 'Eyes & Mucous Membranes',
    icon: Eye,
    color: 'text-amber-300',
    body: 'Coarse dust (PM10), smoke, and ground-level ozone commonly cause eye watering, dryness, and throat irritation.'
  },
  {
    title: 'Children',
    icon: Baby,
    color: 'text-emerald-300',
    body: 'Children breathe faster per kilogram of body weight and have developing lungs, making outdoor AQI checks vital before school sports.'
  },
  {
    title: 'Older Adults (65+)',
    icon: Users,
    color: 'text-sky-300',
    body: 'Pre-existing cardiac or respiratory conditions make older adults more sensitive to short-term pollution spikes.'
  }
];

const CITIZEN_ACTIONS = [
  'Check live AQI and PM2.5 before planning outdoor runs, cycling, or children’s playtime.',
  'Reduce unnecessary private vehicle trips; combine errands or use metro/public transit where practical.',
  'Never burn dry leaves, household waste, or plastics in open spaces.',
  'Keep vehicle engines, tyres, and emission checks (PUC) regularly maintained.',
  'Prefer walking or cycling along quieter green corridors away from heavy arterial traffic.',
  'Support clean cooking energy, rooftop solar, and dust-control compliance around construction sites.',
  'Follow official CPCB / MPCB / municipal health advisories during severe pollution episodes.'
];

export default function AwarenessPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:px-6">
      <div>
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-300">
          <BookOpen className="h-4 w-4" aria-hidden="true" />
          <span>Public Environmental Literacy</span>
        </div>
        <h1 className="mt-1 font-display text-3xl font-bold text-white">
          Understanding Air Quality &amp; Pollutants
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Clear scientific explanations designed for everyday citizens — no jargon, no exaggeration.
        </p>
      </div>

      {/* Core Concepts */}
      <section className="grid gap-4 md:grid-cols-3">
        <article className="glass-panel rounded-2xl p-6">
          <h2 className="text-xl font-bold text-white">What is AQI?</h2>
          <p className="mt-2 text-xs leading-relaxed text-slate-300">
            The <strong>Air Quality Index (AQI)</strong> translates complex pollutant measurements
            into a single 0–500 scale. Lower values (0–50) represent clean air; higher values indicate
            increasing health risk for sensitive groups and the general public.
          </p>
        </article>

        <article className="glass-panel rounded-2xl p-6">
          <h2 className="text-xl font-bold text-white">What is PM2.5?</h2>
          <p className="mt-2 text-xs leading-relaxed text-slate-300">
            <strong>PM2.5</strong> refers to tiny airborne particles 2.5 micrometers or smaller in
            diameter — roughly 30 times thinner than a human hair. Because they are so small, they
            bypass nasal filtration and reach deep lung alveoli.
          </p>
        </article>

        <article className="glass-panel rounded-2xl p-6">
          <h2 className="text-xl font-bold text-white">What is PM10?</h2>
          <p className="mt-2 text-xs leading-relaxed text-slate-300">
            <strong>PM10</strong> consists of inhalable coarse particles up to 10 micrometers wide,
            commonly originating from unpaved road dust, construction activity, and windblown soil.
            They primarily irritate upper airways and eyes.
          </p>
        </article>
      </section>

      {/* Body Impacts */}
      <section aria-labelledby="body-impact-heading" className="space-y-4">
        <h2 id="body-impact-heading" className="text-2xl font-bold text-white">
          How Air Pollution Affects the Body &amp; Vulnerable Groups
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {ORGAN_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <div key={card.title} className="glass-panel rounded-2xl p-5">
                <Icon className={`h-5 w-5 ${card.color}`} aria-hidden="true" />
                <h3 className="mt-2 text-base font-bold text-white">{card.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{card.body}</p>
              </div>
            );
          })}
        </div>
        <p className="text-xs text-slate-400">{HEALTH_DISCLAIMER}</p>
      </section>

      {/* Common Sources & Citizen Actions */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="glass-panel rounded-2xl p-6">
          <h2 className="text-xl font-bold text-white">Common Urban Pollution Sources</h2>
          <ul className="mt-4 space-y-2.5 text-xs leading-relaxed text-slate-300">
            <li><strong>Vehicular Exhaust:</strong> Tailpipe PM2.5, NO₂, and CO concentrated near highways and junctions.</li>
            <li><strong>Construction &amp; Road Dust:</strong> Resuspended coarse PM10 from demolition, excavation, and unpaved shoulders.</li>
            <li><strong>Industrial &amp; Power Emissions:</strong> Localized SO₂, particulates, and combustion aerosols from industrial belts.</li>
            <li><strong>Open Waste &amp; Biomass Burning:</strong> High-toxicity fine smoke particles from garbage burning and seasonal crop residue.</li>
            <li><strong>Meteorology &amp; Inversions:</strong> Calm winds and winter night-time inversions trap surface emissions close to breathing height.</li>
          </ul>
        </section>

        <section className="glass-panel rounded-2xl p-6">
          <h2 className="text-xl font-bold text-white">What Citizens Can Do</h2>
          <ul className="mt-4 space-y-2.5">
            {CITIZEN_ACTIONS.map((action) => (
              <li key={action} className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-200">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                <span>{action}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
