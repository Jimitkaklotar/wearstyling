"use client";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { Look, Metal } from "@/lib/types";

const METAL_HEX: Record<Metal, string> = { gold: "#e9b44c", silver: "#d9dbe3", rose: "#e8a48c" };

export type Mats = {
  a: THREE.MeshPhysicalMaterial;
  b: THREE.MeshPhysicalMaterial;
  metal: THREE.MeshStandardMaterial;
  mirror: THREE.MeshStandardMaterial;
  pearl: THREE.MeshPhysicalMaterial;
};

/** One set of materials per earring. Colours glide to their new value instead of jumping. */
export function useMats(look: Look, swap: boolean): Mats {
  const mats = useMemo<Mats>(() => {
    const enamel = () =>
      new THREE.MeshPhysicalMaterial({ roughness: 0.38, clearcoat: 1, clearcoatRoughness: 0.12, side: THREE.DoubleSide });
    return {
      a: enamel(),
      b: enamel(),
      metal: new THREE.MeshStandardMaterial({ metalness: 1, roughness: 0.24, side: THREE.DoubleSide }),
      mirror: new THREE.MeshStandardMaterial({ color: "#e8e6f0", metalness: 1, roughness: 0.04 }),
      pearl: new THREE.MeshPhysicalMaterial({ roughness: 0.22, clearcoat: 1, sheen: 1, sheenColor: new THREE.Color("#f3d3e8"), iridescence: 0.35 }),
    };
  }, []);
  const target = useRef({ a: new THREE.Color(), b: new THREE.Color(), metal: new THREE.Color(), second: new THREE.Color() });
  const first = useRef(true);

  useLayoutEffect(() => {
    const t = target.current;
    t.a.set(swap ? look.secondary : look.primary);
    t.b.set(swap ? look.primary : look.secondary);
    t.second.set(look.secondary);
    t.metal.set(METAL_HEX[look.metal]);
    if (first.current) {
      mats.a.color.copy(t.a);
      mats.b.color.copy(t.b);
      mats.metal.color.copy(t.metal);
      mats.pearl.color.copy(t.second);
      first.current = false;
    }
  }, [look.primary, look.secondary, look.metal, swap, mats]);

  useFrame((_, dt) => {
    const k = 1 - Math.exp(-dt * 7);
    const t = target.current;
    mats.a.color.lerp(t.a, k);
    mats.b.color.lerp(t.b, k);
    mats.metal.color.lerp(t.metal, k);
    mats.pearl.color.lerp(t.second, k);
  });

  useEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats]);
  return mats;
}

type V3 = [number, number, number];

/** Many small beads in one draw call. */
export function Beads({ at, r, mat }: { at: V3[]; r: number; mat: THREE.Material }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const m = new THREE.Matrix4();
    at.forEach((p, i) => mesh.setMatrixAt(i, m.makeTranslation(...p)));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [at]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, at.length]} material={mat}>
      <sphereGeometry args={[r, 16, 12]} />
    </instancedMesh>
  );
}

/** n points around a circle: "xz" for a bell rim, "xy" for a flat face. */
export const circle = (n: number, r: number, plane: "xz" | "xy", offset = 0): V3[] =>
  Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2;
    return plane === "xz" ? [Math.cos(t) * r, offset, Math.sin(t) * r] : [Math.cos(t) * r, Math.sin(t) * r, offset];
  });

export function Petals({ n, r, size, mat, turn = 0 }: { n: number; r: number; size: V3; mat: THREE.Material; turn?: number }) {
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const t = (i / n) * Math.PI * 2 + turn;
        return (
          <mesh key={i} position={[Math.sin(t) * r, Math.cos(t) * r, 0]} rotation={[0, 0, -t]} scale={size} material={mat}>
            <sphereGeometry args={[1, 28, 18]} />
          </mesh>
        );
      })}
    </>
  );
}

export function Loop({ y, r = 0.075, mat, side = false }: { y: number; r?: number; mat: THREE.Material; side?: boolean }) {
  return (
    <mesh position={[0, y, 0]} rotation={[0, side ? Math.PI / 2 : 0, 0]} material={mat}>
      <torusGeometry args={[r, 0.017, 10, 28]} />
    </mesh>
  );
}

const hookCurve = new THREE.CatmullRomCurve3(
  ([[0, 0, 0], [0, 0.16, 0.02], [0, 0.34, -0.05], [0, 0.42, -0.2], [0, 0.32, -0.34], [0, 0.02, -0.38]] as V3[]).map((p) => new THREE.Vector3(...p)),
);
export function Hook({ y, mat }: { y: number; mat: THREE.Material }) {
  return (
    <mesh position={[0, y, 0]} material={mat}>
      <tubeGeometry args={[hookCurve, 40, 0.018, 8]} />
    </mesh>
  );
}

/** A small photo-studio of soft lights, used for reflections. Built in code, so nothing is downloaded. */
export function StudioLight() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const room = new THREE.Scene();
    room.background = new THREE.Color("#b9a8c6");
    const panel = (hex: string, power: number, pos: V3, size: [number, number]) => {
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(...size),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(power), side: THREE.DoubleSide }),
      );
      mesh.position.set(...pos);
      mesh.lookAt(0, 0, 0);
      room.add(mesh);
    };
    panel("#ffffff", 9, [0, 6, 3], [7, 3]);
    panel("#fff1f6", 6, [-6, 1.5, 3], [2, 6]);
    panel("#efe2ff", 5, [6, 0, 3], [1.6, 6]);
    panel("#2d2036", 1, [0, -5, 0], [12, 12]);
    panel("#3a2a45", 1, [2.4, 1, 7], [1.6, 7]);
    const pmrem = new THREE.PMREMGenerator(gl);
    const map = pmrem.fromScene(room, 0.03);
    scene.environment = map.texture;
    scene.environmentIntensity = 0.72;
    return () => {
      scene.environment = null;
      map.dispose();
      pmrem.dispose();
      room.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.geometry.dispose();
          (o.material as THREE.Material).dispose();
        }
      });
    };
  }, [gl, scene]);
  return (
    <>
      <directionalLight position={[2.5, 4, 5]} intensity={1.15} />
      <directionalLight position={[-4, 1, 2]} intensity={0.5} color="#f3d9ff" />
    </>
  );
}
