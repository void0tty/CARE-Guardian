import { RawSensorPayload } from "@/types/sensor";

// Demo/development data source. Only ever used when explicitly switched to
// Demo Mode - never mixed silently with live MQTT data.
export function startDemoStream(onMessage: (p: RawSensorPayload) => void): { stop: () => void } {
  let t = 0;
  const interval = setInterval(() => {
    t += 1;
    const wobble = (amp: number) => Math.sin(t / 6) * amp + (Math.random() - 0.5) * amp * 0.4;

    const payload: RawSensorPayload = {
      hr: Math.round(76 + wobble(6)),
      spo2: Math.round(Math.min(100, 97 + wobble(1.5))),
      roomTemp: parseFloat((26 + wobble(1.2)).toFixed(1)),
      hum: Math.round(55 + wobble(6)),
      engineTemp: parseFloat((30 + wobble(1.5)).toFixed(1)),
      lat: 23.7272 + wobble(0.0006),
      lng: 90.4092 + wobble(0.0006),
    };
    onMessage(payload);
  }, 3000);

  return { stop: () => clearInterval(interval) };
}
