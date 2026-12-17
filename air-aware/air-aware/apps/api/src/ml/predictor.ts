import {
  classifyAqiCategory,
  type CityMetadata,
  type CityPredictionResponse,
  type FeatureContribution,
  type ModelEvaluationMetrics,
  type PollutionReading,
  type PredictionPoint
} from '@air-aware/shared';

interface TrainingSample {
  features: number[];
  targetNextAqi: number;
  currentAqi: number;
}

interface DecisionStump {
  featureIndex: number;
  threshold: number;
  leftValue: number;
  rightValue: number;
}

const FEATURE_NAMES = [
  { key: 'aqi_lag1', label: 'Current AQI Level' },
  { key: 'aqi_delta3', label: '3-Hour AQI Momentum' },
  { key: 'pm25', label: 'PM2.5 Concentration' },
  { key: 'pm10', label: 'PM10 Coarse Dust' },
  { key: 'wind_speed', label: 'Wind Dispersion Speed' },
  { key: 'humidity', label: 'Relative Humidity' },
  { key: 'temperature', label: 'Ambient Temperature' },
  { key: 'pressure', label: 'Surface Pressure' },
  { key: 'sin_hour', label: 'Diurnal Hour Cycle (sin)' },
  { key: 'cos_hour', label: 'Diurnal Hour Cycle (cos)' }
] as const;

function buildFeatureVector(history: PollutionReading[], index: number): number[] {
  const cur = history[index];
  const prev3 = history[Math.max(0, index - 3)];
  const date = new Date(cur.timestamp);
  const hourAngle = ((date.getUTCHours() + 5.5) % 24) * ((2 * Math.PI) / 24);

  return [
    cur.aqi,
    cur.aqi - prev3.aqi,
    cur.pollutants.pm25,
    cur.pollutants.pm10,
    cur.weather.windSpeedKmh,
    cur.weather.humidityPercent,
    cur.weather.temperatureC,
    cur.weather.surfacePressureHpa ?? 1012,
    Math.sin(hourAngle),
    Math.cos(hourAngle)
  ];
}

/**
 * Lightweight pure-TypeScript Gradient Boosted Decision Stump Regressor (GBDT).
 * Trains additive stumps via least-squares residual gradient descent.
 */
class GradientBoostedStumpRegressor {
  private basePrediction = 0;
  private learningRate = 0.14;
  private stumps: DecisionStump[] = [];

  fit(samples: TrainingSample[], nEstimators = 45): void {
    if (samples.length === 0) return;
    const n = samples.length;
    this.basePrediction = samples.reduce((acc, s) => acc + s.targetNextAqi, 0) / n;
    const preds = new Array<number>(n).fill(this.basePrediction);
    const numFeatures = samples[0].features.length;
    this.stumps = [];

    for (let iter = 0; iter < nEstimators; iter++) {
      const residuals = samples.map((s, idx) => s.targetNextAqi - preds[idx]);
      let bestStump: DecisionStump | null = null;
      let bestLoss = Infinity;

      for (let f = 0; f < numFeatures; f++) {
        // Candidate thresholds from quantiles
        const vals = samples.map((s) => s.features[f]).sort((a, b) => a - b);
        const step = Math.max(1, Math.floor(vals.length / 10));
        for (let q = step; q < vals.length - 1; q += step) {
          const threshold = vals[q];
          let leftSum = 0;
          let leftCount = 0;
          let rightSum = 0;
          let rightCount = 0;

          for (let i = 0; i < n; i++) {
            if (samples[i].features[f] <= threshold) {
              leftSum += residuals[i];
              leftCount++;
            } else {
              rightSum += residuals[i];
              rightCount++;
            }
          }
          if (leftCount === 0 || rightCount === 0) continue;

          const leftMean = leftSum / leftCount;
          const rightMean = rightSum / rightCount;

          let sse = 0;
          for (let i = 0; i < n; i++) {
            const pred = samples[i].features[f] <= threshold ? leftMean : rightMean;
            const err = residuals[i] - pred;
            sse += err * err;
          }

          if (sse < bestLoss) {
            bestLoss = sse;
            bestStump = {
              featureIndex: f,
              threshold,
              leftValue: leftMean,
              rightValue: rightMean
            };
          }
        }
      }

      if (!bestStump) break;
      this.stumps.push(bestStump);
      for (let i = 0; i < n; i++) {
        const contrib =
          samples[i].features[bestStump.featureIndex] <= bestStump.threshold
            ? bestStump.leftValue
            : bestStump.rightValue;
        preds[i] += this.learningRate * contrib;
      }
    }
  }

  predict(features: number[]): number {
    let val = this.basePrediction;
    for (const stump of this.stumps) {
      val +=
        this.learningRate *
        (features[stump.featureIndex] <= stump.threshold ? stump.leftValue : stump.rightValue);
    }
    return Math.max(5, Math.min(500, val));
  }
}

function computeMetrics(actual: number[], predicted: number[]): { mae: number; rmse: number; r2: number } {
  const n = actual.length;
  if (n === 0) return { mae: 0, rmse: 0, r2: 0 };
  let absErr = 0;
  let sqErr = 0;
  const meanActual = actual.reduce((a, b) => a + b, 0) / n;
  let ssTot = 0;

  for (let i = 0; i < n; i++) {
    const err = actual[i] - predicted[i];
    absErr += Math.abs(err);
    sqErr += err * err;
    const diff = actual[i] - meanActual;
    ssTot += diff * diff;
  }

  const mae = Math.round((absErr / n) * 100) / 100;
  const rmse = Math.round(Math.sqrt(sqErr / n) * 100) / 100;
  const r2 = ssTot > 0.001 ? Math.round((1 - sqErr / ssTot) * 1000) / 1000 : 0;
  return { mae, rmse, r2 };
}

export const PREDICTION_DISCLAIMER =
  'Predictions are estimates based on available environmental data and should not be treated as guaranteed forecasts.';

/**
 * Trains a time-aware GBDT predictor on historical city readings (no future leakage),
 * evaluates on a chronological hold-out window against a persistence baseline,
 * generates multi-horizon forecasts (next 1–72 hours), and computes data-driven feature attributions.
 */
export function generateCityPrediction(
  city: CityMetadata,
  history: PollutionReading[],
  horizonMode: '24h' | '72h' = '72h'
): CityPredictionResponse {
  if (history.length < 24) {
    throw new Error('Not enough historical data is available to generate a reliable prediction.');
  }

  // Chronological supervised samples predicting t+1 hour AQI
  const samples: TrainingSample[] = [];
  for (let i = 3; i < history.length - 1; i++) {
    samples.push({
      features: buildFeatureVector(history, i),
      targetNextAqi: history[i + 1].aqi,
      currentAqi: history[i].aqi
    });
  }

  // Strict chronological 75% / 25% split — zero data leakage
  const splitIdx = Math.max(12, Math.floor(samples.length * 0.75));
  const trainSamples = samples.slice(0, splitIdx);
  const valSamples = samples.slice(splitIdx);

  const model = new GradientBoostedStumpRegressor();
  model.fit(trainSamples, 45);

  const valActual = valSamples.map((s) => s.targetNextAqi);
  const valPred = valSamples.map((s) => model.predict(s.features));
  const valBaseline = valSamples.map((s) => s.currentAqi); // Persistence baseline

  const modelStats = computeMetrics(valActual, valPred);
  const baselineStats = computeMetrics(valActual, valBaseline);

  // Refit on full available history for live forward forecasting
  const fullModel = new GradientBoostedStumpRegressor();
  fullModel.fit(samples, 50);

  // Empirical residual standard error for prediction uncertainty bounds
  const residuals = valActual.map((y, i) => Math.abs(y - valPred[i]));
  const meanResidual = residuals.length > 0 ? residuals.reduce((a, b) => a + b, 0) / residuals.length : 8;
  const sigma = Math.max(4.5, meanResidual * 1.25);

  // Iterative multi-step horizon forecasting (1h..24h or 72h)
  const latest = history[history.length - 1];
  const horizonHoursTotal = horizonMode === '24h' ? 24 : 72;
  const stepHours = horizonMode === '24h' ? [1, 2, 3, 4, 6, 9, 12, 18, 24] : [1, 3, 6, 12, 18, 24, 36, 48, 60, 72];

  const rollingHistory = [...history];
  const hourlyForecastMap = new Map<number, number>();
  const latestMs = Date.parse(latest.timestamp);

  for (let h = 1; h <= horizonHoursTotal; h++) {
    const idx = rollingHistory.length - 1;
    const vec = buildFeatureVector(rollingHistory, idx);
    const nextAqi = Math.round(fullModel.predict(vec));
    hourlyForecastMap.set(h, nextAqi);

    const nextTs = new Date(latestMs + h * 60 * 60 * 1000).toISOString();
    const scaleRatio = nextAqi / Math.max(10, rollingHistory[idx].aqi);

    rollingHistory.push({
      ...latest,
      timestamp: nextTs,
      aqi: nextAqi,
      category: classifyAqiCategory(nextAqi),
      pollutants: {
        ...latest.pollutants,
        pm25: Math.round(latest.pollutants.pm25 * (0.7 + 0.3 * scaleRatio) * 10) / 10,
        pm10: Math.round(latest.pollutants.pm10 * (0.75 + 0.25 * scaleRatio) * 10) / 10
      }
    });
  }

  const predictions: PredictionPoint[] = stepHours.map((h) => {
    const predictedAqi = hourlyForecastMap.get(h) ?? latest.aqi;
    const horizonSpread = Math.round(sigma * Math.sqrt(h) * 0.72);
    const lowerBoundAqi = Math.max(5, predictedAqi - horizonSpread);
    const upperBoundAqi = Math.min(500, predictedAqi + horizonSpread);
    const confidencePercent = Math.max(52, Math.min(92, Math.round(92 - Math.sqrt(h) * 4.1)));

    return {
      timestamp: new Date(latestMs + h * 60 * 60 * 1000).toISOString(),
      horizonHours: h,
      predictedAqi,
      lowerBoundAqi,
      upperBoundAqi,
      confidencePercent,
      category: classifyAqiCategory(predictedAqi)
    };
  });

  // Compute real counterfactual feature attributions ("Why is AQI predicted to change?")
  const recentWindow = history.slice(-24);
  const currentVec = buildFeatureVector(history, history.length - 1);
  const baselineVec = currentVec.map((_, fIdx) => {
    const sum = recentWindow.reduce((acc, _r, idx) => {
      const globalIdx = history.length - recentWindow.length + idx;
      return acc + buildFeatureVector(history, globalIdx)[fIdx];
    }, 0);
    return sum / recentWindow.length;
  });

  const predCurrent = fullModel.predict(currentVec);
  const drivers: FeatureContribution[] = [];

  for (let f = 0; f < FEATURE_NAMES.length - 2; f++) {
    const perturbed = [...baselineVec];
    perturbed[f] = currentVec[f];
    const impact = Math.round((fullModel.predict(perturbed) - fullModel.predict(baselineVec)) * 10) / 10;
    const meta = FEATURE_NAMES[f];
    const direction = impact > 0.5 ? 'up' : impact < -0.5 ? 'down' : 'neutral';

    let explanation = `${meta.label} is aligned with the recent 24-hour baseline.`;
    if (meta.key === 'pm25') {
      explanation = `Current PM2.5 is ${latest.pollutants.pm25} µg/m³ (${direction === 'up' ? 'above' : 'near/below'} 24h mean).`;
    } else if (meta.key === 'wind_speed') {
      explanation =
        latest.weather.windSpeedKmh < 10
          ? `Low wind speed (${latest.weather.windSpeedKmh} km/h) reduces horizontal dispersion and favors accumulation.`
          : `Moderate/strong wind (${latest.weather.windSpeedKmh} km/h) assists pollutant dispersion.`;
    } else if (meta.key === 'humidity') {
      explanation = `Relative humidity at ${latest.weather.humidityPercent}% affects hygroscopic particle growth and haze formation.`;
    } else if (meta.key === 'aqi_delta3') {
      const delta3 = currentVec[1];
      explanation =
        delta3 >= 0
          ? `AQI has climbed by +${Math.round(delta3)} points over the past 3 hours.`
          : `AQI has eased by ${Math.round(delta3)} points over the past 3 hours.`;
    }

    drivers.push({
      feature: meta.key,
      label: meta.label,
      impactAqi: impact,
      direction,
      explanation
    });
  }

  drivers.sort((a, b) => Math.abs(b.impactAqi) - Math.abs(a.impactAqi));
  const topDrivers = drivers.slice(0, 5);

  const next6h = predictions.find((p) => p.horizonHours === 6)?.predictedAqi ?? Math.round(predCurrent);
  const delta = next6h - latest.aqi;
  const trendWord = delta > 4 ? 'increase' : delta < -4 ? 'improve (decrease)' : 'remain relatively steady';
  const topDriverNote = topDrivers[0] ? topDrivers[0].explanation : '';
  const explanationSummary = `AQI in ${city.name} is projected to ${trendWord} toward ~${next6h} over the next 6 hours (currently ${latest.aqi}). Primary model signal: ${topDriverNote}`;

  const improvementOverBaselinePercent =
    baselineStats.mae > 0
      ? Math.round(((baselineStats.mae - modelStats.mae) / baselineStats.mae) * 1000) / 10
      : 0;

  return {
    cityId: city.id,
    cityName: city.name,
    generatedAt: new Date().toISOString(),
    dataMode: latest.dataMode,
    isSimulated: latest.isSimulated,
    currentAqi: latest.aqi,
    predictions,
    evaluation: {
      modelName: 'Gradient Boosted Decision Tree Ensemble (GBDT-45)',
      baselineModelName: 'Persistence Baseline (AQI[t+1] = AQI[t])',
      validationStrategy: 'Chronological walk-forward split (earliest 75% train / latest 25% test, zero leakage)',
      trainingWindowHours: history.length,
      sampleCount: samples.length,
      mae: modelStats.mae,
      rmse: modelStats.rmse,
      r2: modelStats.r2,
      baselineMae: baselineStats.mae,
      baselineRmse: baselineStats.rmse,
      improvementOverBaselinePercent,
      trainedAt: new Date().toISOString()
    },
    drivers: topDrivers,
    explanationSummary,
    disclaimer: PREDICTION_DISCLAIMER
  };
}
