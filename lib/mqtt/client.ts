"use client";

import mqtt, { MqttClient } from "mqtt";
import { RawSensorPayload } from "@/types/sensor";

// Dedicated MQTT service layer. All MQTT wiring lives here - UI components
// never talk to the broker directly (see useMQTT / CareDataContext).

export interface MqttServiceOptions {
  url: string;
  topic: string;
  username?: string;
  password?: string;
  onMessage: (payload: RawSensorPayload) => void;
  onStatusChange: (status: "connecting" | "connected" | "disconnected" | "error") => void;
}

export function createMqttService(opts: MqttServiceOptions): { stop: () => void } {
  let client: MqttClient | null = null;

  try {
    opts.onStatusChange("connecting");
    client = mqtt.connect(opts.url, {
      username: opts.username || undefined,
      password: opts.password || undefined,
      reconnectPeriod: 3000,
      connectTimeout: 8000,
      clean: true,
    });

    client.on("connect", () => {
      opts.onStatusChange("connected");
      client?.subscribe(opts.topic, { qos: 0 }, (err) => {
        if (err) opts.onStatusChange("error");
      });
    });

    client.on("reconnect", () => opts.onStatusChange("connecting"));
    client.on("close", () => opts.onStatusChange("disconnected"));
    client.on("error", () => opts.onStatusChange("error"));

    client.on("message", (_topic, message) => {
      try {
        const parsed = JSON.parse(message.toString());
        opts.onMessage(parsed as RawSensorPayload);
      } catch {
        // Malformed JSON on the wire - ignore this message, keep listening.
      }
    });
  } catch {
    opts.onStatusChange("error");
  }

  return {
    stop: () => {
      client?.end(true);
    },
  };
}
