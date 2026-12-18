// The colour field that every glass surface blurs. It drifts very slowly
// (transform only) on desktop and stays still on phones / reduced motion.
export function Ambient() {
  return (
    <div className="ambient" aria-hidden="true">
      <i className="orb o1" />
      <i className="orb o2" />
      <i className="orb o3" />
      <i className="arc a1" />
      <i className="arc a2" />
      <i className="lines" />
      <i className="grain" />
    </div>
  );
}
