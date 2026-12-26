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
  pace: number,
  height: (x: number, z: number) => number,
) {
  const phase = stride + (side === 1 ? Math.PI : 0);
  const reach = Math.sin(phase) * 0.31 * pace;
  const lift = Math.max(0, Math.cos(phase)) * 0.18 * pace;
  const a = Math.sin(yaw),
    b = Math.cos(yaw);
  const u = x + b * side * 0.147 - a * reach,
    v = z - a * side * 0.147 - b * reach;
  const toe = height(u - 0.19 * a, v - 0.19 * b),
    heel = height(u + 0.09 * a, v + 0.09 * b);
  const grade = Math.max(-0.7, Math.min(0.7, (toe - heel) / 0.28));
  const ground = heel + 0.09 * grade;
  const maxDrop = Math.sqrt(0.675 ** 2 - reach ** 2);
  return { reach, lift, grade, ground, hipLimit: ground + 0.145 + maxDrop };
}
