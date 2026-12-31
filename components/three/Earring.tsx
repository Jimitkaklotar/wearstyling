"use client";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import type { Look } from "@/lib/types";
import { Beads, Hook, Loop, Petals, circle, useMats, type Mats } from "./parts";

type Num = RefObject<number>;

const bell = [[0.05, 0.44], [0.16, 0.43], [0.29, 0.36], [0.39, 0.23], [0.45, 0.06], [0.47, -0.08], [0.53, -0.16]].map(
  ([x, y]) => new THREE.Vector2(x, y),
);

/** A flat mirror whose shading curves slightly, so it always catches a gradient of light. */
function mirrorGeometry() {
  const g = new THREE.PlaneGeometry(0.41, 0.41, 14, 14);
  const { position, normal } = g.attributes;
  const n = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    n.set(position.getX(i) * 1.9, position.getY(i) * 1.9, 1).normalize();
    normal.setXYZ(i, n.x, n.y, n.z);
  }
  return g;
}

function Jhumka({ m, explode }: { m: Mats; explode?: Num }) {
  const stud = useRef<THREE.Group>(null);
  const frame = useRef<THREE.Group>(null);
  const dome = useRef<THREE.Group>(null);
  const drops = useRef<THREE.Group>(null);
  const pts = useMemo(() => {
    const edge: [number, number, number][] = [];
    for (let i = 0; i < 7; i++) {
      const t = -0.3 + i * 0.1;
      edge.push([t, 0.36, 0.02], [t, -0.36, 0.02], [0.36, t, 0.02], [-0.36, t, 0.02]);
    }
    return {
      stud: circle(16, 0.13, "xy", 0.1),
      edge,
      rim: circle(34, 0.53, "xz", -0.17),
      band: circle(22, 0.465, "xz", 0.03),
      crown: circle(12, 0.31, "xz", 0.36),
      drops: circle(17, 0.49, "xz", -0.33),
      caps: circle(17, 0.49, "xz", -0.25),
    };
  }, []);
  const mirror = useMemo(mirrorGeometry, []);
  useEffect(() => () => mirror.dispose(), [mirror]);
  useFrame(() => {
    const e = explode?.current ?? 0;
    if (stud.current) {
      stud.current.position.y = 1.22 + e * 0.5;
      stud.current.rotation.y = e * 0.5;
    }
    if (frame.current) {
      frame.current.position.y = 0.42 + e * 0.12;
      frame.current.rotation.y = -e * 0.45;
    }
    if (dome.current) dome.current.position.y = -0.68 - e * 0.3;
    if (drops.current) drops.current.position.y = -0.68 - e * 0.72;
  });
  return (
    <>
      <group ref={stud}>
        <Petals n={8} r={0.21} size={[0.105, 0.14, 0.06]} mat={m.a} />
        <mesh position={[0, 0, 0.05]} scale={[1, 1, 0.6]} material={m.metal}>
          <sphereGeometry args={[0.1, 24, 18]} />
        </mesh>
        <Beads at={pts.stud} r={0.02} mat={m.metal} />
        <mesh position={[0, 0, -0.18]} rotation={[Math.PI / 2, 0, 0]} material={m.metal}>
          <cylinderGeometry args={[0.014, 0.014, 0.3, 8]} />
        </mesh>
      </group>
      <group ref={frame}>
        <Loop y={0.43} mat={m.metal} />
        <mesh position={[0, 0, -0.02]} material={m.metal}>
          <boxGeometry args={[0.7, 0.7, 0.04]} />
        </mesh>
        {([[0, 0.27, 0.62, 0.13], [0, -0.27, 0.62, 0.13], [0.27, 0, 0.13, 0.62], [-0.27, 0, 0.13, 0.62]] as const).map(([x, y, w, h], i) => (
          <mesh key={i} position={[x, y, 0.03]} material={m.a}>
            <boxGeometry args={[w, h, 0.09]} />
          </mesh>
        ))}
        <mesh position={[0, 0, 0.035]} material={m.mirror} geometry={mirror} />
        <Beads at={pts.edge} r={0.036} mat={m.metal} />
        <Beads at={[[-0.14, -0.46, 0], [0, -0.46, 0], [0.14, -0.46, 0]]} r={0.07} mat={m.metal} />
      </group>
      <group ref={dome}>
        <Loop y={0.5} mat={m.metal} side />
        <mesh material={m.a}>
          <latheGeometry args={[bell, 56]} />
        </mesh>
        <mesh position={[0, 0.43, 0]} scale={[1, 0.5, 1]} material={m.metal}>
          <sphereGeometry args={[0.12, 24, 14]} />
        </mesh>
        <Beads at={pts.crown} r={0.035} mat={m.b} />
        <Beads at={pts.band} r={0.042} mat={m.b} />
        <mesh position={[0, -0.08, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.metal}>
          <torusGeometry args={[0.475, 0.016, 8, 56]} />
        </mesh>
        <Beads at={pts.rim} r={0.046} mat={m.metal} />
      </group>
      <group ref={drops}>
        <Beads at={pts.caps} r={0.024} mat={m.metal} />
        <Beads at={pts.drops} r={0.056} mat={m.b} />
      </group>
    </>
  );
}

function Bloom({ m }: { m: Mats }) {
  const ring = useMemo(() => circle(10, 0.13, "xy", 0.09), []);
  return (
    <>
      <Hook y={1.12} mat={m.metal} />
      <Loop y={1.04} mat={m.metal} />
      <Loop y={0.9} mat={m.metal} side />
      <group position={[0, 0.2, 0]}>
        <Petals n={6} r={0.36} size={[0.185, 0.29, 0.06]} mat={m.a} />
        <mesh scale={[1, 1, 0.65]} position={[0, 0, 0.04]} material={m.metal}>
          <sphereGeometry args={[0.12, 28, 18]} />
        </mesh>
        <Beads at={ring} r={0.03} mat={m.metal} />
      </group>
      <Loop y={-0.52} mat={m.metal} side />
      <mesh position={[0, -0.66, 0]} material={m.metal}>
        <coneGeometry args={[0.07, 0.12, 20]} />
      </mesh>
      <mesh position={[0, -0.86, 0]} scale={[0.12, 0.19, 0.12]} material={m.b}>
        <sphereGeometry args={[1, 28, 20]} />
      </mesh>
    </>
  );
}

function Daisy({ m }: { m: Mats }) {
  return (
    <>
      <Hook y={1.16} mat={m.metal} />
      <mesh position={[0, 0.72, 0]} material={m.metal}>
        <torusGeometry args={[0.42, 0.034, 16, 72]} />
      </mesh>
      <group position={[0, -0.04, 0.05]}>
        <Petals n={11} r={0.33} size={[0.088, 0.21, 0.04]} mat={m.a} />
        <group position={[0, 0, 0.03]}>
          <Petals n={11} r={0.25} size={[0.07, 0.16, 0.03]} mat={m.a} turn={Math.PI / 11} />
        </group>
        <mesh position={[0, 0, 0.05]} scale={[1, 1, 0.55]} material={m.b}>
          <sphereGeometry args={[0.145, 28, 18]} />
        </mesh>
      </group>
      <Loop y={-0.63} mat={m.metal} side />
      <Beads at={[[0, -0.77, 0]]} r={0.075} mat={m.metal} />
    </>
  );
}

const leafShape = (s: number) => {
  const sh = new THREE.Shape();
  sh.moveTo(0, 0.78 * s);
  sh.bezierCurveTo(0.5 * s, 0.42 * s, 0.52 * s, -0.22 * s, 0.03 * s, -0.8 * s);
  sh.bezierCurveTo(-0.42 * s, -0.32 * s, -0.4 * s, 0.3 * s, 0, 0.78 * s);
  return sh;
};
const vein = (pts: [number, number][]) => new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0.1)));
const veins = [
  vein([[0, 0.62], [0.09, 0.1], [0.02, -0.6]]),
  vein([[0.07, 0.24], [0.2, 0.3], [0.27, 0.27]]),
  vein([[0.08, -0.04], [0.21, 0.0], [0.3, -0.06]]),
  vein([[0.07, 0.14], [-0.08, 0.17], [-0.2, 0.1]]),
  vein([[0.07, -0.14], [-0.08, -0.12], [-0.2, -0.2]]),
];
function Leaf({ m }: { m: Mats }) {
  const [inner, outer] = useMemo(() => [leafShape(0.9), leafShape(1)], []);
  return (
    <>
      <Hook y={1.18} mat={m.metal} />
      <Loop y={1.1} mat={m.metal} />
      <group position={[0, 0.22, 0]}>
        <mesh material={m.metal} position={[0, 0, -0.02]}>
          <extrudeGeometry args={[outer, { depth: 0.05, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 4, curveSegments: 32 }]} />
        </mesh>
        <mesh material={m.a} position={[0, 0, 0.02]}>
          <extrudeGeometry args={[inner, { depth: 0.04, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.035, bevelSegments: 6, curveSegments: 32 }]} />
        </mesh>
        {veins.map((c, i) => (
          <mesh key={i} material={m.metal}>
            <tubeGeometry args={[c, 24, i ? 0.01 : 0.015, 6]} />
          </mesh>
        ))}
      </group>
      <Loop y={-0.67} mat={m.metal} side />
      <Beads at={[[0, -0.82, 0]]} r={0.09} mat={m.b} />
      <Beads at={[[0, -0.96, 0]]} r={0.05} mat={m.metal} />
    </>
  );
}

function Pearl({ m }: { m: Mats }) {
  const collar = useMemo(() => circle(12, 0.13, "xz"), []);
  return (
    <>
      <group position={[0, 0.88, 0]}>
        <Petals n={5} r={0.21} size={[0.145, 0.22, 0.06]} mat={m.a} />
        <mesh position={[0, 0, 0.05]} scale={[1, 1, 0.7]} material={m.metal}>
          <sphereGeometry args={[0.085, 24, 16]} />
        </mesh>
      </group>
      <Loop y={0.42} mat={m.metal} side />
      <mesh position={[0, 0.27, 0]} material={m.metal}>
        <coneGeometry args={[0.13, 0.18, 28]} />
      </mesh>
      <group position={[0, 0.17, 0]}>
        <Beads at={collar} r={0.03} mat={m.metal} />
      </group>
      <mesh position={[0, -0.32, 0]} scale={[0.225, 0.52, 0.225]} material={m.pearl}>
        <sphereGeometry args={[1, 48, 36]} />
      </mesh>
      <Beads at={[[0, -0.88, 0]]} r={0.045} mat={m.metal} />
    </>
  );
}

function Halo({ m }: { m: Mats }) {
  const dots = useMemo(() => circle(26, 0.52, "xy"), []);
  return (
    <>
      <Hook y={1.12} mat={m.metal} />
      <Loop y={1.04} mat={m.metal} />
      <Loop y={0.9} mat={m.metal} side />
      <group position={[0, 0.3, 0]}>
        <mesh material={m.metal}>
          <torusGeometry args={[0.52, 0.03, 16, 80]} />
        </mesh>
        <Beads at={dots} r={0.043} mat={m.metal} />
        <mesh position={[0, 0.36, 0]} material={m.metal}>
          <cylinderGeometry args={[0.011, 0.011, 0.3, 8]} />
        </mesh>
        <mesh scale={[0.24, 0.27, 0.15]} material={m.a}>
          <sphereGeometry args={[1, 40, 28]} />
        </mesh>
        <mesh scale={[0.245, 0.275, 1]} material={m.metal}>
          <torusGeometry args={[1, 0.09, 12, 60]} />
        </mesh>
      </group>
      <Loop y={-0.34} mat={m.metal} side />
      <Beads at={[[0, -0.5, 0]]} r={0.1} mat={m.b} />
    </>
  );
}

const tear = [[0, 0.52], [0.05, 0.42], [0.15, 0.2], [0.25, -0.02], [0.29, -0.18], [0.24, -0.34], [0.12, -0.42], [0, -0.44]].map(
  ([x, y]) => new THREE.Vector2(x, y),
);
function Confetti({ m }: { m: Mats }) {
  const smooth = useMemo(() => new THREE.SplineCurve(tear).getPoints(40).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y)), []);
  const dots = useMemo(() => circle(9, 0.27, "xz", -0.08), []);
  return (
    <>
      <Hook y={1.2} mat={m.metal} />
      <Loop y={1.12} mat={m.metal} />
      <group position={[0, 0.52, 0]}>
        <mesh material={m.a}>
          <latheGeometry args={[smooth, 48]} />
        </mesh>
        <Beads at={dots} r={0.035} mat={m.metal} />
      </group>
      <Loop y={0.03} mat={m.metal} side />
      <mesh position={[0, -0.2, 0]} scale={[0.17, 0.19, 0.1]} material={m.metal}>
        <octahedronGeometry args={[1, 0]} />
      </mesh>
      <Loop y={-0.44} mat={m.metal} side />
      <Beads at={[[0, -0.61, 0]]} r={0.12} mat={m.b} />
      <Beads at={[[0, -0.79, 0]]} r={0.05} mat={m.metal} />
    </>
  );
}

const MODELS = { bloom: Bloom, daisy: Daisy, leaf: Leaf, pearl: Pearl, halo: Halo, confetti: Confetti };

export function Earring({ look, swap = false, explode }: { look: Look; swap?: boolean; explode?: Num }) {
  const m = useMats(look, swap);
  if (look.design === "jhumka") return <Jhumka m={m} explode={explode} />;
  const Model = MODELS[look.design];
  return <Model m={m} />;
}

/** Two earrings that hang and sway a little. */
export function Pair({ look, gap = 0.72, still = false }: { look: Look; gap?: number; still?: boolean }) {
  const l = useRef<THREE.Group>(null);
  const r = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (still) return;
    const t = clock.elapsedTime;
    if (l.current) l.current.rotation.z = Math.sin(t * 1.5) * 0.035;
    if (r.current) r.current.rotation.z = Math.sin(t * 1.5 + 0.9) * 0.035;
  });
  return (
    <>
      {[l, r].map((ref, i) => (
        <group key={i} position={[i ? gap : -gap, 1.5, 0]} ref={ref}>
          <group position={[0, -1.5, 0]}>
            <Earring look={look} swap={i === 1 && !!look.mixed} />
          </group>
        </group>
      ))}
    </>
  );
}
