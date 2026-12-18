import { Metric, MetricStatus, RawSensorPayload, Thresholds } from "@/types/sensor";

// Validates a raw numeric field from the MQTT payload.
// Distinguishes "missing/invalid" (-> null, "No data") from a real 0 reading,
// per the "do not fabricate / do not show 0 for a failed sensor" requirement.
function readField(
  payload: RawSensorPayload,
  key: keyof RawSensorPayload,
  opts: { treatZeroAsMissing?: boolean } = {}
): number | null {
  const v = payload[key];
  if (v === undefined || v === null) return null;
  if (typeof v !== "number" || Number.isNaN(v)) return null;
  if (opts.treatZeroAsMissing && v === 0) return null; // sensor not yet warmed up / disconnected
  return v;
}

export function parsePayload(raw: RawSensorPayload, thresholds: Thresholds) {
  // MAX30100 reports 0 when no finger/contact is detected - a real 0 BPM or
  // 0% SpO2 is not physiologically meaningful, so treat 0 as "no data".
  const hr = readField(raw, "hr", { treatZeroAsMissing: true });
  const spo2 = readField(raw, "spo2", { treatZeroAsMissing: true });
  const roomTemp = readField(raw, "roomTemp");
  const hum = readField(raw, "hum");
  const engineTemp = readField(raw, "engineTemp");
  const lat = readField(raw, "lat");
  const lng = readField(raw, "lng");

  const heartRate: Metric = {
    value: hr,
    status: statusFor(hr, thresholds.hrLow, thresholds.hrHigh),
  };
  const spo2Metric: Metric = {
    value: spo2,
    status: spo2 === null ? "unavailable" : spo2 < thresholds.spo2Low ? "warning" : "normal",
  };
  const roomTempMetric: Metric = {
    value: roomTemp,
    status:
      roomTemp === null ? "unavailable" : roomTemp > thresholds.roomTempHigh ? "warning" : "normal",
  };
  const humidityMetric: Metric = {
    value: hum,
    status: hum === null ? "unavailable" : hum > thresholds.humidityHigh ? "warning" : "normal",
  };
  const deviceTempMetric: Metric = {
    value: engineTemp,
    status:
      engineTemp === null
        ? "unavailable"
        : engineTemp > thresholds.deviceTempHigh
        ? "critical"
        : "normal",
  };

  const hasGps = lat !== null && lng !== null && !(lat === 0 && lng === 0);

  return {
    heartRate,
    spo2: spo2Metric,
    roomTemp: roomTempMetric,
    humidity: humidityMetric,
    deviceTemp: deviceTempMetric,
    latitude: hasGps ? lat : null,
    longitude: hasGps ? lng : null,
    gpsStatus: hasGps ? ("normal" as MetricStatus) : ("unavailable" as MetricStatus),
    sensorHealth: {
      max30100: hr === null && spo2 === null ? "unavailable" : "normal",
      dht11: roomTemp === null && hum === null ? "unavailable" : "normal",
      ds18b20: engineTemp === null ? "unavailable" : "normal",
      gps: hasGps ? "normal" : "unavailable",
    } as { max30100: MetricStatus; dht11: MetricStatus; ds18b20: MetricStatus; gps: MetricStatus },
  };
}

function statusFor(value: number | null, low: number, high: number): MetricStatus {
  if (value === null) return "unavailable";
  if (value < low || value > high) return "warning";
  return "normal";
}
