"use client";
import { Stage } from "@/components/shop/Stage";
import { DESIGN_NAMES, DESIGNS, METAL_NAMES, METALS, type Look } from "@/lib/types";

export function LookEditor({ look, onChange }: { look: Look; onChange: (look: Look) => void }) {
  const set = (change: Partial<Look>) => onChange({ ...look, ...change });
  return (
    <div className="m-look">
      <Stage look={look} label="3D preview" />
      <div>
        <label className="field">Design<select value={look.design} onChange={(e) => set({ design: e.target.value as Look["design"] })}>{DESIGNS.map((d) => <option key={d} value={d}>{DESIGN_NAMES[d]}</option>)}</select></label>
        <label className="field">Metal<select value={look.metal} onChange={(e) => set({ metal: e.target.value as Look["metal"] })}>{METALS.map((m) => <option key={m} value={m}>{METAL_NAMES[m]}</option>)}</select></label>
        <label className="m-colour"><input type="color" value={look.primary} onChange={(e) => set({ primary: e.target.value })} /> Main colour</label>
        <label className="m-colour"><input type="color" value={look.secondary} onChange={(e) => set({ secondary: e.target.value })} /> Second colour</label>
        <label className="m-check"><input type="checkbox" checked={!!look.mixed} onChange={(e) => set({ mixed: e.target.checked })} /> Mismatched pair</label>
      </div>
    </div>
  );
}
