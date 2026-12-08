import React from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {clamp, useColors, useScene} from '../core';
import {Txt, V3} from '../three3d';
import {Show} from '../types';
import {baseCam, cue, Cue, enter, fmt, pick, ToonStage3D} from './kit3d';

/*
 * scale3d (07/12/2026): a two-pan balance that tips according to REAL values (make.py checks they are numbers).
 *
 *   {k: "scale3d", at, left: {label, value, color?}, right: {label, value, color?}, unit?, dec?,
 *    tiltAt? (word when it tips; default: shortly after `at`), maxTilt? (deg, 16), weights? (true: stacked blocks
 *    on each pan, as many as the value relative to the other side), camMove, cam?}
 *
 * The heavier side goes down: angle = (right − left) / max(left, right) × maxTilt, with a springy settle.
 */

const BEAM = 2.0; // half length of the beam
const TOP = 3.1; // pivot height
const DROP = 1.25; // string length

type Side = {label?: string; value: number; color?: string};

const Pan: React.FC<{x: number; y: number; col: string; n: number; drop: number}> = ({x, y, col, n, drop}) => (
	<group position={[x, y, 0]}>
		{/* three strings from the beam end to the pan rim */}
		{[0, 1, 2].map((i) => {
			const a = (i / 3) * Math.PI * 2;
			const rx = Math.cos(a) * 0.72, rz = Math.sin(a) * 0.72;
			const len = Math.hypot(rx, DROP, rz);
			return (
				<mesh key={i} position={[rx / 2, -DROP / 2, rz / 2]} rotation={[-Math.atan2(rz, DROP), 0, Math.atan2(rx, DROP)]} userData={{noLines: true}}>
					<cylinderGeometry args={[0.025, 0.025, len, 6]} />
					<meshStandardMaterial color="#D9DCE6" roughness={0.5} />
				</mesh>
			);
		})}
		<mesh position={[0, -DROP, 0]} castShadow receiveShadow>
			<cylinderGeometry args={[0.95, 0.8, 0.14, 40]} />
			<meshStandardMaterial color="#E9ECF4" roughness={0.35} metalness={0.2} />
		</mesh>
		{/* weights: stacked blocks that drop in one by one */}
		{Array.from({length: n}).map((_, i) => (
			<mesh key={i} position={[((i % 2) - 0.5) * 0.5, -DROP + 0.2 + Math.floor(i / 2) * 0.34 + (1 - drop) * (1.2 + i * 0.2), (i % 2 ? 0.12 : -0.12)]} castShadow>
				<boxGeometry args={[0.44, 0.32, 0.44]} />
				<meshStandardMaterial color={col} roughness={0.5} />
			</mesh>
		))}
	</group>
);

export const Scale3D: React.FC<{e: Show}> = ({e}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const c = useColors();
	const {scene, lead, channel} = useScene();
	const f = cue(scene, lead, e.at as Cue, 0);
	if (frame < f) return null;
	const t = frame - f;
	const L = (e.left ?? {value: 1}) as Side;
	const R = (e.right ?? {value: 1}) as Side;
	const lv = Number(L.value) || 0, rv = Number(R.value) || 0;
	const big = Math.max(lv, rv) || 1;
	const max = (e.maxTilt as number) ?? 16;
	const target = Math.max(-1, Math.min(1, (rv - lv) / big)) * max;
	const tf = cue(scene, lead, e.tiltAt as Cue, f + 24) - f;
	const tip = spring({frame: t - tf, fps, config: {damping: 7, stiffness: 70, mass: 1}});
	// before tipping it rocks gently around level
	const rock = (1 - Math.min(1, tip)) * Math.sin(t / 9) * 2.2;
	const ang = ((target * tip + rock) * Math.PI) / 180;
	const k = enter(t, fps);
	const drop = spring({frame: t - 6, fps, config: {damping: 12, stiffness: 110}});
	const nOf = (v: number) => (e.weights === false ? 0 : Math.max(1, Math.round((v / big) * 6)));
	// beam ends (the beam turns around the pivot; heavier side, negative angle → right end down)
	const ex = BEAM * Math.cos(ang), ey = BEAM * Math.sin(ang);
	const lp: V3 = [-ex, TOP + ey, 0];
	const rp: V3 = [ex, TOP - ey, 0];
	const lc = pick(L.color, c, c.accent2);
	const rc = pick(R.color, c, c.accent);
	const end = scene.dur - (f - scene.from) - lead;
	const cam = baseCam(e, {target: [0, 2.1, 0], dist: 13.2, yaw: 0, pitch: 12, fov: 36}, t, end);
	const dec = (e.dec as number) ?? 0;
	const unit = (e.unit as string) ?? '';
	const count = interpolate(t, [8, 34], [0, 1], clamp);
	const texts: Txt[] = [
		{text: `${fmt(lv * count, dec, channel.lang)}${unit}`, pos: [lp[0], lp[1] - DROP + 1.9, 0], size: 84, color: lc},
		{text: `${fmt(rv * count, dec, channel.lang)}${unit}`, pos: [rp[0], rp[1] - DROP + 1.9, 0], size: 84, color: rc},
	];
	if (L.label) texts.push({text: L.label, pos: [lp[0], lp[1] - DROP - 0.55, 0.9], size: 42, color: c.text, font: 'body', pill: true, opacity: interpolate(t, [10, 20], [0, 1], clamp)});
	if (R.label) texts.push({text: R.label, pos: [rp[0], rp[1] - DROP - 0.55, 0.9], size: 42, color: c.text, font: 'body', pill: true, opacity: interpolate(t, [10, 20], [0, 1], clamp)});
	return (
		<ToonStage3D e={e} cam={cam} texts={texts} rim={c.accent}>
			<group scale={0.85 + 0.15 * k}>
				{/* base and post */}
				<mesh position={[0, 0.12, 0]} castShadow receiveShadow>
					<cylinderGeometry args={[1.1, 1.3, 0.24, 40]} />
					<meshStandardMaterial color="#3B4260" roughness={0.55} />
				</mesh>
				<mesh position={[0, TOP / 2, 0]} castShadow>
					<cylinderGeometry args={[0.13, 0.17, TOP, 16]} />
					<meshStandardMaterial color="#C9CEDF" roughness={0.3} metalness={0.5} />
				</mesh>
				{/* beam (turns around the pivot) */}
				<group position={[0, TOP, 0]} rotation={[0, 0, -ang]}>
					<mesh castShadow>
						<boxGeometry args={[BEAM * 2 + 0.2, 0.16, 0.22]} />
						<meshStandardMaterial color="#E3E6EF" roughness={0.3} metalness={0.4} />
					</mesh>
					{/* pointer that shows the tilt against the post */}
					<mesh position={[0, 0.55, 0]} castShadow>
						<coneGeometry args={[0.12, 0.8, 12]} />
						<meshStandardMaterial color={c.accent} roughness={0.4} />
					</mesh>
				</group>
				<mesh position={[0, TOP, 0]} castShadow>
					<sphereGeometry args={[0.22, 20, 14]} />
					<meshStandardMaterial color={c.accent} roughness={0.35} />
				</mesh>
				{/* pans hang straight down from the beam ends */}
				<Pan x={lp[0]} y={lp[1]} col={lc} n={nOf(lv)} drop={drop} />
				<Pan x={rp[0]} y={rp[1]} col={rc} n={nOf(rv)} drop={drop} />
			</group>
		</ToonStage3D>
	);
};
