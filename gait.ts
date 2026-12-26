// Sagittal two-link IK. Positive reach is towards local -Z.
export function solveLeg(reach: number, drop: number, grade: number) {
  const thigh = 0.395,
    calf = 0.28;
  const distance = Math.max(
    thigh - calf + 0.001,
    Math.min(thigh + calf, Math.hypot(reach, drop)),
  );
  const hip =
    Math.atan2(reach, drop) +
    Math.acos(
      Math.min(
        1,
        (thigh ** 2 + distance ** 2 - calf ** 2) / (2 * thigh * distance),
      ),
    );
  const knee = -Math.acos(
    Math.min(1, (distance ** 2 - thigh ** 2 - calf ** 2) / (2 * thigh * calf)),
  );
  return { hip, knee, ankle: Math.atan(grade) - hip - knee };
}

export function foothold(
  x: number,
  z: number,
  yaw: number,
  side: number,
  stride: number,
  velocity: number,
  height: (x: number, z: number) => number,
) {
  const { reach, lift } = stepArc(stride, side, velocity);
  const a = Math.sin(yaw),
    b = Math.cos(yaw);
  const u = x + b * side * 0.147 - a * reach,
    v = z - a * side * 0.147 - b * reach;
  const toe = height(u - 0.19 * a, v - 0.19 * b),
    heel = height(u + 0.09 * a, v + 0.09 * b);
  const grade = Math.max(-0.7, Math.min(0.7, (toe - heel) / 0.28));
  const ground = heel + 0.09 * grade;
  const maxDrop = Math.sqrt(0.675 ** 2 - reach ** 2);
  return {
    reach,
    lift,
    grade,
    ground,
    hipLimit: ground + lift + 0.145 + maxDrop,
  };
}

// Short inputs walk with a longer support phase. At running speed the airborne
// portion grows to keep a planted foot nearly stationary in world space.
export function cadence(velocity: number) {
  return Math.min(1, velocity / 0.7) * (7.2 + 1.16 * velocity);
}
export function stepArc(stride: number, side: number, velocity: number) {
  const phase = stride + (side === 1 ? Math.PI : 0);
  const angle = Math.atan2(-Math.sin(phase), -Math.cos(phase));
  const rate = cadence(velocity);
  const distancePerRadian = rate > 0 ? velocity / rate : 0;
  const halfSupport = Math.min(
    Math.PI / 2,
    0.247 / Math.max(0.001, distancePerRadian),
  );
  const extent = Math.abs(angle);
  if (extent <= halfSupport)
    return { reach: -angle * distancePerRadian, lift: 0 };
  const u = (extent - halfSupport) / (Math.PI - halfSupport);
  // Cubic Hermite arc matching the contact velocity at toe-off and heel strike.
  const length = halfSupport * distancePerRadian;
  const reach =
    length * (1 - u * u * (3 - 2 * u)) +
    distancePerRadian * (Math.PI - halfSupport) * u * (1 - u) * (1 - 2 * u);
  const lift =
    (0.055 + (0.153 * velocity) / 5) *
    Math.min(1, velocity / 0.7) *
    Math.sin(Math.PI * u * 0.5) ** 2;
  return { reach: -Math.sign(angle) * reach, lift };
}
