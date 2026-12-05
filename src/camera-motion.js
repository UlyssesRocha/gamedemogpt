// Pure horizontal orbit interpolation; world geometry and grid positions never change.
export const TURN_DURATION_MS = 380;
export function orbitOffset(start, direction, progress) {
  const t = Math.max(0, Math.min(1, progress));
  const eased = t * t * (3 - 2 * t);
  const angle = direction * Math.PI / 2 * eased;
  const c = Math.cos(angle), s = Math.sin(angle);
  return { x: start.x*c-start.z*s, y: start.y, z: start.x*s+start.z*c };
}
