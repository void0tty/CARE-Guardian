export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { getSnapshot } = await import("./lib/server/bridge");
    getSnapshot();                                          // creates the hub: starts the built-in MQTT broker, LAN beacon and bridge
  }
}
