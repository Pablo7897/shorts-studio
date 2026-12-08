import React from 'react';
import {Easing, interpolate, spring} from 'remotion';
import {clamp, cueFrame} from '../core';
import {CamP, Floor, Lights, Stage, Txt, V3} from '../three3d';
import {SceneData, Show} from '../types';

/*
 * Shared kit for the 4 data elements of 07/12/2026 (flow3d, scale3d, layers3d, gauge3d).
 * - Always cel-shaded: they go through the same Stage as every 3D element with `look: "toon"` forced, so the
 *   ToonPass gives flat tones + black outlines, and `camMove` (zoom-in / top-down / orbit / sweep) is applied
 *   by the Stage over the element's own camera.
 * - Everything is a pure function of the frame (spring / interpolate). drei is NOT installed, and its animated
 *   helpers (Float, Sparkles, Trail) run on the three.js clock (useFrame), which is not frame-exact in Remotion;
 *   the floating, sparkles and trails here are computed from the frame instead.
 * - Labels are HTML in the channel fonts, anchored to 3D points (same projection as the other elements).
 *
 * Common fields: {k, at, y?, h?, cam?: {target?, dist?, yaw?, pitch?, fov?}, camMove?, rim?: "accent" | "#hex"}
 */

export type Cue = string | number | undefined;

/** frame of a word cue inside this scene */
export const cue = (scene: SceneData, lead: number, at: Cue, fb: number) => cueFrame(scene, lead, at as string | number | undefined, fb);

/** decimal comma in Spanish */
export const fmt = (v: number, dec: number, lang: string) => {
	const s = v.toFixed(dec);
	return lang === 'es' ? s.replace('.', ',') : s;
};

/** camera of the element: `e.cam` overrides the defaults, plus a slow orbit and breathing so it never freezes */
export const baseCam = (e: Show, def: CamP, t: number, endT: number): CamP => {
	const c = (e.cam ?? {}) as Partial<CamP>;
	const yaw = c.yaw ?? def.yaw;
	return {
		target: (c.target ?? def.target) as V3,
		dist: (c.dist ?? def.dist) * (1 + 0.007 * Math.sin(t / 23)),
		yaw: yaw + interpolate(t, [0, Math.max(30, endT)], [-7, 7], {...clamp, easing: Easing.inOut(Easing.sin)}),
		pitch: (c.pitch ?? def.pitch) + 0.6 * Math.sin(t / 41),
		fov: c.fov ?? def.fov,
	};
};

/** soft entrance of the whole element (scale 0.85 → 1) */
export const enter = (t: number, fps: number) => spring({frame: t, fps, config: {damping: 15, stiffness: 120, mass: 0.8}});

/** colour field: "accent" / "accent2" / "text" or a #hex */
export const pick = (v: unknown, c: {accent: string; accent2: string; text: string}, fb: string) => {
	if (v === 'accent') return c.accent;
	if (v === 'accent2') return c.accent2;
	if (v === 'text') return c.text;
	return typeof v === 'string' && v.startsWith('#') ? v : fb;
};

/** toon stage with the usual 3-point rig and floor */
export const ToonStage3D: React.FC<{e: Show; cam: CamP; texts: Txt[]; rim: string; floor?: number; shadow?: number; children: React.ReactNode}> = ({e, cam, texts, rim, floor = 5, shadow = 7, children}) => (
	<Stage e={{...e, look: 'toon', toonBands: (e.toonBands as number[]) ?? [70, 160, 255], toonSat: (e.toonSat as number) ?? 1.1}} h={(e.h as number) ?? 1000} cam={cam} texts={texts}>
		<Lights rim={rim} size={shadow} />
		{floor > 0 ? <Floor color={rim} r={floor} /> : null}
		{children}
	</Stage>
);
