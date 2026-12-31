const p = { width: 22, height: 22, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
export const BagIcon = () => <svg {...p}><path d="M5 8h14l1 13H4L5 8Zm4 3V7a3 3 0 0 1 6 0v4" /></svg>;
export const HeartIcon = ({ on = false }: { on?: boolean }) => <svg {...p} fill={on ? "currentColor" : "none"}><path d="M12 20s-7.5-4.6-9-9.2C1.9 7.300 4.200 4.500 7.300 4.500c2 0 3.600 1 4.700 2.700 1.100-1.700 2.700-2.700 4.700-2.700 3.100 0 5.400 2.800 4.300 6.300C19.500 15.400 12 20 12 20Z" /></svg>;
export const SunIcon = () => <svg {...p} className="sun"><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.500 1.500m11 11L19 19M19 5l-1.500 1.500m-11 11L5 19" /></svg>;
export const MoonIcon = () => <svg {...p} className="moon"><path d="M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500Z" /></svg>;
export const CloseIcon = () => <svg {...p}><path d="m6 6 12 12M18 6 6 18" /></svg>;
export const MenuIcon = () => <svg {...p}><path d="M4 8h16M4 16h16" /></svg>;
export const CameraIcon = () => <svg {...p}><path d="M4 8h3l2-3h6l2 3h3v11H4V8Z" /><circle cx="12" cy="13" r="3.500" /></svg>;
