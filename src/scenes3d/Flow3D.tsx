import React, {useMemo} from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {clamp, useColors, useScene} from '../core';
import {Txt, V3} from '../three3d';
import {Show} from '../types';
import {baseCam, cue, Cue, enter, pick, ToonStage3D} from './kit3d';

/*
 * flow3d (07/12/2026): particles that travel along a duct — blood in a vessel, energy in a cable, a current,
 * money moving between two places.
 *
 *   {k: "flow3d", at, path?: "pipe" | "rise" | "loop" | "zigzag", points?: [[x,y,z], ...] (own route, 3+ points),
 *    particle?: "sphere" | "cell" | "coin" | "spark", count? (8–40, 18), speed? (laps per second, 0.12),
 *    speeds?: [{at, v}] (speed change on a word, e.g. "se duplica"), color?, tube? (true: translucent duct),
 *    from?: text at the start, to?: text at the end, label?: big text over the middle, labelAt?,
 *    labels?: [{text, u (0–1 along the route), at?, dy?}], camMove, cam?}
 *
 * Each particle has a short trail of 3 fading copies behind it (what drei's <Trail> would draw, but frame-exact).
 */

export const FLOW_PATHS: Record<string, {pts: V3[]; closed: boolean}> = {
	pipe: {pts: [[-3.2, 0.7, 0.2], [-1.7, 1.7, -0.2], [0, 1.0, 0.3], [1.7, 1.9, -0.2], [3.2, 1.1, 0.2]], closed: false},
	rise: {pts: [[-2.7, 0.4, 0.8], [-1.4, 0.9, 0], [-0.1, 1.7, -0.6], [1.2, 2.7, 0], [2.6, 3.6, 0.6]], closed: false},
	zigzag: {pts: [[-3, 0.6, 0], [-1.8, 2.4, 0], [-0.6, 0.6, 0], [0.6, 2.4, 0], [1.8, 0.6, 0], [3, 2.4, 0]], closed: false},
	loop: {pts: [[0, 0.6, 2.2], [2.4, 1.3, 0.6], [1.8, 2.4, -1.6], [-1.0, 2.6, -1.8], [-2.5, 1.5, 0.2]], closed: true},
};
export const FLOW_PARTICLES = ['sphere', 'cell', 'coin', 'spark'];

const Particle: React.FC<{kind: string; col: string; s: number; op: number; dir: THREE.Vector3}> = ({kind, col, s, op, dir}) => {
	const ghost = op < 0.99;
	const mat = <meshStandardMaterial color={col} roughness={0.45} emissive={kind === 'spark' ? col : '#000000'} emissiveIntensity={kind === 'spark' ? 0.9 : 0} transparent={ghost} opacity={op} depthWrite={!ghost} />;
	// cells and coins face along the route
	const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
	if (kind === 'cell')
		return (
			<mesh quaternion={q} scale={[s, s * 0.42, s]} castShadow={!ghost}>
				<sphereGeometry args={[0.26, 18, 12]} />
				{mat}
			</mesh>
		);
	if (kind === 'coin')
		return (
			<mesh quaternion={q} scale={s} castShadow={!ghost}>
				<cylinderGeometry args={[0.24, 0.24, 0.07, 24]} />
				{mat}
			</mesh>
		);
	return (
		<mesh scale={s * (kind === 'spark' ? 0.75 : 1)} castShadow={!ghost && kind !== 'spark'}>
			<sphereGeometry args={[0.2, 18, 14]} />
			{mat}
		</mesh>
	);
};

export const Flow3D: React.FC<{e: Show}> = ({e}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const c = useColors();
	const {scene, lead} = useScene();
	const f = cue(scene, lead, e.at as Cue, 0);
	const route = useMemo(() => {
		const own = Array.isArray(e.points) && (e.points as V3[]).length >= 3 ? {pts: e.points as V3[], closed: !!e.closed} : FLOW_PATHS[(e.path as string) ?? 'pipe'] ?? FLOW_PATHS.pipe;
		return {curve: new THREE.CatmullRomCurve3(route3(own.pts), own.closed, 'catmullrom', 0.5), closed: own.closed};
	}, [e.points, e.path, e.closed]);
	const tube = useMemo(() => new THREE.TubeGeometry(route.curve, 140, 0.42, 20, route.closed), [route]);
	if (frame < f) return null;
	const t = frame - f;
	const kind = FLOW_PARTICLES.includes(e.particle as string) ? (e.particle as string) : 'sphere';
	const col = pick(e.color, c, kind === 'cell' ? '#E0383E' : kind === 'coin' ? '#F4C430' : c.accent);
	const n = Math.max(8, Math.min(40, (e.count as number) ?? 18));
	// distance travelled = integral of the (keyframed, eased) speed, so a speed change never makes particles jump
	const v0 = (e.speed as number) ?? 0.12;
	const keys = ((e.speeds as {at: Cue; v: number}[]) ?? []).map((k) => ({f: cue(scene, lead, k.at, f) - f, v: k.v}));
	const speedAt = (x: number) => {
		let v = v0;
		for (const k of keys) v = interpolate(x, [k.f, k.f + 18], [v, k.v], clamp);
		return v;
	};
	let travel = 0;
	for (let x = 0; x < t; x++) travel += speedAt(x) / fps;
	const k = enter(t, fps);
	const end = scene.dur - (f - scene.from) - lead;
	const cam = baseCam(e, {target: [0, 1.6, 0], dist: 13.6, yaw: 8, pitch: 16, fov: 36}, t, end);
	const texts: Txt[] = [];
	const at = (u: number, dy = 0.95): V3 => {
		const p = route.curve.getPointAt(Math.min(1, Math.max(0, u)));
		return [p.x, p.y + dy, p.z];
	};
	if (e.from) texts.push({text: String(e.from), pos: at(0, 0.85), size: 46, color: c.text, font: 'body', pill: true, opacity: interpolate(t, [6, 16], [0, 1], clamp)});
	if (e.to) texts.push({text: String(e.to), pos: at(1, 0.85), size: 46, color: c.text, font: 'body', pill: true, opacity: interpolate(t, [12, 22], [0, 1], clamp)});
	if (e.label) {
		const lf = cue(scene, lead, e.labelAt as Cue, f + 14) - f;
		const s = spring({frame: t - lf, fps, config: {damping: 13, stiffness: 140}});
		texts.push({text: String(e.label), pos: at(0.5, 1.6), size: 92, color: c.accent2, opacity: Math.min(1, s * 1.4)});
	}
	for (const l of (e.labels as {text: string; u?: number; at?: Cue; dy?: number}[]) ?? []) {
		const lf = cue(scene, lead, l.at, f + 10) - f;
		texts.push({text: l.text, pos: at(l.u ?? 0.5, l.dy ?? 1.1), size: 56, color: c.text, font: 'body', pill: true, opacity: interpolate(t - lf, [0, 9], [0, 1], clamp)});
	}
	const parts: React.ReactNode[] = [];
	for (let i = 0; i < n; i++) {
		// staggered entrance: the duct fills from the start in the first second
		const born = interpolate(t, [i * (24 / n), i * (24 / n) + 10], [0, 1], clamp);
		if (born <= 0) continue;
		const u0 = i / n + travel;
		for (let g = 0; g < 4; g++) {
			let u = u0 - g * 0.012;
			u = route.closed ? ((u % 1) + 1) % 1 : ((u % 1) + 1) % 1;
			// open routes: fade in at the start and out at the end of the duct
			const edge = route.closed ? 1 : interpolate(u, [0, 0.05, 0.93, 1], [0, 1, 1, 0], clamp);
			const p = route.curve.getPointAt(u);
			const d = route.curve.getTangentAt(u);
			const bob = Math.sin(t / 7 + i * 1.7) * 0.06;
			const op = g === 0 ? 1 : 0.45 - g * 0.12;
			parts.push(
				<group key={`${i}-${g}`} position={[p.x, p.y + bob, p.z]}>
					<Particle kind={kind} col={col} s={born * edge * (1 - g * 0.22)} op={op * Math.min(1, edge * 2)} dir={d} />
				</group>,
			);
		}
	}
	const glass = pick(e.tubeColor, c, '#BFD7FF');
	return (
		<ToonStage3D e={e} cam={cam} texts={texts} rim={c.accent}>
			<group scale={0.85 + 0.15 * k}>
				{e.tube === false ? null : (
					<mesh geometry={tube} userData={{noHull: true}}>
						<meshStandardMaterial color={glass} transparent opacity={0.28} roughness={0.2} depthWrite={false} side={THREE.DoubleSide} />
					</mesh>
				)}
				{parts}
				{/* sparkles around the duct (frame-exact twinkle) for energy flows */}
				{kind === 'spark'
					? Array.from({length: 14}).map((_, i) => {
							const u = (i * 0.071 + 0.03) % 1;
							const p = route.curve.getPointAt(u);
							const tw = 0.5 + 0.5 * Math.sin(t / 5 + i * 2.3);
							return (
								<mesh key={`s${i}`} position={[p.x + Math.sin(i * 3.1) * 0.7, p.y + Math.cos(i * 1.7) * 0.6, p.z + Math.sin(i) * 0.5]} scale={0.05 + 0.05 * tw}>
									<sphereGeometry args={[1, 8, 6]} />
									<meshBasicMaterial color={c.accent2} transparent opacity={0.4 + 0.5 * tw} />
								</mesh>
							);
						})
					: null}
			</group>
		</ToonStage3D>
	);
};

const route3 = (pts: V3[]) => pts.map((p) => new THREE.Vector3(...p));
