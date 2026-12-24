/** The drawing is 280 wide at every width, so it fits a 320 screen as it is. */
export const ARC_CENTER = { x: 140, y: 146 };
export const ARC_RADIUS = 96;

/** Where a place on the half circle lies: 0 is its left end, 1 its right end. */
export function pointOnArc(position: number, radius: number) {
  const angle = Math.PI * position;
  // Rounded, so the server and the browser write the same digits.
  const round = (value: number) => Math.round(value * 100) / 100;
  return {
    x: round(ARC_CENTER.x - radius * Math.cos(angle)),
    y: round(ARC_CENTER.y - radius * Math.sin(angle)),
  };
}

/** The place on the half circle nearest to a point in the drawing. */
export function positionFromPoint(x: number, y: number): number {
  const right = x - ARC_CENTER.x;
  const up = ARC_CENTER.y - y;
  if (up <= 0) return right < 0 ? 0 : 1;
  return 1 - Math.atan2(up, right) / Math.PI;
}
