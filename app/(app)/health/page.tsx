"use client";
import { useCareData } from "@/context/CareDataContext";
import { Chip, Ecg, LiveChart, PageHead, Section } from "@/components/ui/kit";

const tone = (s: string) => (s === "normal" ? "good" : s === "unavailable" ? "idle" : "warn") as "good" | "idle" | "warn";
const word = (s: string) => (s === "normal" ? "Working" : s === "unavailable" ? "No data" : "Check");

export default function Health() {
  const { state, history } = useCareData();
  const sh = state.sensorHealth;
  const rows = [
    { name: "MAX30100", use: "Heart rate and SpO₂", s: sh.max30100, v: state.heartRate.value == null ? "—" : `${Math.round(state.heartRate.value)} BPM` },
    { name: "DHT11", use: "Room temperature and humidity", s: sh.dht11, v: state.roomTemp.value == null ? "—" : `${state.roomTemp.value.toFixed(1)} °C` },
    { name: "DS18B20", use: "Wheelchair temperature", s: sh.ds18b20, v: state.deviceTemp.value == null ? "—" : `${state.deviceTemp.value.toFixed(1)} °C` },
    { name: "GPS", use: "Outdoor location", s: sh.gps, v: state.latitude == null ? "—" : `${state.latitude.toFixed(5)}, ${state.longitude?.toFixed(5)}` },
  ];
  return (
    <div>
      <PageHead title="Health" sub="Live measurements from the monitoring hub on the wheelchair. Move your cursor over a chart to read past samples." aside={<Chip tone={state.connected ? "good" : "warn"}>{state.connected ? "Live monitoring" : "Waiting for data"}</Chip>} />
      <section className="page-card ecg-card"><Ecg bpm={state.heartRate.value} height={110} /><small>Beat rate is measured. The wave shape is illustrative, not a medical ECG.</small></section>
      <div className="health-grid">
        <LiveChart values={history.map((x) => x.hr)} min={45} max={140} unit=" bpm" label="Heart rate" hue="ember" />
        <LiveChart values={history.map((x) => x.spo2)} min={88} max={100} unit="%" label="Blood oxygen" hue="mint" />
        <LiveChart values={history.map((x) => x.roomTemp)} min={15} max={40} unit="°C" label="Room temperature" decimals={1} />
        <LiveChart values={history.map((x) => x.humidity)} min={20} max={100} unit="%" label="Humidity" />
      </div>
      <Section title="Sensors" hint="Whether each module on the hub is sending data">
        <div className="page-card table-wrap">
          <table className="data-table">
            <thead><tr><th>Sensor</th><th>Measures</th><th>Status</th><th>Latest</th></tr></thead>
            <tbody>{rows.map((r) => <tr key={r.name}><td><strong>{r.name}</strong></td><td>{r.use}</td><td><Chip tone={tone(r.s)}>{word(r.s)}</Chip></td><td>{r.v}</td></tr>)}</tbody>
          </table>
        </div>
      </Section>
    </div>
  );
}
