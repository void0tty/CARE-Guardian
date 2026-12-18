// Central data model for C.A.R.E Guardian.
// Mirrors the exact MQTT payload published by the ESP8266 firmware on
// topic "wheelchair/data" - field names must NOT be changed:
// { hr, spo2, roomTemp, hum, engineTemp, lat, lng }

export interface RawSensorPayload {
  hr?: number;
  spo2?: number;
  roomTemp?: number;
  hum?: number;
  engineTemp?: number;
  lat?: number;
  lng?: number;
}

export type MetricStatus = "normal" | "warning" | "critical" | "unavailable";

export interface Metric {
  value: number | null; // null = no data (never fabricated)
  status: MetricStatus;
}

export interface SensorState {
  heartRate: Metric;
  spo2: Metric;
  roomTemp: Metric;
  humidity: Metric;
  deviceTemp: Metric;
  latitude: number | null;
  longitude: number | null;
  gpsStatus: MetricStatus;

  lastUpdate: number | null; // epoch ms of last valid MQTT message
  connected: boolean; // true if a message has arrived within the offline window
  mode: "live" | "demo";

  sensorHealth: {
    max30100: MetricStatus; // heart rate + spo2
    dht11: MetricStatus; // room temp + humidity
    ds18b20: MetricStatus; // device temp
    gps: MetricStatus;
  };
}

export type AlertSeverity = "info" | "warning" | "critical";

export interface AlertItem {
  id: string;
  severity: AlertSeverity;
  sensor: string;
  message: string;
  value?: string;
  timestamp: number;
  acknowledged: boolean;
}

export interface Thresholds {
  hrLow: number;
  hrHigh: number;
  spo2Low: number;
  roomTempHigh: number;
  humidityHigh: number;
  deviceTempHigh: number;
  offlineSeconds: number; // no MQTT message for this long => offline
}

export const DEFAULT_THRESHOLDS: Thresholds = {
  hrLow: 50,
  hrHigh: 130,
  spo2Low: 92,
  roomTempHigh: 35,
  humidityHigh: 80,
  deviceTempHigh: 45,
  offlineSeconds: 15,
};
