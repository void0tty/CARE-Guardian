// Built-in MQTT broker + LAN beacon, so the web app and the Cardputer find each other on the same WiFi with NO setup.
//  * broker: TCP 1883 (CARE_BROKER_PORT), only devices on the local network (private IPs / loopback) are accepted
//  * beacon: every 2 s a small UDP broadcast on port 41234 says "the C.A.R.E server is here"; the Cardputer listens and connects by itself
import net from "net";
import dgram from "dgram";
import os from "os";
import { createBroker } from "aedes";
import type Aedes from "aedes";

interface BrokerState { aedes: Aedes; server: net.Server; beacon: dgram.Socket | null; port: number; error?: string }
const g = globalThis as unknown as { __careBroker?: BrokerState };
export const BROKER_PORT = Number(process.env.CARE_BROKER_PORT) || 1883;
const BEACON_PORT = 41234;

const isLan = (ip: string | undefined) => {
  if (!ip) return false;
  const a = ip.replace(/^::ffff:/, "");
  return a === "127.0.0.1" || a === "::1" || /^10\./.test(a) || /^192\.168\./.test(a) || /^172\.(1[6-9]|2\d|3[01])\./.test(a) || /^169\.254\./.test(a);
};
export function lanAddresses(): string[] {
  const out: string[] = [];
  for (const list of Object.values(os.networkInterfaces())) for (const i of list || []) if (i.family === "IPv4" && !i.internal) out.push(i.address);
  return out;
}
function broadcasts(): string[] {
  const out: string[] = [];
  for (const list of Object.values(os.networkInterfaces())) for (const i of list || []) {
    if (i.family !== "IPv4" || i.internal) continue;
    const ip = i.address.split(".").map(Number), m = i.netmask.split(".").map(Number);
    out.push(ip.map((b, k) => (b & m[k]) | (~m[k] & 255)).join("."));
  }
  return out.length ? out : ["255.255.255.255"];
}

export function startBroker(): BrokerState | null {
  if (process.env.CARE_BROKER === "off") return null;
  if (g.__careBroker) return g.__careBroker;
  const aedes = createBroker();
  aedes.authenticate = (client, _u, _p, cb) => {                    // LAN only: nobody from the internet side may publish or subscribe
    const ip = (client.conn as net.Socket | undefined)?.remoteAddress;
    cb(null, isLan(ip));
  };
  const server = net.createServer(aedes.handle);
  const st: BrokerState = { aedes, server, beacon: null, port: BROKER_PORT };
  g.__careBroker = st;
  server.on("error", (e) => { st.error = (e as Error).message; console.error("[broker]", st.error); });
  server.listen(BROKER_PORT, "0.0.0.0", () => console.log(`[broker] built-in MQTT broker on port ${BROKER_PORT}`));
  try {
    const sock = dgram.createSocket({ type: "udp4", reuseAddr: true });
    sock.on("error", () => {});
    sock.bind(0, () => {
      try { sock.setBroadcast(true); } catch {}
      const msg = Buffer.from(JSON.stringify({ care: 1, port: BROKER_PORT }));
      const tick = () => { for (const b of broadcasts()) sock.send(msg, BEACON_PORT, b, () => {}); };
      const t = setInterval(tick, 2000); t.unref(); tick();
    });
    st.beacon = sock;
  } catch (e) { console.error("[beacon]", (e as Error).message); }
  return st;
}
export const brokerInfo = () => ({ running: !!g.__careBroker && !g.__careBroker.error, port: BROKER_PORT, error: g.__careBroker?.error, addresses: lanAddresses() });
