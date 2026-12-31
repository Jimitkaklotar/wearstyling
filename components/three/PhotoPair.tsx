"use client";
import { useFrame } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { bleed, relief, solid, type BeadSet, type Solid } from "@/lib/solid";
import type { Model } from "@/lib/types";

type Body = Solid & { map: THREE.Texture; bumps: THREE.Texture; ratio: number };

const texture = (data: Uint8Array<ArrayBuffer>, w: number, h: number, color: boolean) => {
  const t = new THREE.DataTexture(data, w, h);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
};

async function build(model: Model): Promise<Body> {
  const img = new Image();
  img.src = model.image;
  await img.decode();
  const scale = Math.min(1, 1000 / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);
  const shape = solid(data, w, h, model.depth, model.parts);
  bleed(data, w, h);
  const flipped = new Uint8Array(data.length); // three.js wants the bottom row first
  for (let y = 0; y < h; y++) flipped.set(data.subarray(y * w * 4, (y + 1) * w * 4), (h - 1 - y) * w * 4);
  return { ...shape, map: texture(flipped, w, h, true), bumps: texture(relief(data, w, h), w, h, false), ratio: w / h };
}
const drop = (b: Body) => { [...b.skin, ...b.mirrors].forEach((g) => g.dispose()); b.map.dispose(); b.bumps.dispose(); };

/** Real round beads, with their thread or setting. */
function BeadRow({ set }: { set: BeadSet }) {
  const bead = useRef<THREE.InstancedMesh>(null);
  const cup = useRef<THREE.InstancedMesh>(null);
  const stone = set.kind === "stone" || set.kind === "goldstone";
  const bare = set.kind === "wire" || set.kind === "silverwire";
  const metal = set.kind === "stone" || set.kind === "silverwire" ? "#d5d7df" : "#dba94a";
  useLayoutEffect(() => {
    const m = new THREE.Matrix4(), turn = new THREE.Quaternion(), front = new THREE.Vector3(0, 0, 1), one = new THREE.Vector3(1, 1, 1);
    set.at.forEach((p, i) => {
      turn.setFromUnitVectors(front, set.out[i]);
      if (stone) {
        bead.current?.setMatrixAt(i, m.compose(p.clone().addScaledVector(set.out[i], set.r * 0.32), turn, one));
        cup.current?.setMatrixAt(i, m.compose(p, turn, one));
      } else bead.current?.setMatrixAt(i, m.makeTranslation(p));
    });
    for (const r of [bead, cup]) if (r.current) { r.current.instanceMatrix.needsUpdate = true; r.current.computeBoundingSphere(); }
  }, [set, stone]);
  const wire = useMemo(() => (set.wire.length > 1 ? new THREE.TubeGeometry(new THREE.CatmullRomCurve3(set.wire, set.closed), Math.min(400, set.wire.length * 4), set.r * (bare ? 1 : stone ? 0.5 : 0.3), 8, set.closed) : null), [set, stone, bare]);
  useEffect(() => () => wire?.dispose(), [wire]);
  const n = set.at.length;
  return (
    <>
      {!bare && <instancedMesh ref={bead} args={[undefined, undefined, n]}>
        {stone ? <octahedronGeometry args={[set.r * 0.9, 1]} /> : <sphereGeometry args={[set.r, 24, 18]} />}
        {set.kind === "gold" ? <meshStandardMaterial color="#e3ae48" metalness={1} roughness={0.24} />
          : stone ? <meshStandardMaterial color="#f4f5ff" metalness={0.55} roughness={0.12} emissive="#c9cce0" emissiveIntensity={0.22} flatShading envMapIntensity={1.7} />
          : <meshPhysicalMaterial color={set.color} roughness={0.24} clearcoat={1} clearcoatRoughness={0.1} sheen={0.6} sheenColor="#f3dfe8" iridescence={0.25} />}
      </instancedMesh>}
      {stone && (
        <instancedMesh ref={cup} args={[undefined, undefined, n]}>
          <boxGeometry args={[set.r * 1.75, set.r * 1.75, set.r * 0.9]} />
          <meshStandardMaterial color={metal} metalness={1} roughness={0.3} />
        </instancedMesh>
      )}
      {wire && <mesh geometry={wire}><meshStandardMaterial color={metal} metalness={1} roughness={0.32} /></mesh>}
    </>
  );
}

/** A pair made from one photo: the second earring is the first one mirrored, unless the photo already shows both. */
export function PhotoPair({ model, still, onFail }: { model: Model; still: boolean; onFail?: () => void }) {
  const [body, setBody] = useState<Body | null>(null);
  const swing = useRef<(THREE.Group | null)[]>([]);
  const fail = useRef(onFail);
  fail.current = onFail;
  const recipe = JSON.stringify([model.image, model.depth, model.parts]);
  const now = useRef(model);
  now.current = model;
  useEffect(() => {
    let gone = false;
    build(now.current).then((b) => { if (gone) drop(b); else setBody(b); }, () => { if (!gone) fail.current?.(); });
    return () => { gone = true; };
  }, [recipe]);
  useEffect(() => () => { if (body) drop(body); }, [body]);
  useFrame(({ clock }) => {
    swing.current.forEach((g, i) => { if (g) g.rotation.z = still ? 0 : Math.sin(clock.elapsedTime * 1.3 + i * 0.7) * 0.025; });
  });
  if (!body) return null;
  const size = model.pair ? Math.min(2.9, 2.75 / body.ratio) : Math.min(2.9, 1.4 / body.ratio);
  const apart = model.pair ? 0 : (size * body.ratio) / 2 + 0.07;
  return (
    <>
      {(model.pair ? [0] : [-1, 1]).map((side, i) => (
        <group key={side} ref={(g) => { swing.current[i] = g; }} position={[side * apart, size / 2, 0]}>
          <group position={[0, -size / 2, 0]} scale={[size * (side > 0 ? -1 : 1), size, size]}>
            {body.skin.map((g) => (
              <mesh key={g.uuid} geometry={g}>
                <meshPhysicalMaterial map={body.map} emissiveMap={body.map} emissive="#ffffff" emissiveIntensity={0.34} normalMap={body.bumps} normalScale={[0.9, 0.9]} roughness={0.55} specularIntensity={0.45} clearcoat={0.12} clearcoatRoughness={0.35} envMapIntensity={0.55} />
              </mesh>
            ))}
            {body.mirrors.map((g) => <mesh key={g.uuid} geometry={g}><meshStandardMaterial color="#e4e0ec" metalness={1} roughness={0.05} side={THREE.DoubleSide} /></mesh>)}
            {body.beads.map((b, k) => <BeadRow key={`${k}-${b.at.length}-${body.map.uuid}`} set={b} />)}
          </group>
        </group>
      ))}
    </>
  );
}
