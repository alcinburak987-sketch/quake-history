// A depth in km, or a dash when the record has none.
export default function Depth({ t, format, depth }) {
  if (depth !== null) return `${format.whole(depth)} km`;
  return (
    <>
      <span aria-hidden="true">–</span>
      <span className="sr">{t.depthUnknown}</span>
    </>
  );
}
