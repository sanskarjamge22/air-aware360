import type { CityMetadata } from './types.js';

export const SUPPORTED_CITIES: CityMetadata[] = [
  {
    id: 'mumbai',
    name: 'Mumbai',
    state: 'Maharashtra',
    country: 'India',
    role: 'maharashtra',
    latitude: 19.076,
    longitude: 72.8777,
    elevationMeters: 14,
    areaSqKm: 603.4,
    census2011Population: 12442373,
    censusSource: 'Census of India 2011 (Office of the Registrar General & Census Commissioner)',
    estimated2025Population: 21673000,
    estimateSource: 'UN World Urbanization Prospects (Mumbai Urban Agglomeration estimate)',
    estimateMethodology: 'Urban agglomeration projection based on historical decadal growth curves (distinct from 2011 municipal census)',
    populationDensityPerSqKm: 20620,
    regionDescription: 'Coastal financial metropolis on the Konkan coast bounded by the Arabian Sea and Sanjay Gandhi National Park.',
    pollutionFactors: [
      { category: 'Traffic', summary: 'Dense arterial vehicular corridors (Western & Eastern Express Highways) contribute NO₂ and tailpipe PM2.5.', evidenceSource: 'CPCB & IIT Bombay emission inventory studies' },
      { category: 'Construction', summary: 'Large-scale metro, coastal road, and redevelopment work elevates coarse PM10 dust.', evidenceSource: 'BMC / MPCB air quality action plans' },
      { category: 'Weather', summary: 'Sea-breeze circulation disperses pollutants in summer, whereas winter land-sea breeze reversals trap coastal haze.', evidenceSource: 'IMD / SAFAR Mumbai observations' }
    ]
  },
  {
    id: 'pune',
    name: 'Pune',
    state: 'Maharashtra',
    country: 'India',
    role: 'maharashtra',
    latitude: 18.5204,
    longitude: 73.8567,
    elevationMeters: 560,
    areaSqKm: 516.18,
    census2011Population: 3124458,
    censusSource: 'Census of India 2011 (Pune Municipal Corporation)',
    estimated2025Population: 7345000,
    estimateSource: 'UN World Urbanization Prospects (Pune Urban Agglomeration estimate)',
    estimateMethodology: 'Metropolitan agglomeration projection including Pimpri-Chinchwad and peri-urban growth',
    populationDensityPerSqKm: 6053,
    regionDescription: 'Deccan Plateau basin city at the confluence of the Mula and Mutha rivers, surrounded by Sahyadri hills.',
    pollutionFactors: [
      { category: 'Traffic', summary: 'High two-wheeler and commuter vehicle share generates rush-hour NO₂ and PM2.5 spikes.', evidenceSource: 'SAFAR-Pune & MPCB monitoring reports' },
      { category: 'Dust', summary: 'Road dust resuspension and peri-urban construction raise PM10 levels during dry winter and pre-monsoon months.', evidenceSource: 'MPCB Pune action plan' },
      { category: 'Weather', summary: 'Valley topography promotes nocturnal temperature inversions that trap pollutants during calm winter mornings.', evidenceSource: 'IITM SAFAR meteorological analysis' }
    ]
  },
  {
    id: 'nashik',
    name: 'Nashik',
    state: 'Maharashtra',
    country: 'India',
    role: 'maharashtra',
    latitude: 19.9975,
    longitude: 73.7898,
    elevationMeters: 584,
    areaSqKm: 264.23,
    census2011Population: 1486053,
    censusSource: 'Census of India 2011 (Nashik Municipal Corporation)',
    estimated2025Population: 2295000,
    estimateSource: 'UN World Urbanization Prospects (Nashik UA estimate)',
    estimateMethodology: 'Trend extrapolation from 2001–2011 census growth rates',
    populationDensityPerSqKm: 5624,
    regionDescription: 'North Maharashtra plateau city along the upper Godavari basin with industrial estates and agricultural surroundings.',
    pollutionFactors: [
      { category: 'Industrial', summary: 'MIDC industrial belts (Satpur, Ambad) and thermal/manufacturing operations influence local SO₂ and particulate loads.', evidenceSource: 'MPCB Nashik regional monitoring' },
      { category: 'Traffic', summary: 'NH-3 / NH-60 freight and urban transit add vehicular emissions along arterial junctions.', evidenceSource: 'CPCB NCAP Nashik city plan' },
      { category: 'Seasonal', summary: 'Post-monsoon cooling and lower wind speeds raise morning particulate concentrations.', evidenceSource: 'IMD regional climatology' }
    ]
  },
  {
    id: 'nagpur',
    name: 'Nagpur',
    state: 'Maharashtra',
    country: 'India',
    role: 'maharashtra',
    latitude: 21.1458,
    longitude: 79.0882,
    elevationMeters: 310,
    areaSqKm: 227.36,
    census2011Population: 2405665,
    censusSource: 'Census of India 2011 (Nagpur Municipal Corporation)',
    estimated2025Population: 3120000,
    estimateSource: 'UN World Urbanization Prospects (Nagpur UA estimate)',
    estimateMethodology: 'Urban agglomeration demographic projection',
    populationDensityPerSqKm: 10581,
    regionDescription: 'Central Indian urban hub in Vidarbha with continental hot summers and dry winter seasons.',
    pollutionFactors: [
      { category: 'Industrial', summary: 'Regional power generation and industrial corridors in Hingna/Butibori contribute SO₂ and fly-ash particulates.', evidenceSource: 'MPCB Vidarbha & CPCB NCAP dossier' },
      { category: 'Dust', summary: 'Dry summer winds and construction corridors elevate coarse PM10 dust.', evidenceSource: 'CPCB station records' },
      { category: 'Traffic', summary: 'Central logistics hub freight and urban traffic elevate urban NO₂ and CO.', evidenceSource: 'Nagpur NCAP Clean Air Action Plan' }
    ]
  },
  {
    id: 'thane',
    name: 'Thane',
    state: 'Maharashtra',
    country: 'India',
    role: 'maharashtra',
    latitude: 19.2183,
    longitude: 72.9781,
    elevationMeters: 7,
    areaSqKm: 147.0,
    census2011Population: 1841488,
    censusSource: 'Census of India 2011 (Thane Municipal Corporation)',
    estimated2025Population: 2680000,
    estimateSource: 'UN / MMRDA demographic projection estimate',
    estimateMethodology: 'Mumbai Metropolitan Region sub-regional projection (not an official census count)',
    populationDensityPerSqKm: 12527,
    regionDescription: 'Dense Mumbai Metropolitan Region city flanked by Thane Creek and Yeoor Hills.',
    pollutionFactors: [
      { category: 'Traffic', summary: 'Ghodbunder Road and Eastern Express Highway carry heavy inter-city freight and commuter traffic.', evidenceSource: 'MPCB Thane monitoring data' },
      { category: 'Construction', summary: 'Rapid high-rise and metro corridor development contributes localized PM10.', evidenceSource: 'TMC Environment Status Report' },
      { category: 'Weather', summary: 'Hills on the west can channel and slow air dispersion along the creek corridor.', evidenceSource: 'MMRDA environmental assessments' }
    ]
  },
  {
    id: 'chhatrapati-sambhajinagar',
    name: 'Chhatrapati Sambhajinagar',
    alternateName: 'Aurangabad',
    state: 'Maharashtra',
    country: 'India',
    role: 'maharashtra',
    latitude: 19.8762,
    longitude: 75.3433,
    elevationMeters: 568,
    areaSqKm: 138.5,
    census2011Population: 1175116,
    censusSource: 'Census of India 2011 (Aurangabad Municipal Corporation)',
    estimated2025Population: 1690000,
    estimateSource: 'UN Urbanization projection estimate',
    estimateMethodology: 'Historical decadal municipal growth extrapolation',
    populationDensityPerSqKm: 8485,
    regionDescription: 'Marathwada industrial and heritage city located on a semi-arid Deccan plateau.',
    pollutionFactors: [
      { category: 'Industrial', summary: 'Waluj and Chikalthana MIDC manufacturing clusters contribute localized particulate and gas emissions.', evidenceSource: 'MPCB Marathwada reports' },
      { category: 'Dust', summary: 'Semi-arid dry-season soil dust and unpaved shoulders drive elevated PM10.', evidenceSource: 'CPCB NCAP city profile' },
      { category: 'Traffic', summary: 'Regional highway intersections and urban transit elevate roadside NO₂.', evidenceSource: 'MPCB continuous ambient station data' }
    ]
  },
  {
    id: 'kolhapur',
    name: 'Kolhapur',
    state: 'Maharashtra',
    country: 'India',
    role: 'maharashtra',
    latitude: 16.705,
    longitude: 74.2433,
    elevationMeters: 546,
    areaSqKm: 66.82,
    census2011Population: 549236,
    censusSource: 'Census of India 2011 (Kolhapur Municipal Corporation)',
    estimated2025Population: 695000,
    estimateSource: 'State urban projection estimate',
    estimateMethodology: 'Census 2011 baseline extrapolated using municipal growth factor',
    populationDensityPerSqKm: 8220,
    regionDescription: 'Southern Maharashtra city along the Panchganga river near the Western Ghats.',
    pollutionFactors: [
      { category: 'Industrial', summary: 'Foundry clusters (Shiroli/Gokul Shirgaon) and sugar/agro-processing units affect seasonal particulate loads.', evidenceSource: 'MPCB Kolhapur NCAP report' },
      { category: 'Traffic', summary: 'Dense inner-city road network concentrates morning and evening vehicular emissions.', evidenceSource: 'Kolhapur Clean Air Action Plan' },
      { category: 'Seasonal', summary: 'Post-harvest agricultural activity and winter calm winds increase fine particulates.', evidenceSource: 'MPCB regional observations' }
    ]
  },
  {
    id: 'solapur',
    name: 'Solapur',
    state: 'Maharashtra',
    country: 'India',
    role: 'maharashtra',
    latitude: 17.6599,
    longitude: 75.9064,
    elevationMeters: 458,
    areaSqKm: 178.57,
    census2011Population: 951558,
    censusSource: 'Census of India 2011 (Solapur Municipal Corporation)',
    estimated2025Population: 1185000,
    estimateSource: 'State urban projection estimate',
    estimateMethodology: 'Census 2011 municipal baseline extrapolation',
    populationDensityPerSqKm: 5329,
    regionDescription: 'Semi-arid southern Maharashtra textile and industrial hub on the Deccan plateau.',
    pollutionFactors: [
      { category: 'Dust', summary: 'Low annual rainfall and dry soil conditions contribute significantly to airborne PM10.', evidenceSource: 'MPCB Solapur CAAQMS observations' },
      { category: 'Industrial', summary: 'Power generation and textile/industrial boilers contribute SO₂ and particulates.', evidenceSource: 'CPCB NCAP Solapur dossier' },
      { category: 'Traffic', summary: 'National highway freight corridors passing through urban fringes add diesel particulate matter.', evidenceSource: 'MPCB regional audit' }
    ]
  },
  {
    id: 'navi-mumbai',
    name: 'Navi Mumbai',
    state: 'Maharashtra',
    country: 'India',
    role: 'maharashtra',
    latitude: 19.033,
    longitude: 73.0297,
    elevationMeters: 14,
    areaSqKm: 108.63,
    census2011Population: 1120547,
    censusSource: 'Census of India 2011 (Navi Mumbai Municipal Corporation)',
    estimated2025Population: 1620000,
    estimateSource: 'MMRDA urban growth projection estimate',
    estimateMethodology: 'Planned node expansion estimate (distinct from 2011 census)',
    populationDensityPerSqKm: 10315,
    regionDescription: 'Planned coastal city across Thane Creek featuring port logistics, IT nodes, and TTC industrial belt.',
    pollutionFactors: [
      { category: 'Industrial', summary: 'Trans-Thane Creek (TTC) and Taloja chemical/manufacturing zones influence local VOCs, SO₂, and PM2.5.', evidenceSource: 'MPCB Navi Mumbai CAAQMS network' },
      { category: 'Traffic', summary: 'JNPT port container freight along Sion-Panvel Expressway drives diesel NO₂ and PM.', evidenceSource: 'NMMC Environment Status Report' },
      { category: 'Construction', summary: 'Airport and coastal infrastructure projects elevate localized coarse dust.', evidenceSource: 'MPCB monitoring bulletins' }
    ]
  },
  // --- Comparison / Reference Cities outside Maharashtra ---
  {
    id: 'bengaluru',
    name: 'Bengaluru',
    state: 'Karnataka',
    country: 'India',
    role: 'comparison',
    latitude: 12.9716,
    longitude: 77.5946,
    elevationMeters: 920,
    areaSqKm: 741.0,
    census2011Population: 8443675,
    censusSource: 'Census of India 2011 (BBMP Urban Area)',
    estimated2025Population: 14395000,
    estimateSource: 'UN World Urbanization Prospects (Bengaluru UA estimate)',
    estimateMethodology: 'Metropolitan urban agglomeration projection',
    populationDensityPerSqKm: 11395,
    regionDescription: 'Comparison City — High-altitude southern plateau tech metropolis with relatively stronger plateau wind ventilation.',
    pollutionFactors: [
      { category: 'Traffic', summary: 'High vehicle density along Ring Roads contributes NO₂ and urban PM2.5.', evidenceSource: 'KSPCB & CSTEP emission inventory' },
      { category: 'Construction', summary: 'Ongoing metro and real-estate expansion adds resuspended road dust.', evidenceSource: 'KSPCB Bengaluru bulletins' }
    ]
  },
  {
    id: 'delhi',
    name: 'Delhi',
    state: 'Delhi (NCT)',
    country: 'India',
    role: 'comparison',
    latitude: 28.6139,
    longitude: 77.209,
    elevationMeters: 216,
    areaSqKm: 1484.0,
    census2011Population: 16787941,
    censusSource: 'Census of India 2011 (NCT of Delhi)',
    estimated2025Population: 34665000,
    estimateSource: 'UN World Urbanization Prospects (Delhi UA estimate)',
    estimateMethodology: 'National Capital Region agglomeration projection',
    populationDensityPerSqKm: 11313,
    regionDescription: 'Comparison City — Indo-Gangetic Plain megacity serving as a high-pollution seasonal benchmark.',
    pollutionFactors: [
      { category: 'Weather', summary: 'Indo-Gangetic winter boundary-layer inversions strongly trap surface emissions.', evidenceSource: 'IMD / IITM SAFAR research' },
      { category: 'Biomass / Crop Burning', summary: 'Regional post-harvest residue burning episodes combine with local urban emissions during Oct–Nov.', evidenceSource: 'CPCB & SAFAR satellite/ground studies' },
      { category: 'Traffic', summary: 'Millions of daily motorized trips across NCR drive sustained NO₂ and PM2.5.', evidenceSource: 'DPCC & CPCB source apportionment' }
    ]
  },
  {
    id: 'hyderabad',
    name: 'Hyderabad',
    state: 'Telangana',
    country: 'India',
    role: 'comparison',
    latitude: 17.385,
    longitude: 78.4867,
    elevationMeters: 542,
    areaSqKm: 650.0,
    census2011Population: 6993262,
    censusSource: 'Census of India 2011 (GHMC)',
    estimated2025Population: 11338000,
    estimateSource: 'UN World Urbanization Prospects (Hyderabad UA estimate)',
    estimateMethodology: 'Metropolitan growth projection',
    populationDensityPerSqKm: 10759,
    regionDescription: 'Comparison City — Deccan plateau metropolis sharing semi-arid seasonal dynamics with Maharashtra cities.',
    pollutionFactors: [
      { category: 'Traffic', summary: 'Outer Ring Road and IT corridor commuter traffic drive daytime NO₂.', evidenceSource: 'TSPCB continuous monitoring' },
      { category: 'Construction', summary: 'Rapid western corridor infrastructure expansion elevates PM10.', evidenceSource: 'TSPCB NCAP reports' }
    ]
  },
  {
    id: 'chennai',
    name: 'Chennai',
    state: 'Tamil Nadu',
    country: 'India',
    role: 'comparison',
    latitude: 13.0827,
    longitude: 80.2707,
    elevationMeters: 6,
    areaSqKm: 426.0,
    census2011Population: 4646732,
    censusSource: 'Census of India 2011 (Greater Chennai Corporation)',
    estimated2025Population: 12336000,
    estimateSource: 'UN World Urbanization Prospects (Chennai UA estimate)',
    estimateMethodology: 'Metropolitan agglomeration projection',
    populationDensityPerSqKm: 10908,
    regionDescription: 'Comparison City — Bay of Bengal coastal metropolis with strong maritime breeze dispersion.',
    pollutionFactors: [
      { category: 'Industrial', summary: 'Northern industrial/port belt (Manali/Ennore) influences localized SO₂ and particulates.', evidenceSource: 'TNPCB monitoring bulletins' },
      { category: 'Weather', summary: 'Consistent coastal sea breezes typically moderate peak particulate buildup compared to inland basins.', evidenceSource: 'IMD coastal dispersion studies' }
    ]
  },
  {
    id: 'ahmedabad',
    name: 'Ahmedabad',
    state: 'Gujarat',
    country: 'India',
    role: 'comparison',
    latitude: 23.0225,
    longitude: 72.5714,
    elevationMeters: 53,
    areaSqKm: 464.16,
    census2011Population: 5577940,
    censusSource: 'Census of India 2011 (Ahmedabad Municipal Corporation)',
    estimated2025Population: 9062000,
    estimateSource: 'UN World Urbanization Prospects (Ahmedabad UA estimate)',
    estimateMethodology: 'Urban agglomeration projection',
    populationDensityPerSqKm: 12017,
    regionDescription: 'Comparison City — Semi-arid western industrial metropolis along the Sabarmati river.',
    pollutionFactors: [
      { category: 'Dust', summary: 'Arid western windblown dust contributes significantly to PM10 concentrations.', evidenceSource: 'SAFAR-Ahmedabad & GPCB studies' },
      { category: 'Industrial', summary: 'Textile and chemical industrial estates around Vatva and Naroda add particulate/gas emissions.', evidenceSource: 'GPCB monitoring network' }
    ]
  },
  {
    id: 'kolkata',
    name: 'Kolkata',
    state: 'West Bengal',
    country: 'India',
    role: 'comparison',
    latitude: 22.5726,
    longitude: 88.3639,
    elevationMeters: 9,
    areaSqKm: 206.08,
    census2011Population: 4496694,
    censusSource: 'Census of India 2011 (Kolkata Municipal Corporation)',
    estimated2025Population: 15845000,
    estimateSource: 'UN World Urbanization Prospects (Kolkata UA estimate)',
    estimateMethodology: 'Metropolitan agglomeration projection',
    populationDensityPerSqKm: 21820,
    regionDescription: 'Comparison City — Lower Gangetic delta metropolis with very high urban density and winter inversion trapping.',
    pollutionFactors: [
      { category: 'Urban Density', summary: 'Extreme core density concentrates road, diesel, and commercial emissions.', evidenceSource: 'WBPCB & CPCB source studies' },
      { category: 'Weather', summary: 'High winter humidity and Gangetic plain inversions amplify morning haze and PM2.5.', evidenceSource: 'IMD / WBPCB seasonal reports' }
    ]
  }
];

export function getCityById(id: string): CityMetadata | undefined {
  return SUPPORTED_CITIES.find((c) => c.id === id.toLowerCase());
}
