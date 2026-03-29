import { Platform, NativeModules } from 'react-native';

let AppleHealthKit = null;
if (Platform.OS === 'ios') {
  try {
    const mod = require('react-native-health');
    AppleHealthKit = mod.HealthKit || mod.default || NativeModules.AppleHealthKit;
    console.log('[HealthKit] Module loaded:', !!AppleHealthKit, 'Methods:', AppleHealthKit ? Object.keys(AppleHealthKit).slice(0, 5) : 'none');
  } catch (e) {
    console.log('[HealthKit] Module failed to load:', e.message);
  }
}

const PERMISSIONS = {
  permissions: {
    read: [
      'HeartRate',
      'BloodPressureSystolic',
      'BloodPressureDiastolic',
      'OxygenSaturation',
      'BodyTemperature',
      'RespiratoryRate',
      'HeartRateVariabilitySDNN',
    ],
  },
};

let initialized = false;

export async function initHealthKit() {
  if (!AppleHealthKit || initialized) return false;

  console.log('[HealthKit] Attempting init...', 'initHealthKit method:', typeof AppleHealthKit.initHealthKit);

  if (typeof AppleHealthKit.initHealthKit !== 'function') {
    console.log('[HealthKit] initHealthKit is not a function. Available methods:', Object.keys(AppleHealthKit));
    return false;
  }

  return new Promise((resolve) => {
    AppleHealthKit.initHealthKit(PERMISSIONS, (err) => {
      if (err) {
        console.log('[HealthKit] Init failed:', err);
        resolve(false);
      } else {
        initialized = true;
        console.log('[HealthKit] Connected successfully!');
        resolve(true);
      }
    });
  });
}

export function isAvailable() {
  const avail = Platform.OS === 'ios' && !!AppleHealthKit;
  console.log('[HealthKit] isAvailable:', avail, 'Platform:', Platform.OS, 'Module:', !!AppleHealthKit);
  return avail;
}

export async function getLatestVitals() {
  if (!AppleHealthKit || !initialized) return null;

  const now = new Date();
  const tenMinAgo = new Date(now - 10 * 60 * 1000);
  const opts = { startDate: tenMinAgo.toISOString(), endDate: now.toISOString(), limit: 1 };

  const getSamples = (methodName) => new Promise((resolve) => {
    const method = AppleHealthKit[methodName];
    if (!method) { resolve(null); return; }
    try {
      method.call(AppleHealthKit, opts, (err, results) => {
        if (err) { console.log(`[HealthKit] ${methodName} error:`, err); resolve(null); return; }
        if (!results?.length) { resolve(null); return; }
        const last = results[results.length - 1];
        console.log(`[HealthKit] ${methodName}:`, last?.value);
        resolve(last);
      });
    } catch (e) { resolve(null); }
  });

  try {
    const [hrData, bpData, spo2Data, tempData, rrData, hrvData] = await Promise.all([
      getSamples('getHeartRateSamples'),
      getSamples('getBloodPressureSamples'),
      getSamples('getOxygenSaturationSamples'),
      getSamples('getBodyTemperatureSamples'),
      getSamples('getRespiratoryRateSamples'),
      getSamples('getHeartRateVariabilitySamples'),
    ]);

    const hr = hrData?.value;
    // Blood pressure returns { bloodPressureSystolicValue, bloodPressureDiastolicValue }
    const bpSys = bpData?.bloodPressureSystolicValue || bpData?.value;
    const bpDia = bpData?.bloodPressureDiastolicValue;
    const spo2 = spo2Data?.value;
    const temp = tempData?.value;
    const rr = rrData?.value;
    const hrv = hrvData?.value;

    const result = {
      hr: hr ? Math.round(hr) : 72,
      bpSys: bpSys ? Math.round(bpSys) : 120,
      bpDia: bpDia ? Math.round(bpDia) : 80,
      spo2: spo2 ? Math.round(spo2 * 100) : 98,
      temp: temp ? Math.round(temp * 10) / 10 : 36.6,
      rr: rr ? Math.round(rr) : 14,
      hrv: hrv ? Math.round(hrv) : 55,
      eda: 2.0,
    };

    console.log('[HealthKit] Vitals:', JSON.stringify(result));
    return result;
  } catch (e) {
    console.log('[HealthKit] Read error:', e);
    return null;
  }
}

// ─── SIMULATION SCENARIOS ───
export const SCENARIOS = {
  calm: {
    name: 'Calm',
    desc: 'Normal resting state',
    steps: [
      { hr: 68, hrv: 65, bpSys: 118, bpDia: 76, spo2: 99, eda: 1.5, temp: 36.7, rr: 13 },
      { hr: 70, hrv: 62, bpSys: 119, bpDia: 77, spo2: 98, eda: 1.8, temp: 36.6, rr: 14 },
      { hr: 67, hrv: 68, bpSys: 117, bpDia: 75, spo2: 99, eda: 1.4, temp: 36.7, rr: 13 },
    ],
  },
  mildAnxiety: {
    name: 'Mild Anxiety',
    desc: 'Stress building up slowly',
    steps: [
      { hr: 78, hrv: 50, bpSys: 125, bpDia: 82, spo2: 98, eda: 3.5, temp: 36.4, rr: 17 },
      { hr: 88, hrv: 40, bpSys: 130, bpDia: 85, spo2: 97, eda: 5.2, temp: 36.2, rr: 19 },
      { hr: 95, hrv: 35, bpSys: 135, bpDia: 88, spo2: 96, eda: 6.8, temp: 36.0, rr: 21 },
      { hr: 102, hrv: 28, bpSys: 138, bpDia: 90, spo2: 96, eda: 8.0, temp: 35.8, rr: 23 },
      { hr: 95, hrv: 32, bpSys: 132, bpDia: 86, spo2: 97, eda: 6.0, temp: 36.1, rr: 20 },
      { hr: 85, hrv: 42, bpSys: 126, bpDia: 82, spo2: 98, eda: 4.0, temp: 36.3, rr: 17 },
      { hr: 76, hrv: 55, bpSys: 120, bpDia: 78, spo2: 98, eda: 2.5, temp: 36.5, rr: 15 },
    ],
  },
  panicAttack: {
    name: 'Panic Attack',
    desc: 'Full panic episode',
    steps: [
      { hr: 85, hrv: 45, bpSys: 128, bpDia: 84, spo2: 97, eda: 4.0, temp: 36.3, rr: 18 },
      { hr: 105, hrv: 25, bpSys: 142, bpDia: 92, spo2: 95, eda: 9.5, temp: 35.6, rr: 26 },
      { hr: 125, hrv: 12, bpSys: 158, bpDia: 100, spo2: 93, eda: 15.0, temp: 35.0, rr: 32 },
      { hr: 138, hrv: 8, bpSys: 165, bpDia: 105, spo2: 92, eda: 18.0, temp: 34.8, rr: 36 },
      { hr: 130, hrv: 14, bpSys: 155, bpDia: 98, spo2: 93, eda: 14.0, temp: 35.2, rr: 30 },
      { hr: 115, hrv: 22, bpSys: 145, bpDia: 92, spo2: 95, eda: 10.0, temp: 35.6, rr: 25 },
      { hr: 100, hrv: 32, bpSys: 135, bpDia: 87, spo2: 96, eda: 7.0, temp: 35.9, rr: 21 },
      { hr: 88, hrv: 42, bpSys: 128, bpDia: 83, spo2: 97, eda: 4.5, temp: 36.2, rr: 18 },
      { hr: 78, hrv: 52, bpSys: 122, bpDia: 79, spo2: 98, eda: 3.0, temp: 36.5, rr: 15 },
      { hr: 72, hrv: 60, bpSys: 118, bpDia: 76, spo2: 98, eda: 2.0, temp: 36.6, rr: 14 },
    ],
  },
  exerciseSpike: {
    name: 'Exercise Spike',
    desc: 'Post-workout elevated HR (no panic)',
    steps: [
      { hr: 145, hrv: 20, bpSys: 150, bpDia: 85, spo2: 96, eda: 6.0, temp: 37.2, rr: 28 },
      { hr: 130, hrv: 28, bpSys: 140, bpDia: 82, spo2: 97, eda: 4.5, temp: 37.0, rr: 24 },
      { hr: 110, hrv: 38, bpSys: 130, bpDia: 80, spo2: 98, eda: 3.0, temp: 36.8, rr: 20 },
      { hr: 95, hrv: 48, bpSys: 124, bpDia: 78, spo2: 98, eda: 2.5, temp: 36.6, rr: 17 },
      { hr: 80, hrv: 58, bpSys: 120, bpDia: 76, spo2: 99, eda: 2.0, temp: 36.5, rr: 14 },
    ],
  },
  nightTerror: {
    name: 'Night Terror',
    desc: 'Sudden spike during sleep',
    steps: [
      { hr: 58, hrv: 75, bpSys: 110, bpDia: 70, spo2: 98, eda: 1.0, temp: 36.2, rr: 11 },
      { hr: 62, hrv: 70, bpSys: 112, bpDia: 72, spo2: 98, eda: 1.2, temp: 36.2, rr: 12 },
      { hr: 120, hrv: 15, bpSys: 155, bpDia: 95, spo2: 94, eda: 12.0, temp: 35.4, rr: 30 },
      { hr: 135, hrv: 10, bpSys: 162, bpDia: 102, spo2: 93, eda: 16.0, temp: 35.0, rr: 34 },
      { hr: 118, hrv: 20, bpSys: 148, bpDia: 92, spo2: 95, eda: 10.0, temp: 35.5, rr: 26 },
      { hr: 98, hrv: 35, bpSys: 132, bpDia: 84, spo2: 97, eda: 6.0, temp: 35.9, rr: 20 },
      { hr: 80, hrv: 50, bpSys: 120, bpDia: 78, spo2: 98, eda: 3.0, temp: 36.3, rr: 15 },
      { hr: 68, hrv: 65, bpSys: 115, bpDia: 74, spo2: 98, eda: 1.5, temp: 36.5, rr: 12 },
    ],
  },
};
