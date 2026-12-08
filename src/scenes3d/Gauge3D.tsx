import React, {useMemo} from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {clamp, useColors, useScene} from '../core';
import {Txt} from '../three3d';
import {Show} from '../types';
import {baseCam, cue, Cue, enter, fmt, pick, ToonStage3D} from './kit3d';

/*
 * gauge3d (07/12/2026): a 3D half-dial with coloured zones and a needle that swings to a REAL value
 * (percentages, heart rate, a threshold, a speed). make.py checks that the numbers are numbers and in range.
 *
 *   {k: "gauge3d", at, value, min? (0), max? (100), unit?, dec?, label?, needleAt? (word when it swings),
 *    values?: [{at, v}] (the needle moves again on later words), zones?: [{to, color?, label?}] (upper edge of
 *    each zone, ascending; default three thirds green / yellow / red), camMove, cam?}
 */

const R = 2.2; // arc radius
const CY = 1.9; // centre height

const ang = (v: number, min: number, max: number) => Math.PI * (1 - Math.max(0, Math.min(1, (v - min) / (max - min || 1))));

export const Gauge3D: React.FC<{e: Show}> = ({e}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const c = useColors();
	const {scene, lead, channel} = useScene();
	const f = cue(scene, lead, e.at as Cue, 0);
	const body = useMemo(() => {
		const s = new THREE.Shape();
		s.absarc(0, 0, R + 0.55, 0, Math.PI, false);
		s.lineTo(-(R + 0.55), -0.35);
		s.lineTo(R + 0.55, -0.35);
		s.closePath();
		return new THREE.ExtrudeGeometry(s, {depth: 0.32, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 2, curveSegments: 48});
	}, []);
	if (frame < f) return null;
	const t = frame - f;
	const min = (e.min as number) ?? 0;
	const max = (e.max as number) ?? 100;
	const span = max - min || 1;
	const zones = ((e.zones as {to: number; color?: string; label?: string}[]) ?? [
		{to: min + span / 3, color: '#3DDC97'},
		{to: min + (2 * span) / 3, color: '#FFC93C'},
		{to: max, color: '#FF4D4D'},
	]).slice(0, 6);
	// needle value: swings from min to `value` (springy overshoot), then to each later `values` key
	const nf = cue(scene, lead, e.needleAt as Cue, f + 14) - f;
	let v = min;
	const steps = [{f: nf, v: Number(e.value)}, ...((e.values as {at: Cue; v: number}[]) ?? []).map((k) => ({f: cue(scene, lead, k.at, f + 60) - f, v: Number(k.v)}))];
	let shown = min; // the number counts without the needle's overshoot (never shows a value above the real one)
	for (const s of steps) {
		const p = spring({frame: t - s.f, fps, config: {damping: 9, stiffness: 80, mass: 0.9}});
		const q = spring({frame: t - s.f, fps, config: {damping: 200}});
		v = v + (s.v - v) * p;
		shown = shown + (s.v - shown) * q;
	}
	const k = enter(t, fps);
	const end = scene.dur - (f - scene.from) - lead;
	const cam = baseCam(e, {target: [0, CY + 0.1, 0], dist: 10.8, yaw: 0, pitch: 10, fov: 36}, t, end);
	const a = ang(v, min, max);
	const dec = (e.dec as number) ?? 0;
	const active = zones.find((z) => shown <= z.to) ?? zones[zones.length - 1];
	const numCol = pick(active?.color, c, c.accent);
	const texts: Txt[] = [
		{text: `${fmt(shown, dec, channel.lang)}${(e.unit as string) ?? ''}`, pos: [0, CY - 1.6, 0.5], size: 118, color: numCol, opacity: interpolate(t - nf, [-6, 4], [0, 1], clamp)},
		{text: fmt(min, dec, channel.lang), pos: [-R, CY - 0.75, 0.5], size: 40, color: c.text, font: 'body', opacity: interpolate(t, [8, 18], [0, 1], clamp)},
		{text: fmt(max, dec, channel.lang), pos: [R, CY - 0.75, 0.5], size: 40, color: c.text, font: 'body', opacity: interpolate(t, [8, 18], [0, 1], clamp)},
	];
	if (e.label) texts.push({text: String(e.label), pos: [0, CY - 2.45, 0.5], size: 46, color: c.text, font: 'body', pill: true, opacity: interpolate(t, [10, 20], [0, 1], clamp)});
	let lo = min;
	const arcs = zones.map((z, i) => {
		const a0 = ang(z.to, min, max);
		const a1 = ang(lo, min, max);
		const mid = (a0 + a1) / 2;
		if (z.label) texts.push({text: z.label, pos: [Math.max(-2.3, Math.min(2.3, Math.cos(mid) * (R + 0.7))), CY + Math.sin(mid) * (R + 0.7) + 0.15, 0.3], size: 36, color: c.text, font: 'body', pill: true, opacity: interpolate(t, [14 + i * 4, 24 + i * 4], [0, 1], clamp)});
		lo = z.to;
		// each zone grows in along the arc
		const grow = interpolate(t, [i * 4, i * 4 + 14], [0.001, 1], clamp);
		return (
			<mesh key={i} rotation={[0, 0, a0 + (a1 - a0) * (1 - grow)]} castShadow>
				<torusGeometry args={[R, 0.26, 14, 64, Math.max(0.001, (a1 - a0) * grow - 0.025)]} />
				<meshStandardMaterial color={pick(z.color, c, '#7D86A8')} roughness={0.45} />
			</mesh>
		);
	});
	const ticks = Array.from({length: 11}).map((_, i) => {
		const ta = Math.PI * (1 - i / 10);
		return (
			<mesh key={i} position={[Math.cos(ta) * (R - 0.55), Math.sin(ta) * (R - 0.55), 0.05]} rotation={[0, 0, ta]} userData={{noLines: true}}>
				<boxGeometry args={[i % 5 === 0 ? 0.34 : 0.2, 0.06, 0.06]} />
				<meshStandardMaterial color="#E9ECF4" roughness={0.5} />
			</mesh>
		);
	});
	return (
		<ToonStage3D e={e} cam={cam} texts={texts} rim={c.accent} floor={4.5}>
			{/* leaned back a little so a top-down camMove still reads the dial */}
			<group scale={0.85 + 0.15 * k} position={[0, CY, 0]} rotation={[-0.16, 0, 0]}>
				<mesh geometry={body} position={[0, 0, -0.5]} castShadow receiveShadow>
					<meshStandardMaterial color="#262C45" roughness={0.6} />
				</mesh>
				{arcs}
				{ticks}
				{/* needle with a hub */}
				<group rotation={[0, 0, a - Math.PI / 2]} position={[0, 0, 0.25]}>
					<mesh position={[0, R * 0.42, 0]} castShadow>
						<boxGeometry args={[0.12, R * 0.84, 0.1]} />
						<meshStandardMaterial color="#F4F6FA" roughness={0.35} />
					</mesh>
					<mesh position={[0, R * 0.88, 0]} castShadow>
						<coneGeometry args={[0.12, 0.3, 12]} />
						<meshStandardMaterial color={c.accent} roughness={0.4} />
					</mesh>
				</group>
				<mesh position={[0, 0, 0.3]} rotation={[Math.PI / 2, 0, 0]} castShadow>
					<cylinderGeometry args={[0.3, 0.3, 0.2, 28]} />
					<meshStandardMaterial color={c.accent} roughness={0.35} />
				</mesh>
			</group>
			{/* small stand */}
			<mesh position={[0, (CY - 0.4) / 2, -0.4]} castShadow>
				<boxGeometry args={[0.5, CY - 0.4, 0.3]} />
				<meshStandardMaterial color="#3B4260" roughness={0.6} />
			</mesh>
		</ToonStage3D>
	);
};
