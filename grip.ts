import * as T from "three";
type Limb = { arm: T.Bone; elbow: T.Bone; s: number };
const down = new T.Vector3(0, -1, 0),
  line = new T.Vector3(),
  pole = new T.Vector3(),
  upper = new T.Vector3(),
  lower = new T.Vector3(),
  inverse = new T.Quaternion();
// Solve in the chest frame so yaw, breathing and sloping terrain cannot
// change the two contact points. Never scale a bone to reach a target.
function reach(b: Limb, target: T.Vector3) {
  const a = b.elbow.position.length(),
    fore = 0.294;
  line.subVectors(target, b.arm.position);
  const d = T.MathUtils.clamp(
    line.length(),
    Math.abs(a - fore) + 0.001,
    a + fore - 0.001,
  );
  line.normalize();
  pole.set(0.85 * b.s, -0.93, 0.48);
  pole.addScaledVector(line, -line.dot(pole)).normalize();
  const along = (a * a - fore * fore + d * d) / (2 * d);
  upper
    .copy(line)
    .multiplyScalar(along)
    .addScaledVector(pole, Math.sqrt(Math.max(0, a * a - along * along)));
  lower.copy(line).multiplyScalar(d).sub(upper);
  b.arm.quaternion.setFromUnitVectors(down, upper.normalize());
  lower.applyQuaternion(inverse.copy(b.arm.quaternion).invert());
  b.elbow.quaternion.setFromUnitVectors(down, lower.normalize());
}
const lead = new T.Vector3(),
  rear = new T.Vector3();
export function longGrip(
  right: Limb,
  left: Limb,
  raise: number,
  stroke: number,
) {
  const a = 0.51 + 0.99 * stroke - 0.35 * raise;
  lead.set(
    0.115 - 0.08 * stroke,
    0.125 + 0.27 * raise - 0.156 * stroke,
    -0.408 + 0.084 * raise - 0.042 * stroke,
  );
  rear
    .set(-0.38, Math.cos(a) * -0.925, Math.sin(a) * 0.925)
    .setLength(0.317)
    .add(lead);
  reach(right, lead);
  reach(left, rear);
}
