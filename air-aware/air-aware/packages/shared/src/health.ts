import type {
  AqiCategoryKey,
  HealthRiskAssessment,
  HealthRiskCategoryInfo,
  PollutantConcentrations
} from './types.js';
import { classifyAqiCategory } from './aqi.js';

export const HEALTH_RISK_CATEGORIES: Record<AqiCategoryKey, HealthRiskCategoryInfo> = {
  GOOD: {
    key: 'GOOD',
    label: 'Good',
    aqiMin: 0,
    aqiMax: 50,
    colorHex: '#10b981',
    textClass: 'text-emerald-300',
    badgeClass: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40',
    meaning: 'Air quality is satisfactory, and air pollution poses little or no risk.',
    affectedGroups: ['General population experiences minimal impact'],
    precautions: [
      'Ideal conditions for outdoor exercise, walking, and cycling.',
      'Keep indoor spaces ventilated with fresh outdoor air when comfortable.'
    ],
    outdoorActivityGuidance: 'Unrestricted outdoor activity recommended.'
  },
  MODERATE: {
    key: 'MODERATE',
    label: 'Moderate',
    aqiMin: 51,
    aqiMax: 100,
    colorHex: '#eab308',
    textClass: 'text-amber-300',
    badgeClass: 'bg-amber-500/20 text-amber-200 border-amber-400/40',
    meaning:
      'Air quality is acceptable, though there may be a risk for people who are unusually sensitive to air pollution.',
    affectedGroups: [
      'People with asthma or chronic respiratory sensitivity',
      'Outdoor workers with prolonged exposure'
    ],
    precautions: [
      'Unusually sensitive individuals should monitor symptoms during prolonged outdoor exertion.',
      'Prefer routes away from heavy traffic corridors during peak hours.'
    ],
    outdoorActivityGuidance: 'Normal outdoor activity; sensitive individuals should pace intense workouts.'
  },
  UNHEALTHY_FOR_SENSITIVE: {
    key: 'UNHEALTHY_FOR_SENSITIVE',
    label: 'Unhealthy for Sensitive Groups',
    aqiMin: 101,
    aqiMax: 150,
    colorHex: '#f97316',
    textClass: 'text-orange-300',
    badgeClass: 'bg-orange-500/20 text-orange-200 border-orange-400/40',
    meaning:
      'Members of sensitive groups may experience health effects. The general public is less likely to be affected.',
    affectedGroups: [
      'Children and developing lungs',
      'Older adults (65+)',
      'People with asthma, COPD, or cardiovascular conditions'
    ],
    precautions: [
      'Sensitive groups should reduce prolonged or heavy outdoor exertion.',
      'Keep rescue inhalers accessible if prescribed by a physician.',
      'Consider a well-fitted N95/KN95 mask near busy roads or construction dust.'
    ],
    outdoorActivityGuidance: 'Limit prolonged outdoor exertion for sensitive groups.'
  },
  UNHEALTHY: {
    key: 'UNHEALTHY',
    label: 'Unhealthy',
    aqiMin: 151,
    aqiMax: 200,
    colorHex: '#ef4444',
    textClass: 'text-rose-300',
    badgeClass: 'bg-rose-500/20 text-rose-200 border-rose-400/40',
    meaning:
      'Some members of the general public may experience health effects; sensitive groups may experience more serious effects.',
    affectedGroups: [
      'Everyone, especially children, older adults, pregnant individuals, and people with heart or lung disease'
    ],
    precautions: [
      'Reduce prolonged or heavy outdoor exertion for all individuals.',
      'Move strenuous exercise indoors and close windows during pollution peaks.',
      'Use an N95/KN95 respirator when commuting in high-traffic zones.'
    ],
    outdoorActivityGuidance: 'Avoid prolonged outdoor exertion; shift workouts indoors.'
  },
  VERY_UNHEALTHY: {
    key: 'VERY_UNHEALTHY',
    label: 'Very Unhealthy',
    aqiMin: 201,
    aqiMax: 300,
    colorHex: '#a855f7',
    textClass: 'text-purple-300',
    badgeClass: 'bg-purple-500/20 text-purple-200 border-purple-400/40',
    meaning:
      'Health alert: the risk of health effects is increased for everyone across the population.',
    affectedGroups: ['Entire population; severe risk for children, elderly, and cardiorespiratory patients'],
    precautions: [
      'Avoid all prolonged or heavy outdoor physical activity.',
      'Keep windows sealed and run HEPA indoor air filtration if available.',
      'Wear a properly fitted N95/FFP2 mask if outdoor travel is essential.'
    ],
    outdoorActivityGuidance: 'Stay indoors where possible; cancel outdoor sports events.'
  },
  HAZARDOUS: {
    key: 'HAZARDOUS',
    label: 'Hazardous',
    aqiMin: 301,
    aqiMax: 500,
    colorHex: '#9f1239',
    textClass: 'text-red-200',
    badgeClass: 'bg-red-900/50 text-red-100 border-red-400/50',
    meaning:
      'Health warning of emergency conditions: everyone is more likely to be seriously affected.',
    affectedGroups: ['All populations require immediate exposure reduction'],
    precautions: [
      'Remain indoors with filtered air and avoid physical exertion.',
      'Follow local public health advisories and school/workplace guidance.',
      'Seek prompt medical care if experiencing shortness of breath, chest pain, or wheezing.'
    ],
    outdoorActivityGuidance: 'Avoid outdoor exposure.'
  }
};

const POLLUTANT_EXPLANATIONS: Record<keyof PollutantConcentrations, string> = {
  pm25: 'Fine particulate matter (<=2.5 µm) can penetrate deep into lung alveoli and enter the bloodstream.',
  pm10: 'Inhalable coarse particles (<=10 µm) irritate airways, nasal passages, and eyes.',
  no2: 'Nitrogen dioxide from traffic and combustion inflames airway linings and increases respiratory susceptibility.',
  so2: 'Sulfur dioxide from industrial and fuel combustion can trigger bronchoconstriction in sensitive airways.',
  co: 'Carbon monoxide reduces oxygen delivery in blood, particularly relevant in dense enclosed traffic corridors.',
  o3: 'Ground-level ozone formed by sunlight and precursor gases irritates lung tissue and lowers respiratory capacity.'
};

export const HEALTH_DISCLAIMER =
  'This information is for public awareness and does not replace professional medical advice.';

export function evaluateHealthRisk(
  aqi: number,
  dominantPollutant: keyof PollutantConcentrations
): HealthRiskAssessment {
  const key = classifyAqiCategory(aqi);
  const category = HEALTH_RISK_CATEGORIES[key];

  const riskLevel: 'Low' | 'Moderate' | 'Elevated' | 'High' =
    aqi <= 50 ? 'Low' : aqi <= 100 ? 'Moderate' : aqi <= 200 ? 'Elevated' : 'High';

  return {
    aqi,
    category,
    dominantPollutant,
    dominantPollutantNote: POLLUTANT_EXPLANATIONS[dominantPollutant],
    organImpacts: [
      {
        organ: 'Lungs',
        riskLevel,
        explanation:
          aqi <= 50
            ? 'Minimal airway irritation expected.'
            : 'Fine particles and irritant gases can inflame bronchial passages and reduce lung function.'
      },
      {
        organ: 'Heart',
        riskLevel: aqi > 150 ? 'High' : aqi > 100 ? 'Elevated' : 'Low',
        explanation:
          aqi <= 100
            ? 'Low acute cardiovascular stress for most people.'
            : 'Systemic inflammation from fine particulate exposure can increase cardiovascular strain.'
      },
      {
        organ: 'Brain',
        riskLevel: aqi > 200 ? 'Elevated' : 'Moderate',
        explanation:
          'Long-term exposure to elevated PM2.5 is associated in epidemiological studies with cognitive fatigue and vascular stress.'
      },
      {
        organ: 'Eyes',
        riskLevel: aqi > 150 ? 'Elevated' : 'Low',
        explanation:
          'Coarse dust (PM10), ozone, and smoke aerosols can cause dryness, redness, and irritation.'
      }
    ],
    disclaimer: HEALTH_DISCLAIMER
  };
}
