"use client";
import { Canvas, useFrame } from "@react-three/fiber";
import { useRef, type RefObject } from "react";
import * as THREE from "three";
import type { Look, Model } from "@/lib/types";
import { Pair } from "./Earring";
import { PhotoPair } from "./PhotoPair";
import { StudioLight } from "./parts";

/** `free` is when the visitor last let go, so the pair can drift back to face them. */
export type Spin = { x: number; y: number; held: boolean; free: number };

type Shown = { look?: Look | null; model?: Model | null; still: boolean; onFail?: () => void };

function Turntable({ look, model, spin, still, onFail }: Shown & { spin: RefObject<Spin> }) {
  const group = useRef<THREE.Group>(null);
  useFrame(({ viewport, clock }, dt) => {
    const g = group.current;
    if (!g) return;
    const s = spin.current;
    if (!s.held && performance.now() - s.free > 3500) {
      const front = Math.round((s.y + 0.2) / (Math.PI * 2)) * Math.PI * 2 - 0.2;
      s.y += (front - s.y) * (1 - Math.exp(-dt * 1.2));
    }
    const sway = still || s.held ? 0 : Math.sin(clock.elapsedTime * 0.6) * 0.45;
    const k = 1 - Math.exp(-dt * 9);
    g.rotation.y += (s.y + sway - g.rotation.y) * k;
    g.rotation.x += (s.x - g.rotation.x) * k;
    g.scale.setScalar(Math.min(1, viewport.width / 3.1));
  });
  return (
    <group ref={group} rotation={[0.05, -0.35, 0]}>
      {model ? <PhotoPair model={model} still={still} onFail={onFail} /> : look && <Pair look={look} still={still} gap={0.7} />}
    </group>
  );
}

export default function StageCanvas({ spin, active, ...shown }: Shown & { spin: RefObject<Spin>; active: boolean }) {
  return (
    <Canvas dpr={[0.4, 1.75]} frameloop={active ? "always" : "never"} camera={{ fov: 28, position: [0, 0, 7.4] }} gl={{ alpha: true, antialias: true }}>
      <StudioLight />
      <Turntable {...shown} spin={spin} />
    </Canvas>
  );
}
