/** The half circle fills this drawing, and its center is the bottom middle. */
export const ARC_WIDTH = 344;
export const ARC_RADIUS = ARC_WIDTH / 2;

/** Where a place on the half circle lies: 0 is its left end, 1 its right end. */
export function pointOnArc(position: number, radius: number) {
  const angle = Math.PI * position;
  // Rounded, so the server and the browser write the same digits.
  const round = (value: number) => Math.round(value * 100) / 100;
  return {
    x: round(ARC_RADIUS - radius * Math.cos(angle)),
    y: round(ARC_RADIUS - radius * Math.sin(angle)),
  };
}

/** The place on the half circle nearest to a point in the drawing. */
export function positionFromPoint(x: number, y: number): number {
  const right = x - ARC_RADIUS;
  const up = ARC_RADIUS - y;
  if (up <= 0) return right < 0 ? 0 : 1;
  return 1 - Math.atan2(up, right) / Math.PI;
}
