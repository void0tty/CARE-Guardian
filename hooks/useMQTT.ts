"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { createMqttService } from "@/lib/mqtt/client";
import { startDemoStream } from "@/lib/mqtt/demo";
import { parsePayload } from "@/lib/thresholds";
import { DEFAULT_THRESHOLDS, RawSensorPayload, SensorState, Thresholds } from "@/types/sensor";

const OFFLINE_CHECK_MS = 1000;

const initialState: SensorState = {
  heartRate: { value: null, status: "unavailable" },
  spo2: { value: null, status: "unavailable" },
  roomTemp: { value: null, status: "unavailable" },
  humidity: { value: null, status: "unavailable" },
  deviceTemp: { value: null, status: "unavailable" },
  latitude: null,
  longitude: null,
  gpsStatus: "unavailable",
  lastUpdate: null,
  connected: false,
  mode: "live",
  sensorHealth: {
    max30100: "unavailable",
    dht11: "unavailable",
    ds18b20: "unavailable",
    gps: "unavailable",
  },
};

export function useMQTT(thresholds: Thresholds = DEFAULT_THRESHOLDS, feed: RawSensorPayload & { ts?: number } = {}, bridgeStatus: "connecting" | "connected" | "disconnected" | "error" = "disconnected") {
  const [state, setState] = useState<SensorState>(initialState);
  const [mode, setMode] = useState<"live" | "demo">("live");
  const [brokerStatus, setBrokerStatus] = useState<
    "connecting" | "connected" | "disconnected" | "error"
  >("disconnected");
  const [rawLast, setRawLast] = useState<RawSensorPayload | null>(null);
  const serviceRef = useRef<{ stop: () => void } | null>(null);

  const handleMessage = useCallback(
    (payload: RawSensorPayload, source: "live" | "demo") => {
      setRawLast(payload);
      const parsed = parsePayload(payload, thresholds);
      setState((prev) => ({
        ...prev,
        ...parsed,
        lastUpdate: Date.now(),
        connected: true,
        mode: source,
      }));
    },
    [thresholds]
  );

  useEffect(() => {
    serviceRef.current?.stop();

    if (mode === "demo") {
      setBrokerStatus("connected");
      serviceRef.current = startDemoStream((p) => handleMessage(p, "demo"));
      return () => serviceRef.current?.stop();
    }

    // live data now arrives through the server bridge (see LiveContext) -> nothing to open here
    setBrokerStatus(bridgeStatus);
    return;
  }, [mode, handleMessage, bridgeStatus]);

  const feedTs = feed.ts;
  useEffect(() => {
    if (mode !== "live" || !feedTs) return;
    handleMessage(feed, "live");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [feedTs, mode]);

  // Offline detection: independent of broker socket state - based purely on
  // how long it's been since the last valid sensor message.
  useEffect(() => {
    const id = setInterval(() => {
      setState((prev) => {
        if (prev.lastUpdate === null) return prev;
        const secondsSince = (Date.now() - prev.lastUpdate) / 1000;
        const connected = secondsSince <= thresholds.offlineSeconds;
        if (connected === prev.connected) return prev;
        return { ...prev, connected };
      });
    }, OFFLINE_CHECK_MS);
    return () => clearInterval(id);
  }, [thresholds.offlineSeconds]);

  return { state, mode, setMode, brokerStatus, rawLast };
}
