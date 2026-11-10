export const normalizeHeading = (angle: number) => ((angle % 360) + 360) % 360;
export const headingDifference = (target: number, heading: number) =>
  normalizeHeading(target - heading + 180) - 180;

type Orientation = {
  alpha: number | null;
  beta: number | null;
  gamma: number | null;
  absolute: boolean;
  webkitCompassHeading?: number;
  webkitCompassAccuracy?: number;
};
export function compassHeading(event: Orientation, screenAngle = 0) {
  if (
    typeof event.webkitCompassHeading === 'number' &&
    Number.isFinite(event.webkitCompassHeading)
  ) {
    if (
      typeof event.webkitCompassAccuracy === 'number' &&
      (event.webkitCompassAccuracy < 0 || event.webkitCompassAccuracy > 25)
    )
      return null;
    return normalizeHeading(event.webkitCompassHeading + screenAngle);
  }
  if (
    !event.absolute ||
    event.alpha === null ||
    event.beta === null ||
    event.gamma === null ||
    ![event.alpha, event.beta, event.gamma].every(Number.isFinite)
  )
    return null;
  const rad = Math.PI / 180,
    a = event.alpha * rad,
    b = event.beta * rad,
    g = event.gamma * rad;
  // W3C orientation-event A.1: project the back-facing device vector onto the horizontal plane.
  const x = -Math.cos(a) * Math.sin(g) - Math.sin(a) * Math.sin(b) * Math.cos(g);
  const y = -Math.sin(a) * Math.sin(g) + Math.cos(a) * Math.sin(b) * Math.cos(g);
  return Math.hypot(x, y) < 0.05
    ? normalizeHeading(360 - event.alpha + screenAngle)
    : normalizeHeading(Math.atan2(x, y) / rad);
}
