"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import type { Look } from "@/lib/types";
import { Earring } from "./Earring";
import { StudioLight } from "./parts";

const ease = (p: number, from: number, to: number) => THREE.MathUtils.smootherstep(p, from, to);

/*
 * The scroll story, by progress:
 *   0.00 - 0.14  a pair hangs in the arch
 *   0.14 - 0.24  one earring moves to the middle, the other lifts away
 *   0.24 - 0.56  the jhumka comes apart, piece by piece
 *   0.56 - 0.66  it closes up and its partner returns
 *   0.66 - 1.00  the pair changes colour with each outfit
 */
function Scene({ progress, look }: { progress: RefObject<number>; look: Look }) {
  const rig = useRef<THREE.Group>(null);
  const left = useRef<THREE.Group>(null);
  const right = useRef<THREE.Group>(null);
  const explode = useRef(0);
  const p = useRef(0);
  const mouse = useRef({ x: 0, y: 0 });

  const size = useThree((s) => s.size);
  const setDpr = useThree((s) => s.setDpr);
  // The root size grows on big screens, and the container with it (see app/globals.css)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const rem = useMemo(() => parseFloat(getComputedStyle(document.documentElement).fontSize), [size.width, size.height]);
  // Very large screens draw at most about 3.5 million pixels, to stay smooth
  useEffect(() => {
    setDpr(Math.min(devicePixelRatio, 1.5, Math.sqrt(3.5e6 / Math.max(1, size.width * size.height))));
  }, [size.width, size.height, setDpr]);

  useFrame(({ clock, viewport, pointer }, dt) => {
    p.current += (progress.current - p.current) * (1 - Math.exp(-dt * 10));
    const v = p.current;
    // Same rule as the layout in app/globals.css
    const wide = size.width > 820 || size.width > size.height;
    const toCentre = ease(v, 0.13, 0.25);
    const away = toCentre * (1 - ease(v, 0.56, 0.66));
    explode.current = ease(v, 0.2, 0.32) * (1 - ease(v, 0.54, 0.64));

    mouse.current.x += (pointer.x - mouse.current.x) * 0.05;
    mouse.current.y += (pointer.y - mouse.current.y) * 0.05;
    const t = clock.elapsedTime;
    const gap = 0.64;

    if (rig.current) {
      // On wide screens the pair is sized to hang inside the arch, which is 44% of the container
      const container = Math.min(87.5 * rem, size.width - 2 * Math.min(4.75 * rem, Math.max(1.25 * rem, size.width * 0.046)));
      const arch = ((container * 0.44) / size.width) * viewport.width;
      const fit = wide ? Math.min(1, arch / 2.5, viewport.height / 4.6) : Math.min(0.74, viewport.width / 3);
      rig.current.scale.setScalar(fit * (1 - explode.current * (wide ? 0.2 : 0.28)));
      rig.current.position.y = wide ? -0.3 + explode.current * 0.12 : -1.02 * (1 - toCentre) + 0.5 * toCentre;
      rig.current.rotation.y = -0.3 + mouse.current.x * 0.25 + Math.sin(v * 38) * 0.3 * explode.current + ease(v, 0.55, 0.66) * Math.PI * 2 + ease(v, 0.66, 1) * 0.6;
      rig.current.rotation.x = 0.06 - mouse.current.y * 0.08;
    }
    if (left.current) {
      left.current.position.x = -gap * (1 - away);
      left.current.rotation.z = Math.sin(t * 1.4) * 0.04 * (1 - explode.current);
    }
    if (right.current) {
      right.current.position.set(gap, 1.5 + away * 6, 0);
      right.current.visible = away < 0.98;
      right.current.rotation.z = Math.sin(t * 1.4 + 0.8) * 0.04;
    }
  });

  return (
    <group ref={rig}>
      <group ref={left} position={[0, 1.5, 0]}><group position={[0, -1.5, 0]}><Earring look={look} explode={explode} /></group></group>
      <group ref={right} position={[0, 1.5, 0]}><group position={[0, -1.5, 0]}><Earring look={look} /></group></group>
    </group>
  );
}

export default function HeroCanvas({ progress, look, active }: { progress: RefObject<number>; look: Look; active: boolean }) {
  return (
    <Canvas dpr={1} frameloop={active ? "always" : "never"} camera={{ fov: 30, position: [0, 0, 8.6] }} gl={{ alpha: true, antialias: true }} eventPrefix="client"
      onCreated={({ gl }) => gl.domElement.setAttribute("aria-hidden", "true")}>
      <StudioLight />
      <Scene progress={progress} look={look} />
    </Canvas>
  );
}
