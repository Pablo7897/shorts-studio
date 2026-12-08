import React, {useEffect, useMemo} from 'react';
import {Easing, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {clamp, cueFrame, useColors, useScene} from './core';
import {CamP, Floor, Lights, Stage, Txt, V3} from './three3d';
import {Show} from './types';

/*
 * gta3d (04/12/2026): 3D element for the GTA channels only, lit with the `vice-neon` preset (warm key, cyan fill,
 * magenta rim). Everything original: no Rockstar images, logos or clips.
 *
 *   {k: "gta3d", mode: "timeline", points: [{date, label, at?}], at, y, h}
 *        a glowing path in perspective with milestones; the camera travels to each one at its cue
 *   {k: "gta3d", mode: "evidence", items: [{label, kind?: photo|note|doc|map, at?}], links?: [[0,1],...], outAt?, at, y, h}
 *        a 3D clue board with red strings; the camera zooms in to each clue at its cue (outAt: pull back)
 *   {k: "gta3d", mode: "scale-compare", items: [{label, value, color?, at?}], metric?: height|area, unit?, dec?, at, y, h}
 *        neon blocks whose height (sales, budgets) or area (map sizes) is proportional to the value
 *
 * Same rules as the other 3D elements (skills 3d-cinematography-lighting / 3d-camera-director): no useFrame, a pure
 * function of the frame; labels are HTML projected from 3D and fade out near the YouTube UI (Stage).
 */

const CYAN = '#22E5FF';
const MAGENTA = '#FF3DBB';
const D2R = Math.PI / 180;

const neonMat = (col: string, k: number) => <meshStandardMaterial color={col} emissive={col} emissiveIntensity={k} roughness={0.35} toneMapped={false} />;

/** box with a translucent body and glowing neon edges */
const NeonBox: React.FC<{w: number; h: number; d: number; col: string; glow: number; pos: V3}> = ({w, h, d, col, glow, pos}) => {
	const r = 0.035;
	const edges: {p: V3; s: V3}[] = [];
	for (const x of [-1, 1])
		for (const z of [-1, 1]) edges.push({p: [(x * w) / 2, h / 2, (z * d) / 2], s: [r, h, r]});
	for (const y of [0, 1])
		for (const z of [-1, 1]) edges.push({p: [0, y * h, (z * d) / 2], s: [w, r, r]});
	for (const y of [0, 1])
		for (const x of [-1, 1]) edges.push({p: [(x * w) / 2, y * h, 0], s: [r, r, d]});
	return (
		<group position={pos}>
			<mesh position={[0, h / 2, 0]} castShadow receiveShadow>
				<boxGeometry args={[w, h, d]} />
				<meshPhysicalMaterial color={col} emissive={col} emissiveIntensity={0.18 * glow} transparent opacity={0.42} roughness={0.15} clearcoat={1} depthWrite={false} />
			</mesh>
			{edges.map((e, i) => (
				<mesh key={i} position={e.p}>
					<boxGeometry args={e.s} />
					{neonMat(col, 1.2 + 1.3 * glow)}
				</mesh>
			))}
		</group>
	);
};

/* ------------------------------------------------------------------------------------------ timeline */
type Pt = {date?: string; label: string; at?: string | number};

const Timeline: React.FC<{e: Show; f: number}> = ({e, f}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const c = useColors();
	const {scene, lead} = useScene();
	const pts = ((e.points as Pt[]) ?? []).slice(0, 6);
	const n = Math.max(1, pts.length);
	const t = frame - f;
	const P = pts.map((_, i) => new THREE.Vector3((i % 2 ? 1 : -1) * 1.3, 0, -i * 5));
	const starts = pts.map((p, i) => (i === 0 ? f : cueFrame(scene, lead, p.at, f + 12 + i * 30)));
	const fi = starts.slice(1).reduce((a, s) => a + spring({frame: frame - s, fps, config: {damping: 18, stiffness: 80, mass: 1}}), 0);
	const curve = useMemo(() => (P.length > 1 ? new THREE.CatmullRomCurve3(P.map((p) => p.clone())) : null), [n]); // eslint-disable-line react-hooks/exhaustive-deps
	const tube = useMemo(() => (curve ? new THREE.TubeGeometry(curve, 200, 0.06, 10, false) : null), [curve]);
	useEffect(() => () => tube?.dispose(), [tube]);
	// draw the path up to just past the active milestone
	if (tube && tube.index) tube.setDrawRange(0, Math.floor(tube.index.count * Math.min(1, (fi + 0.6) / (n - 1))));
	const here = curve ? curve.getPoint(Math.min(1, fi / Math.max(1, n - 1))) : P[0] ?? new THREE.Vector3();
	const k = spring({frame: t - 2, fps, config: {damping: 16, stiffness: 150, mass: 0.8}});
	const end = Math.max(40, scene.dur - f - 10);
	const cam: CamP = {
		target: [here.x * 0.9, 1.1, here.z - 1.2],
		dist: interpolate(k, [0, 1], [12, 9.2]) * (1 + 0.006 * Math.sin(t / 22)),
		yaw: 20 + interpolate(t, [0, end], [-4, 4], {...clamp, easing: Easing.inOut(Easing.sin)}),
		pitch: 26,
		fov: interpolate(k, [0, 1], [42, 38]),
	};
	const active = Math.round(fi);
	const texts: Txt[] = [];
	const nodes = pts.map((p, i) => {
		// every milestone is there from the start (dim); the camera reaches each one at its cue
		const s = spring({frame: t - i * 5, fps, config: {damping: 12, stiffness: 120, mass: 0.7}});
		// milestones the camera has already passed fade out (they would fall on the subtitles)
		const behind = interpolate(P[i].z - here.z, [0.8, 2.6], [1, 0], clamp);
		const state = i === active ? 2 : i < active ? 1 : 0;
		const pulse = state === 2 ? 0.75 + 0.25 * Math.sin(t / 5) : 1;
		const op = (state === 2 ? 1 : state === 1 ? 0.7 : 0.55) * behind;
		if (p.date) texts.push({text: p.date, pos: [P[i].x, 2.15, P[i].z], size: state === 2 ? 92 : 64, color: state === 2 ? MAGENTA : '#FFFFFF', opacity: op * s});
		texts.push({text: p.label, pos: [P[i].x, 1.55, P[i].z], size: state === 2 ? 42 : 34, color: c.text, font: 'body', opacity: op * s});
		const col = state === 2 ? MAGENTA : state === 1 ? CYAN : '#5A5E8A';
		return (
			<group key={i} position={P[i].toArray() as V3} scale={[s, s, s]}>
				<mesh position={[0, 0.04, 0]} receiveShadow>
					<cylinderGeometry args={[0.62, 0.62, 0.08, 48]} />
					<meshStandardMaterial color="#1A1230" roughness={0.4} metalness={0.3} />
				</mesh>
				<mesh position={[0, 0.09, 0]}>
					<torusGeometry args={[0.62, 0.035, 10, 64]} />
					{neonMat(col, 1.6 * pulse)}
				</mesh>
				<mesh position={[0, 0.55, 0]}>
					<cylinderGeometry args={[0.03, 0.03, 0.9, 12]} />
					{neonMat(col, 1.2)}
				</mesh>
				<mesh position={[0, 1.08, 0]} castShadow>
					<sphereGeometry args={[state === 2 ? 0.24 : 0.18, 32, 24]} />
					{neonMat(col, 2.2 * pulse)}
				</mesh>
			</group>
		);
	});
	return (
		<Stage e={e} h={(e.h as number) ?? 1000} cam={cam} texts={texts}>
			<fog attach="fog" args={['#140A26', 12, 30]} />
			<Lights rim={MAGENTA} preset="vice-neon" size={10} />
			<gridHelper args={[60, 60, MAGENTA, '#3A1A5E']} position={[0, 0.001, -10]} />
			{tube ? (
				<mesh geometry={tube} position={[0, 0.12, 0]}>
					{neonMat(CYAN, 1.8)}
				</mesh>
			) : null}
			{nodes}
		</Stage>
	);
};

/* ------------------------------------------------------------------------------------------ evidence */
type Clue = {label: string; kind?: 'photo' | 'note' | 'doc' | 'map'; at?: string | number};
const SLOTS: [number, number][] = [[-2.2, 1.6], [1.9, 1.9], [-0.2, 0.2], [2.3, -0.6], [-2.3, -1.2], [0.5, -1.9]];

const clueTex = (kind: string, seed: number) => {
	const cv = document.createElement('canvas');
	cv.width = 384;
	cv.height = 288;
	const x = cv.getContext('2d')!;
	const r = (a: number) => ((Math.sin(seed * 12.9898 + a * 78.233) * 43758.5453) % 1 + 1) % 1;
	if (kind === 'note') {
		x.fillStyle = '#FFE27A';
		x.fillRect(0, 0, 384, 288);
		x.fillStyle = 'rgba(42,26,34,0.45)';
		for (let i = 0; i < 5; i++) x.fillRect(36, 50 + i * 44, 300 - r(i) * 120, 14);
	} else if (kind === 'doc') {
		x.fillStyle = '#F2EDE2';
		x.fillRect(0, 0, 384, 288);
		x.fillStyle = 'rgba(42,26,34,0.4)';
		for (let i = 0; i < 7; i++) x.fillRect(30, 34 + i * 32, 320 - r(i) * 140, 10);
		x.strokeStyle = '#D7263D';
		x.lineWidth = 10;
		x.strokeRect(220, 170, 130, 80);
		x.fillStyle = '#D7263D';
		x.font = 'bold 40px Arial';
		x.fillText('???', 245, 225);
	} else if (kind === 'map') {
		x.fillStyle = '#2A4E7A';
		x.fillRect(0, 0, 384, 288);
		x.fillStyle = '#5FBF8E';
		x.beginPath();
		x.moveTo(60, 40);
		x.bezierCurveTo(220, 20, 300, 120, 250, 250);
		x.bezierCurveTo(200, 280, 90, 200, 60, 40);
		x.fill();
		x.strokeStyle = '#D7263D';
		x.lineWidth = 12;
		x.beginPath();
		x.moveTo(170, 110);
		x.lineTo(220, 160);
		x.moveTo(220, 110);
		x.lineTo(170, 160);
		x.stroke();
	} else {
		const g = x.createLinearGradient(0, 0, 0, 288);
		g.addColorStop(0, '#3A2A6E');
		g.addColorStop(1, '#C2367E');
		x.fillStyle = '#F2EDE2';
		x.fillRect(0, 0, 384, 288);
		x.fillStyle = g;
		x.fillRect(18, 18, 348, 220);
		x.fillStyle = '#14102A';
		x.beginPath();
		x.arc(192, 140, 46, 0, Math.PI * 2);
		x.fill();
		x.fillRect(120, 186, 144, 60);
	}
	const t = new THREE.CanvasTexture(cv);
	t.colorSpace = THREE.SRGBColorSpace;
	t.anisotropy = 8;
	return t;
};

const corkTex = () => {
	const cv = document.createElement('canvas');
	cv.width = cv.height = 512;
	const x = cv.getContext('2d')!;
	x.fillStyle = '#A97E52';
	x.fillRect(0, 0, 512, 512);
	for (let i = 0; i < 2600; i++) {
		x.fillStyle = i % 3 ? 'rgba(90,60,35,0.35)' : 'rgba(220,180,130,0.3)';
		x.fillRect((i * 197) % 512, (i * 331) % 512, 3, 3);
	}
	const t = new THREE.CanvasTexture(cv);
	t.colorSpace = THREE.SRGBColorSpace;
	return t;
};

const Evidence: React.FC<{e: Show; f: number}> = ({e, f}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const c = useColors();
	const {scene, lead} = useScene();
	const items = ((e.items as Clue[]) ?? []).slice(0, 6);
	const kinds = items.map((it, i) => it.kind ?? (['photo', 'note', 'doc', 'map'] as const)[i % 4]);
	const texs = useMemo(() => kinds.map((k, i) => clueTex(k, i + 1)), [kinds.join(',')]); // eslint-disable-line react-hooks/exhaustive-deps
	const cork = useMemo(corkTex, []);
	useEffect(() => () => [...texs, cork].forEach((x) => x.dispose()), [texs, cork]);
	const t = frame - f;
	const BY = 2.4; // board centre height
	const pos = items.map((_, i) => new THREE.Vector3(SLOTS[i][0], BY + SLOTS[i][1], 0.06));
	const ats = items.map((it, i) => cueFrame(scene, lead, it.at, f + 14 + i * 32));
	const s = ats.map((a) => spring({frame: frame - a, fps, config: {damping: 18, stiffness: 90, mass: 1}}));
	// the clues are pinned from the start (staggered); each cue only drives the camera
	const appear = items.map((_, i) => spring({frame: t - 2 - i * 6, fps, config: {damping: 13, stiffness: 130, mass: 0.7}}));
	// camera: wide board -> each clue in turn (with a small pull-back between hops) -> optional pull back at outAt
	const wide = new THREE.Vector3(0, BY, 0);
	let target = wide.clone();
	s.forEach((v, i) => (target = target.lerp(pos[i], v)));
	const out = e.outAt ? spring({frame: frame - cueFrame(scene, lead, e.outAt as string, 0), fps, config: {damping: 18, stiffness: 80}}) : 0;
	target.lerp(wide, out);
	const hop = s.slice(1).reduce((a, v) => a + 4 * v * (1 - v), 0);
	const zoom = interpolate((s[0] ?? 0) * (1 - out), [0, 1], [11.5, 4.4]) + hop * 1.4;
	const k = spring({frame: t - 2, fps, config: {damping: 16, stiffness: 150, mass: 0.8}});
	const focusIdx = s.reduce((a, v, i) => (v > 0.5 ? i : a), -1);
	const cam: CamP = {
		target: target.toArray() as V3,
		dist: interpolate(k, [0, 1], [zoom * 1.25, zoom]) * (1 + 0.006 * Math.sin(t / 22)),
		yaw: (focusIdx % 2 ? -9 : 9) * (1 - out) + Math.sin(t / 40) * 3,
		pitch: 5,
		fov: 34,
	};
	const links: [number, number][] = (e.links as [number, number][]) ?? items.slice(1).map((_, i) => [i, i + 1] as [number, number]);
	const texts: Txt[] = items.map((it, i) => {
		const on = i === focusIdx && out < 0.5;
		return {text: it.label, pos: [pos[i].x, pos[i].y - 0.78, 0.1], size: on ? 62 : 38, color: on ? CYAN : '#FFFFFF', font: on ? 'title' : 'body', opacity: appear[i]};
	});
	const pulse = 0.6 + 0.4 * Math.sin(t / 6);
	return (
		<Stage e={e} h={(e.h as number) ?? 1000} cam={cam} texts={texts}>
			<Lights rim={MAGENTA} preset="vice-neon" size={6} keyPos={[3, 6, 8]} />
			{/* board with frame */}
			<mesh position={[0, BY, -0.05]} receiveShadow>
				<boxGeometry args={[7.6, 6.2, 0.1]} />
				<meshStandardMaterial map={cork} roughness={0.92} />
			</mesh>
			<mesh position={[0, BY, -0.12]}>
				<boxGeometry args={[7.95, 6.55, 0.08]} />
				<meshStandardMaterial color="#3A2416" roughness={0.6} />
			</mesh>
			<mesh position={[0, BY - 3.4, -0.1]}>
				<boxGeometry args={[7.95, 0.06, 0.12]} />
				{neonMat(MAGENTA, 1.5)}
			</mesh>
			{items.map((_, i) => {
				const a = appear[i];
				const rot = ((i * 37) % 9) - 4;
				return (
					<group key={i} position={[pos[i].x, pos[i].y, pos[i].z + (1 - a) * 1.2]} rotation={[0, 0, rot * D2R]} scale={[a, a, a]}>
						<mesh castShadow>
							<boxGeometry args={[1.5, 1.12, 0.02]} />
							<meshStandardMaterial attach="material-0" color="#E8E2D6" />
							<meshStandardMaterial attach="material-1" color="#E8E2D6" />
							<meshStandardMaterial attach="material-2" color="#E8E2D6" />
							<meshStandardMaterial attach="material-3" color="#E8E2D6" />
							<meshStandardMaterial attach="material-4" map={texs[i]} roughness={0.55} />
							<meshStandardMaterial attach="material-5" color="#E8E2D6" />
						</mesh>
						<mesh position={[0, 0.46, 0.06]} castShadow>
							<sphereGeometry args={[0.075, 20, 16]} />
							<meshStandardMaterial color={i === focusIdx ? MAGENTA : '#D7263D'} emissive={i === focusIdx ? MAGENTA : '#000000'} emissiveIntensity={0.8} roughness={0.3} />
						</mesh>
					</group>
				);
			})}
			{links.map(([a, b], i) => {
				if (!pos[a] || !pos[b]) return null;
				const v = Math.min(appear[a], appear[b]);
				if (v < 0.05) return null;
				const A = pos[a].clone().add(new THREE.Vector3(0, 0.46, 0.1));
				const B = pos[b].clone().add(new THREE.Vector3(0, 0.46, 0.1));
				const M = A.clone().lerp(B, 0.5).add(new THREE.Vector3(0, -0.28, 0.05));
				const Bv = A.clone().lerp(B, v);
				const Mv = A.clone().lerp(M, v);
				return <StringTube key={i} pts={[A, Mv, Bv]} glow={pulse} />;
			})}
		</Stage>
	);
};

const StringTube: React.FC<{pts: THREE.Vector3[]; glow: number}> = ({pts, glow}) => {
	const geo = useMemo(() => new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(pts[0], pts[1], pts[2]), 24, 0.022, 8, false), [pts[0].x, pts[1].x, pts[1].y, pts[2].x, pts[2].y]); // eslint-disable-line react-hooks/exhaustive-deps
	useEffect(() => () => geo.dispose(), [geo]);
	return (
		<mesh geometry={geo} castShadow>
			<meshStandardMaterial color="#D7263D" emissive="#FF2A3A" emissiveIntensity={0.35 + 0.5 * glow} roughness={0.5} />
		</mesh>
	);
};

/* ------------------------------------------------------------------------------------------ scale-compare */
type Item = {label: string; value: number; color?: string; at?: string | number};

const fmt = (v: number, dec: number, lang: string) => {
	const s = v.toLocaleString(lang === 'es' ? 'es-ES' : 'en-US', {minimumFractionDigits: dec, maximumFractionDigits: dec});
	return s;
};

const ScaleCompare: React.FC<{e: Show; f: number}> = ({e, f}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const {scene, lead, channel} = useScene();
	const items = ((e.items as Item[]) ?? []).slice(0, 4);
	const max = Math.max(...items.map((i) => i.value), 1e-9);
	const area = e.metric === 'area';
	const t = frame - f;
	const texts: Txt[] = [];
	// layout: columns (height) or flat squares side by side (area)
	const sizes = items.map((it) => (area ? 3.0 * Math.sqrt(it.value / max) : 1.3));
	const gap = area ? 1.0 : 0.65;
	const total = sizes.reduce((a, b) => a + b, 0) + gap * (items.length - 1);
	let cursor = -total / 2;
	const blocks = items.map((it, i) => {
		const at = cueFrame(scene, lead, it.at, f + 6 + i * 10);
		const g = spring({frame: frame - at, fps, config: {damping: 14, stiffness: 100, mass: 0.9}});
		const w = sizes[i];
		const x = cursor + w / 2;
		cursor += w + gap;
		const h = area ? 0.22 : Math.max(0.04, 4.4 * (it.value / max) * g);
		const top = it.value === max;
		const col = it.color ?? (top ? MAGENTA : CYAN);
		const sc = area ? Math.max(0.02, g) : 1;
		if (frame >= at) {
			texts.push({text: `${fmt(it.value * Math.min(1, g), (e.dec as number) ?? 0, channel.lang)}${(e.unit as string) ?? ''}`, pos: [x, (area ? 0.5 : h + 1.05), area ? -w / 2 * sc : 0], size: top ? 88 : 70, color: top ? MAGENTA : '#FFFFFF', opacity: interpolate(frame - at, [0, 8], [0, 1], clamp)});
			texts.push({text: it.label, pos: area ? [x, 0, (w / 2) * sc + 0.45] : [x, h + 0.45, 0], size: 38, color: '#FFFFFF', font: 'body', opacity: interpolate(frame - at, [4, 14], [0, 1], clamp)});
		}
		return <NeonBox key={i} w={w * sc} h={h} d={area ? w * sc : 1.3} col={col} glow={top ? 1 : 0.55} pos={[x, 0, 0]} />;
	});
	const k = spring({frame: t - 2, fps, config: {damping: 16, stiffness: 150, mass: 0.8}});
	const end = Math.max(40, scene.dur - f - 10);
	const base = area ? Math.max(10, total * 2.05) : Math.max(12, total * 2.3);
	const cam: CamP = {
		target: [0, area ? 0.3 : 2.1, 0],
		dist: interpolate(k, [0, 1], [base * 1.3, base]) * (1 + 0.006 * Math.sin(t / 22)),
		yaw: interpolate(t, [0, end], area ? [-7, 7] : [-12, 12], {...clamp, easing: Easing.inOut(Easing.sin)}),
		pitch: area ? 42 : 20,
		fov: interpolate(k, [0, 1], [36, 32]),
	};
	return (
		<Stage e={e} h={(e.h as number) ?? 1000} cam={cam} texts={texts}>
			<Lights rim={MAGENTA} preset="vice-neon" size={8} />
			<Floor color={MAGENTA} r={Math.max(5, total * 0.75)} />
			<gridHelper args={[24, 24, '#5A2A8A', '#2A1A4E']} position={[0, 0.002, 0]} />
			{blocks}
		</Stage>
	);
};

/* ------------------------------------------------------------------------------------------ entry */
export const GTA3D_MODES = ['timeline', 'evidence', 'scale-compare'] as const;

export const Gta3D: React.FC<{e: Show}> = ({e}) => {
	const frame = useCurrentFrame();
	const {scene, lead} = useScene();
	const f = cueFrame(scene, lead, e.at, 0);
	if (frame < f) return null;
	if (e.mode === 'evidence') return <Evidence e={e} f={f} />;
	if (e.mode === 'scale-compare') return <ScaleCompare e={e} f={f} />;
	return <Timeline e={e} f={f} />;
};
