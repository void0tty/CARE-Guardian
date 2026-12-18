"use client";

import { useEffect, useRef, useState } from "react";
import { AlertItem, SensorState, Thresholds } from "@/types/sensor";

// Derives alerts from live sensor state + thresholds. Alerts are generated
// as monitoring notices, not medical diagnoses.
export function useAlerts(state: SensorState, thresholds: Thresholds) {
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const activeKeys = useRef<Set<string>>(new Set());

  useEffect(() => {
    const next: AlertItem[] = [];
    const push = (
      key: string,
      severity: AlertItem["severity"],
      sensor: string,
      message: string,
      value?: string
    ) => {
      next.push({ id: key, severity, sensor, message, value, timestamp: Date.now(), acknowledged: false });
    };

    if (!state.connected && state.lastUpdate !== null) {
      push("offline", "critical", "Wheelchair", "Wheelchair has stopped sending data.");
    }
    if (state.heartRate.status === "warning") {
      push(
        "hr",
        "warning",
        "Heart Rate",
        "Heart rate reading is outside the configured monitoring range.",
        state.heartRate.value !== null ? `${state.heartRate.value} BPM` : undefined
      );
    }
    if (state.spo2.status === "warning") {
      push(
        "spo2",
        "warning",
        "SpO\u2082",
        "SpO\u2082 reading is below the configured monitoring threshold.",
        state.spo2.value !== null ? `${state.spo2.value}%` : undefined
      );
    }
    if (state.deviceTemp.status === "critical") {
      push(
        "deviceTemp",
        "critical",
        "Device Temperature",
        "Wheelchair device temperature exceeds the safe operating threshold.",
        state.deviceTemp.value !== null ? `${state.deviceTemp.value}\u00b0C` : undefined
      );
    }
    if (state.roomTemp.status === "warning") {
      push(
        "roomTemp",
        "warning",
        "Room Temperature",
        "Ambient temperature is above the configured comfort threshold.",
        state.roomTemp.value !== null ? `${state.roomTemp.value}\u00b0C` : undefined
      );
    }
    if (state.humidity.status === "warning") {
      push(
        "humidity",
        "warning",
        "Humidity",
        "Humidity is above the configured comfort threshold.",
        state.humidity.value !== null ? `${state.humidity.value}%` : undefined
      );
    }
    if (state.gpsStatus === "unavailable" && state.connected) {
      push("gps", "info", "GPS", "Location signal is currently unavailable.");
    }

    setAlerts((prev) => {
      // preserve acknowledged flags for alerts that are still active
      const prevByKey = new Map(prev.map((a) => [a.id, a]));
      return next.map((a) => {
        const existing = prevByKey.get(a.id);
        return existing ? { ...a, acknowledged: existing.acknowledged, timestamp: existing.timestamp } : a;
      });
    });
  }, [state, thresholds]);

  const acknowledge = (id: string) => {
    setAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, acknowledged: true } : a)));
  };

  return { alerts, acknowledge };
}
