import React, {useMemo} from 'react';
import {Audio, Easing, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {clamp, cueFrame, useColors, useScene} from '../core';
import {CamP, project, Stage, Txt, V3} from '../three3d';
import {Show} from '../types';
import {storyTex} from './storyTextures';
import {ModelGlb, useGlbReady} from './StoryModel';
import {StorySet} from './StorySets';
import {ESCENARIO_ATMOS, ESCENARIO_SURFACE, planoCam} from './storyV2';

/*
 * story3d (05/12/2026): modular cel-shaded 3D kit for the micro-story channels (stories-es / stories-en).
 * The whole scene is a ToonStage (Stage with look "toon", forced): flat tones, black outlines, 3-point light.
 * Everything is a pure function of the frame (spring / interpolate, never useFrame).
 *
 *   {k: "story3d", at, y?, h?, ground?: "floor" | "water" | "none", groundY?,
 *    cam: [{at?, target?, dist?, yaw?, pitch?, fov?, dur?}],   camera keyframes (each one eases from the previous);
 *                                                              plus a slow constant orbit (`orbit` deg/s, 2.5)
 *    objs: [{type, pos?, move?: [{at, v: [x,y,z]}], rot?, rots?: [{at, v}], tilt?, tilts?: [{at, v}] (deg, leans sideways
 *            around the base: + leans towards -x), scale?, at?, out?, ...}],
 *    labels: [{text, pos, at?, out?, size?, color?: "accent" | "accent2" | "text" | "#hex", font?: "title" | "body",
 *              pill? (true)}],                                 dark rounded badge behind the text (05/12)
 *    atmosphere?: "day-sky" | "sunset-warm" | "night-sky" | "lab-clean" | "studio-dark" | [{at?, v, dur?}]   (v2, 05/12; `sky` is
 *                                                              the older name and also accepts day/warm/cold/sunset/night)
 *    sky?: "night" | "day" | "warm" | "cold" | "sunset" | [{at?, v: preset, dur?}],
 *                                                              background, fog, floor and light colours (05/12); default
 *                                                              "day" when the scene has a `sun`, otherwise "night"
 *    sfx?: [{at, kind: "whoosh" | "boom" | "tick" | "pop", vol?}],  quiet sound effects under the voice (05/12);
 *                                                              every camera key with `at` also gets a soft whoosh
 *                                                              (camSfx: false turns it off)}
 *
 * v2 (08/12/2026): escenario: exterior | interior | blueprint | macro (StorySets.tsx; sets the default atmosphere and floor),
 *   plano: general | detalle | contrapicado | travelling (storyV2.ts, laid over `cam`), despiece: [{at, v: 0..1}]
 *   (blueprint idea: the pieces lift apart like a model kit; people stay on the floor).
 *
 * Object types:
 *   person   capsule figure: color, face (happy | surprised | worried | focused), faces [{at, face}],
 *            pose (idle | point | raise | think | shrug | hold | cheer, and v2: neutral | pensando | sorprendido |
 *            senalando | caminando), poses [{at, pose}],
 *            gear: none | helmet (engineer) | coat (lab coat) | pilot; or v2 rol: ingeniero | cientifico | piloto | civil
 *            (gear + accessories: hi-vis vest, glasses, epaulettes and tie, cap and backpack). Always alive: weight shift,
 *            head tilt and a little bounce on every pose change; `caminando` walks on the spot.
 *   model    light .glb from public/models/ (StoryModel.tsx): src, height, fallback (procedural piece if missing)
 *   block    box that can grow and break: size [w, h, d], color, expand [{at, v}] (x grows by v * grow), grow (1),
 *            anchor (left | center), crack [{at, v: 0..1}] (splits in two halves that drop and tilt)
 *   deck     segmented bridge deck: length, width, thick, color, expand [{at, v}] (length * grow * v), grow (0.08),
 *            buckle [{at, v}] (arches up, amplitude `amp`), crack [{at, v}] (opens in the middle), lanes (true)
 *   pier     support column from the ground to `height`: size [w, d], color
 *   joint    finger expansion joint: teeth, width, tooth, gap [{at, v: 0 closed .. 1 open}], color
 *   arrow    force / pressure arrow: dir [x,y,z], len, color, thick, pulse (true)
 *   balance  scale: left [{at, v}], right [{at, v}] (weights), color
 *   ruler    measuring bar: length, step, color
 *   sun      glowing sun with turning rays (r)
 *   thermo   thermometer: level [{at, v: 0..1}], color
 *   car | train | plane   schematic vehicles (color); plane: windows "square" | "round"; wheels turn with `move`
 *
 * Labels are HTML in the channel fonts, projected from 3D by Stage, and fade out by themselves near the YouTube
 * buttons, the top bar and the subtitles.
 */

type At = string | number | undefined;
type Key<T> = {at?: At; v: T; dur?: number};
type Ctx = {frame: number; fps: number; cue: (at: At, fb?: number) => number; accent: string; accent2: string; text: string; bg1: string; bg2: string; heat?: number};
type O = Show & {type: string};

const D2R = Math.PI / 180;
const ease = Easing.inOut(Easing.cubic);

/** keyframes: each key eases from the value before it (first key without `at` = starting value) */
const kfN = (x: Ctx, keys: Key<number>[] | undefined, def: number): number => {
	let v = def;
	if (!keys) return v;
	const ks = keys.map((k) => ({f: x.cue(k.at, 0), v: k.v, d: k.dur ?? (k.at === undefined ? 0 : 18)})).sort((a, b) => a.f - b.f);
	for (const k of ks) {
		const p = k.d <= 0 ? (x.frame >= k.f ? 1 : 0) : interpolate(x.frame, [k.f, k.f + k.d], [0, 1], {...clamp, easing: ease});
		v = v + (k.v - v) * p;
	}
	return v;
};
const kfA = (x: Ctx, keys: Key<number[]>[] | undefined, def: number[]): number[] => {
	let v = def.slice();
	if (!keys) return v;
	const ks = keys.map((k) => ({f: x.cue(k.at, 0), v: k.v, d: k.dur ?? (k.at === undefined ? 0 : 18)})).sort((a, b) => a.f - b.f);
	for (const k of ks) {
		const p = k.d <= 0 ? (x.frame >= k.f ? 1 : 0) : interpolate(x.frame, [k.f, k.f + k.d], [0, 1], {...clamp, easing: ease});
		v = v.map((a, i) => a + ((k.v[i] ?? a) - a) * p);
	}
	return v;
};
/** discrete value (face, pose name) switched at its cue */
const step = <T,>(x: Ctx, keys: Key<T>[] | undefined, def: T): T => {
	let v = def;
	for (const k of (keys ?? []).map((k) => ({f: x.cue(k.at, 0), v: k.v})).sort((a, b) => a.f - b.f)) if (x.frame >= k.f) v = k.v;
	return v;
};
/** pop in at `at` (spring), shrink away at `out` */
const appear = (x: Ctx, at: At, out?: At) => {
	const f = x.cue(at, 0);
	const pin = at === undefined ? 1 : spring({frame: x.frame - f, fps: x.fps, config: {damping: 13, stiffness: 140, mass: 0.7}});
	const pout = out === undefined ? 0 : interpolate(x.frame, [x.cue(out, 99999), x.cue(out, 99999) + 10], [0, 1], {...clamp, easing: ease});
	return Math.max(0, pin * (1 - pout));
};
const col = (x: Ctx, c: string | undefined, def: string) => (c === 'accent' ? x.accent : c === 'accent2' ? x.accent2 : c === 'text' ? x.text : c ?? def);

/* ------------------------------------------------------------------------------------------ materials */
const Mat: React.FC<{c: string; e?: number; r?: number; m?: number; t?: THREE.Texture | null}> = ({c, e = 0, r = 0.55, m = 0.05, t = null}) => (
	<meshStandardMaterial key={t ? t.uuid : 'plain'} color={c} roughness={r} metalness={m} emissive={e > 0 ? c : '#000000'} emissiveIntensity={e} map={t} />
);
/** surface texture of an object: `texture` on the object (or "none"), else the type's default */
const texOf = (o: O, def: string, rx: number, ry: number) => (o.texture === 'none' ? null : storyTex((o.texture as string) ?? def, rx, ry));
const INK = '#14101C';

/* ------------------------------------------------------------------------------------------ person */
// arm angles [left out, left forward, right out, right forward] in degrees; "out" lifts the arm sideways
const POSES: Record<string, number[]> = {
	idle: [10, 0, 10, 0],
	point: [12, 0, 18, 88],
	raise: [160, 10, 160, 10],
	cheer: [135, 20, 135, 20],
	think: [10, 30, -14, 135],
	shrug: [55, 35, 55, 35],
	hold: [6, 70, 6, 70],
	// v2 (08/12/2026): Spanish names used by the guiones
	neutral: [10, 0, 10, 0],
	pensando: [10, 30, -14, 135],
	sorprendido: [128, 30, 128, 30],
	senalando: [12, 0, 18, 88],
	caminando: [8, 0, 8, 0],
};
// face a pose brings when the guion gives none
const POSE_FACE: Record<string, string> = {pensando: 'focused', think: 'focused', sorprendido: 'surprised'};
// rol (v2) -> gear
const ROL_GEAR: Record<string, string> = {ingeniero: 'helmet', cientifico: 'coat', piloto: 'pilot', civil: 'none'};
const Person: React.FC<{o: O; x: Ctx; speed: number}> = ({o, x, speed}) => {
	const shirt = col(x, o.color, x.accent);
	const pose0 = (o.pose as string) ?? 'idle';
	const poseNow = step(x, o.poses as Key<string>[], pose0);
	const face = step(x, o.faces as Key<string>[], (o.face as string) ?? POSE_FACE[pose0] ?? 'happy');
	const poseKeys = ((o.poses as Key<string>[]) ?? []).map((k) => ({at: k.at, v: POSES[k.v] ?? POSES.idle, dur: 9}));
	const [lo, lf, ro, rf] = kfA(x, [{v: POSES[(o.pose as string) ?? 'idle'] ?? POSES.idle}, ...poseKeys], POSES.idle);
	const t = x.frame;
	const walk = poseNow === 'caminando' ? 1 : Math.min(1, speed * 25);
	// alive (v2): weight shift, head tilt, and a small hop each time the pose changes
	const lastChange = Math.max(0, ...((o.poses as Key<string>[]) ?? []).map((k) => x.cue(k.at, 0)).filter((f) => f <= t));
	const hop = ((o.poses as Key<string>[]) ?? []).length ? Math.max(0, Math.sin(Math.min(1, (t - lastChange) / 8) * Math.PI)) * 0.06 : 0;
	const sway = Math.sin(t / 23 + ((o.pos as number[])?.[0] ?? 0)) * 2.2;
	const bob = walk * Math.abs(Math.sin(t * 0.45)) * 0.05;
	const swing = Math.sin(t * 0.45) * 28 * walk;
	const breathe = 1 + 0.015 * Math.sin(t / 14);
	const rol = o.rol as string | undefined;
	const gear = (o.gear as string) ?? (rol ? ROL_GEAR[rol] : undefined) ?? 'none';
	const skin = '#F3DCC4';
	const brow = face === 'worried' ? 18 : face === 'focused' ? -16 : face === 'surprised' ? 6 : 0;
	const browY = face === 'surprised' ? 1.84 : 1.8;
	const arm = (side: -1 | 1, out: number, fwd: number) => (
		<group position={[0.4 * side, 1.22, 0]} rotation={[-(fwd + (side === 1 ? -swing : swing)) * D2R, 0, side * out * D2R]}>
			<mesh position={[0, -0.28, 0]} castShadow>
				<capsuleGeometry args={[0.085, 0.4, 6, 12]} />
				<Mat c={gear === 'coat' ? '#F4F6FA' : shirt} />
			</mesh>
			<mesh position={[0, -0.56, 0]} castShadow>
				<sphereGeometry args={[0.1, 16, 12]} />
				<Mat c={skin} />
			</mesh>
		</group>
	);
	return (
		<group position={[0, hop + bob, 0]} rotation={[0, 0, sway * D2R * 0.4]}>
			{/* legs */}
			{[-1, 1].map((s) => (
				<group key={s} position={[0.13 * s, 0.52, 0]} rotation={[s * swing * D2R, 0, 0]}>
					<mesh position={[0, -0.24, 0]} castShadow>
						<capsuleGeometry args={[0.1, 0.32, 6, 12]} />
						<Mat c="#2B3446" />
					</mesh>
					<mesh position={[0, -0.47, 0.06]} castShadow>
						<boxGeometry args={[0.18, 0.1, 0.3]} />
						<Mat c="#1A1F2B" />
					</mesh>
				</group>
			))}
			{/* body */}
			<group scale={[breathe, breathe, breathe]}>
				<mesh position={[0, 0.95, 0]} castShadow>
					<capsuleGeometry args={[0.3, 0.5, 8, 20]} />
					<Mat c={shirt} />
				</mesh>
				{gear === 'coat' ? (
					<mesh position={[0, 0.82, 0]} castShadow>
						<cylinderGeometry args={[0.34, 0.4, 0.78, 24, 1, true]} />
						<meshStandardMaterial color="#F4F6FA" roughness={0.6} side={THREE.DoubleSide} />
					</mesh>
				) : null}
				{gear === 'pilot' ? (
					<mesh position={[0, 1.18, 0.27]} castShadow>
						<boxGeometry args={[0.2, 0.08, 0.04]} />
						<Mat c={x.accent2} e={0.3} />
					</mesh>
				) : null}
				{rol === 'ingeniero' ? (
					<group>
						{/* hi-vis vest with two reflective stripes */}
						<mesh position={[0, 0.98, 0]} castShadow>
							<cylinderGeometry args={[0.335, 0.335, 0.62, 24, 1, true]} />
							<meshStandardMaterial color="#FF8A1F" roughness={0.6} side={THREE.DoubleSide} />
						</mesh>
						{[0.86, 1.08].map((yy) => (
							<mesh key={yy} position={[0, yy, 0]} userData={{noLines: true}}>
								<cylinderGeometry args={[0.34, 0.34, 0.05, 24, 1, true]} />
								<meshStandardMaterial color="#F4F6FA" emissive="#F4F6FA" emissiveIntensity={0.3} side={THREE.DoubleSide} />
							</mesh>
						))}
					</group>
				) : null}
				{rol === 'piloto' ? (
					<group>
						{[-1, 1].map((s2) => (
							<mesh key={s2} position={[0.3 * s2, 1.38, 0]} castShadow>
								<boxGeometry args={[0.16, 0.04, 0.2]} />
								<Mat c="#F3D36B" />
							</mesh>
						))}
						<mesh position={[0, 1.05, 0.29]} castShadow>
							<boxGeometry args={[0.07, 0.3, 0.03]} />
							<Mat c="#1C2C4C" />
						</mesh>
					</group>
				) : null}
				{rol === 'civil' ? (
					<mesh position={[0, 1.0, -0.33]} castShadow>
						<boxGeometry args={[0.42, 0.5, 0.2]} />
						<Mat c={x.accent2} />
					</mesh>
				) : null}
			</group>
			{arm(-1, lo, lf)}
			{arm(1, ro, rf)}
			{/* head */}
			<group position={[0, 1.64, 0]} rotation={[Math.sin(t / 31) * 0.05, Math.sin(t / 41) * 0.12, Math.sin(t / 27) * 0.04 + (poseNow === 'pensando' || poseNow === 'think' ? 0.12 : 0)]}>
				{rol === 'cientifico' ? (
					<group position={[0, 0.04, 0.31]}>
						{[-1, 1].map((s2) => (
							<mesh key={s2} position={[0.12 * s2, 0, 0]} userData={{noLines: true}}>
								<torusGeometry args={[0.075, 0.012, 6, 18]} />
								<meshBasicMaterial color={INK} />
							</mesh>
						))}
						<mesh userData={{noLines: true}}>
							<boxGeometry args={[0.09, 0.012, 0.012]} />
							<meshBasicMaterial color={INK} />
						</mesh>
					</group>
				) : null}
				{rol === 'civil' ? (
					<group position={[0, 0.2, 0]}>
						<mesh castShadow>
							<sphereGeometry args={[0.35, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
							<Mat c={x.accent} />
						</mesh>
						<mesh position={[0, 0.0, 0.33]} rotation={[0.15, 0, 0]} castShadow>
							<boxGeometry args={[0.42, 0.03, 0.26]} />
							<Mat c={x.accent} />
						</mesh>
					</group>
				) : null}
				<mesh castShadow>
					<sphereGeometry args={[0.34, 32, 24]} />
					<Mat c={skin} />
				</mesh>
				{[-1, 1].map((s) => (
					<mesh key={`e${s}`} position={[0.12 * s, 0.04, 0.3]} scale={face === 'surprised' ? 1.35 : 1}>
						<sphereGeometry args={[0.045, 12, 10]} />
						<meshBasicMaterial color={INK} />
					</mesh>
				))}
				{[-1, 1].map((s) => (
					<mesh key={`b${s}`} position={[0.12 * s, browY - 1.64, 0.3]} rotation={[0, 0, s * brow * D2R]}>
						<boxGeometry args={[0.13, 0.025, 0.02]} />
						<meshBasicMaterial color={INK} />
					</mesh>
				))}
				{face === 'surprised' ? (
					<mesh position={[0, -0.13, 0.31]}>
						<sphereGeometry args={[0.05, 12, 10]} />
						<meshBasicMaterial color={INK} />
					</mesh>
				) : face === 'focused' ? (
					<mesh position={[0, -0.13, 0.32]}>
						<boxGeometry args={[0.12, 0.022, 0.02]} />
						<meshBasicMaterial color={INK} />
					</mesh>
				) : (
					<mesh position={[0, face === 'worried' ? -0.17 : -0.1, 0.31]} rotation={[0, 0, face === 'worried' ? 0 : Math.PI]}>
						<torusGeometry args={[0.08, 0.016, 8, 20, Math.PI]} />
						<meshBasicMaterial color={INK} />
					</mesh>
				)}
				{gear === 'helmet' ? (
					<group position={[0, 0.06, 0]}>
						<mesh castShadow>
							<sphereGeometry args={[0.37, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2]} />
							<Mat c="#FFC72C" r={0.35} />
						</mesh>
						<mesh position={[0, 0.0, 0.06]}>
							<cylinderGeometry args={[0.44, 0.44, 0.035, 32]} />
							<Mat c="#FFC72C" r={0.35} />
						</mesh>
					</group>
				) : null}
				{gear === 'pilot' ? (
					<group position={[0, 0.22, 0]}>
						<mesh castShadow>
							<cylinderGeometry args={[0.3, 0.33, 0.16, 28]} />
							<Mat c="#1C2C4C" />
						</mesh>
						<mesh position={[0, -0.06, 0.28]} rotation={[0.35, 0, 0]}>
							<boxGeometry args={[0.36, 0.03, 0.16]} />
							<Mat c="#0E1628" />
						</mesh>
						<mesh position={[0, 0.02, 0.32]}>
							<boxGeometry args={[0.12, 0.06, 0.02]} />
							<Mat c={x.accent2} e={0.4} />
						</mesh>
					</group>
				) : null}
			</group>
		</group>
	);
};

/* ------------------------------------------------------------------------------------------ structures */
const Block: React.FC<{o: O; x: Ctx}> = ({o, x}) => {
	const [w, h, d] = (o.size as number[]) ?? [2, 0.6, 1];
	const c = col(x, o.color, '#C9D2DF');
	const ex = 1 + kfN(x, o.expand as Key<number>[], 0) * ((o.grow as number) ?? 1);
	const crack = kfN(x, o.crack as Key<number>[], 0);
	const W = w * ex;
	const cx = o.anchor === 'left' ? W / 2 : 0;
	const tx = texOf(o, 'concrete', Math.max(w, d) / 1.6, h / 1.6);
	if (crack <= 0.001)
		return (
			<mesh position={[cx, h / 2, 0]} castShadow receiveShadow>
				<boxGeometry args={[W, h, d]} />
				<Mat c={c} t={tx} />
			</mesh>
		);
	return (
		<>
			{[-1, 1].map((s) => (
				<mesh key={s} position={[cx + s * (W / 4 + crack * 0.25), h / 2 - crack * 0.35 * h, 0]} rotation={[0, 0, -s * crack * 14 * D2R]} castShadow receiveShadow>
					<boxGeometry args={[W / 2 - 0.02, h, d]} />
					<Mat c={c} t={tx} />
				</mesh>
			))}
		</>
	);
};

const Deck: React.FC<{o: O; x: Ctx}> = ({o, x}) => {
	const L0 = (o.length as number) ?? 10;
	const wid = (o.width as number) ?? 1.6;
	const th = (o.thick as number) ?? 0.35;
	const c = col(x, o.color, '#C3CCD9');
	const L = L0 * (1 + kfN(x, o.expand as Key<number>[], 0) * ((o.grow as number) ?? 0.08));
	const buckle = kfN(x, o.buckle as Key<number>[], 0) * ((o.amp as number) ?? 1.1);
	const crack = kfN(x, o.crack as Key<number>[], 0);
	const N = 28;
	const tx = texOf(o, 'asphalt', 0.5, 0.5);
	const segs = [];
	for (let i = 0; i < N; i++) {
		const u = (i + 0.5) / N;
		const px = -L / 2 + u * L;
		const y = buckle * Math.sin(Math.PI * u);
		const slope = (buckle * Math.PI * Math.cos(Math.PI * u)) / L;
		const mid = i === N / 2 - 1 ? -1 : i === N / 2 ? 1 : 0;
		const open = mid * crack;
		segs.push(
			<group key={i} position={[px + open * 0.18, y - Math.abs(open) * 0.25, 0]} rotation={[0, 0, Math.atan(slope) - open * 0.5]}>
				<mesh castShadow receiveShadow userData={{noLines: true, noHull: true}}>
					<boxGeometry args={[L / N + 0.012, th, wid]} />
					<Mat c={c} t={tx} />
				</mesh>
				{o.lanes !== false && i % 2 === 0 ? (
					<mesh position={[0, th / 2 + 0.006, 0]}>
						<boxGeometry args={[(L / N) * 0.7, 0.01, 0.07]} />
						<meshBasicMaterial color={x.accent2} />
					</mesh>
				) : null}
			</group>,
		);
	}
	return <>{segs}</>;
};

const Pier: React.FC<{o: O; x: Ctx}> = ({o, x}) => {
	const [w, d] = (o.size as number[]) ?? [0.7, 1.4];
	const h = (o.height as number) ?? 2;
	return (
		<mesh position={[0, h / 2, 0]} castShadow receiveShadow>
			<boxGeometry args={[w, h, d]} />
			<Mat c={col(x, o.color, '#7F8BA0')} t={texOf(o, 'concrete', 1, h / 1.4)} />
		</mesh>
	);
};

const Joint: React.FC<{o: O; x: Ctx}> = ({o, x}) => {
	const n = (o.teeth as number) ?? 6;
	const wid = (o.width as number) ?? 2.4;
	const tooth = (o.tooth as number) ?? 0.9;
	const gap = kfN(x, o.gap as Key<number>[], 0.3);
	const c = col(x, o.color, '#B8C2D1');
	const pitch = wid / (2 * n);
	const tx = texOf(o, 'metal', 1, 1);
	const sep = 0.08 + gap * tooth * 0.85; // distance between the two plates' faces
	const plate = (side: -1 | 1) => {
		const baseX = side * (sep / 2 + tooth + 0.45);
		return (
			<group key={side}>
				<mesh position={[baseX, -0.1, 0]} castShadow receiveShadow>
					<boxGeometry args={[0.9, 0.2, wid]} />
					<Mat c={c} m={0.4} r={0.4} t={tx} />
				</mesh>
				{Array.from({length: n}, (_, i) => {
					const z = -wid / 2 + pitch * (2 * i + (side === -1 ? 0.5 : 1.5));
					return (
						<mesh key={i} position={[side * (sep / 2 + tooth / 2), -0.1, z]} castShadow receiveShadow>
							<boxGeometry args={[tooth + 0.04, 0.18, pitch * 0.78]} />
							<Mat c={side === -1 ? c : '#D6DDE8'} m={0.4} r={0.4} t={tx} />
						</mesh>
					);
				})}
			</group>
		);
	};
	return (
		<>
			{plate(-1)}
			{plate(1)}
		</>
	);
};

/* ------------------------------------------------------------------------------------------ physics props */
const Arrow: React.FC<{o: O; x: Ctx; k: number}> = ({o, x, k}) => {
	const dir = new THREE.Vector3(...((o.dir as V3) ?? [1, 0, 0])).normalize();
	const len = ((o.len as number) ?? 1.6) * k;
	const th = (o.thick as number) ?? 0.09;
	const c = col(x, o.color, x.accent);
	const pulse = o.pulse === false ? 0 : 0.12 * Math.sin(x.frame / 5);
	const q = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir), [dir.x, dir.y, dir.z]); // eslint-disable-line react-hooks/exhaustive-deps
	if (len < 0.02) return null;
	return (
		<group quaternion={q} position={dir.clone().multiplyScalar(pulse).toArray() as V3}>
			<mesh position={[0, len * 0.38, 0]} castShadow>
				<cylinderGeometry args={[th, th, len * 0.76, 14]} />
				<Mat c={c} e={0.25} />
			</mesh>
			<mesh position={[0, len * 0.84, 0]} castShadow>
				<coneGeometry args={[th * 2.6, len * 0.32, 18]} />
				<Mat c={c} e={0.25} />
			</mesh>
		</group>
	);
};

const Balance: React.FC<{o: O; x: Ctx}> = ({o, x}) => {
	const l = kfN(x, o.left as Key<number>[], 1);
	const r = kfN(x, o.right as Key<number>[], 1);
	const tilt = Math.max(-1, Math.min(1, (r - l) / Math.max(0.001, Math.max(l, r)))) * 18 * D2R;
	const c = col(x, o.color, '#C9D2DF');
	const pan = (s: -1 | 1, v: number) => {
		const px = 1.5 * s;
		const py = 2.2 - Math.sin(tilt) * px;
		const sz = 0.25 + 0.35 * Math.cbrt(Math.max(0, v));
		return (
			<group key={s} position={[px * Math.cos(tilt), py - 0.9, 0]}>
				<mesh position={[0, 0.45, 0]}>
					<cylinderGeometry args={[0.015, 0.015, 0.9, 6]} />
					<meshBasicMaterial color={INK} />
				</mesh>
				<mesh castShadow receiveShadow>
					<cylinderGeometry args={[0.55, 0.45, 0.08, 28]} />
					<Mat c={c} m={0.5} r={0.35} />
				</mesh>
				<mesh position={[0, 0.04 + sz / 2, 0]} castShadow>
					<boxGeometry args={[sz, sz, sz]} />
					<Mat c={s === -1 ? x.accent2 : x.accent} />
				</mesh>
			</group>
		);
	};
	return (
		<>
			<mesh position={[0, 0.05, 0]} castShadow receiveShadow>
				<cylinderGeometry args={[0.6, 0.7, 0.1, 28]} />
				<Mat c="#5E6A80" />
			</mesh>
			<mesh position={[0, 1.1, 0]} castShadow>
				<cylinderGeometry args={[0.08, 0.1, 2.2, 14]} />
				<Mat c="#5E6A80" />
			</mesh>
			<mesh position={[0, 2.2, 0]} rotation={[0, 0, -tilt]} castShadow>
				<boxGeometry args={[3.3, 0.1, 0.14]} />
				<Mat c={c} m={0.5} r={0.35} />
			</mesh>
			{pan(-1, l)}
			{pan(1, r)}
		</>
	);
};

const Ruler: React.FC<{o: O; x: Ctx}> = ({o, x}) => {
	const L = (o.length as number) ?? 6;
	const st = (o.step as number) ?? 1;
	const c = col(x, o.color, x.accent2);
	return (
		<>
			<mesh position={[L / 2, 0.06, 0]} castShadow receiveShadow>
				<boxGeometry args={[L, 0.12, 0.5]} />
				<Mat c={c} />
			</mesh>
			{Array.from({length: Math.floor(L / st) + 1}, (_, i) => (
				<mesh key={i} position={[i * st, 0.125, -0.12]}>
					<boxGeometry args={[0.035, 0.01, i % 5 === 0 ? 0.26 : 0.14]} />
					<meshBasicMaterial color={INK} />
				</mesh>
			))}
		</>
	);
};

const Sun: React.FC<{o: O; x: Ctx}> = ({o, x}) => {
	const r = (o.r as number) ?? 0.7;
	return (
		<group rotation={[0, 0, x.frame * 0.02]}>
			<mesh>
				<sphereGeometry args={[r, 32, 24]} />
				<meshStandardMaterial color="#FFD23F" emissive="#FFB000" emissiveIntensity={1.4} />
			</mesh>
			{Array.from({length: 10}, (_, i) => {
				const a = (i / 10) * Math.PI * 2;
				const len = r * (0.45 + 0.12 * Math.sin(x.frame / 6 + i));
				return (
					<mesh key={i} position={[Math.cos(a) * (r + len / 2 + 0.12), Math.sin(a) * (r + len / 2 + 0.12), 0]} rotation={[0, 0, a + Math.PI / 2]}>
						<boxGeometry args={[0.1, len, 0.06]} />
						<meshStandardMaterial color="#FFD23F" emissive="#FFB000" emissiveIntensity={1.2} />
					</mesh>
				);
			})}
		</group>
	);
};

// Thermometer (05/12, v2): glass tube with a red/orange column that always rises and falls with the scene's heat.
// The value comes from `level` / `fill` (0..1) or `temperature` (°C, mapped with `range`, default [-10, 40]); without
// keys it takes the heat of the scene's atmosphere. The column colour goes from orange (cool) to red (hot).
const Thermo: React.FC<{o: O; x: Ctx}> = ({o, x}) => {
	const [t0, t1] = (o.range as number[]) ?? [-10, 40];
	const temps = (o.temperature as Key<number>[]) ?? undefined;
	const lvKeys = (o.level ?? o.fill) as Key<number>[] | undefined;
	const raw = temps
		? (kfN(x, temps, (t0 + t1) / 2) - t0) / (t1 - t0)
		: kfN(x, lvKeys, x.heat ?? 0.4);
	// a tiny wobble so the liquid looks alive, never past the ends of the tube
	const lv = Math.min(1, Math.max(0.05, raw + 0.008 * Math.sin(x.frame / 9)));
	const c = o.color ? col(x, o.color as string, '#FF3B30') : lerpC('#FF9A2E', '#FF2E2E', Math.min(1, Math.max(0, raw)));
	const H = 1.55;
	return (
		<>
			{/* glass: kept out of the toon pass so it stays see-through */}
			<mesh position={[0, 1.0, 0]} userData={{noToon: true, noLines: true, noHull: true}} renderOrder={2}>
				<cylinderGeometry args={[0.16, 0.16, 1.75, 24, 1, true]} />
				<meshStandardMaterial color="#EAF4FF" transparent opacity={0.28} roughness={0.08} metalness={0} depthWrite={false} side={THREE.DoubleSide} />
			</mesh>
			<mesh position={[0, 1.88, 0]} userData={{noLines: true}}>
				<sphereGeometry args={[0.16, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
				<Mat c="#DCE6F2" />
			</mesh>
			{/* tick marks on the back of the tube */}
			{[0.25, 0.5, 0.75, 1].map((k) => (
				<mesh key={k} position={[0, 0.2 + H * k, -0.17]} userData={{noLines: true, noHull: true}}>
					<boxGeometry args={[0.16, 0.025, 0.02]} />
					<Mat c="#2A3442" />
				</mesh>
			))}
			<mesh position={[0, 0.2 + (H * lv) / 2, 0]} userData={{noLines: true}}>
				<cylinderGeometry args={[0.11, 0.11, H * lv, 18]} />
				<Mat c={c} e={0.45} />
			</mesh>
			<mesh position={[0, 0.15, 0]} castShadow>
				<sphereGeometry args={[0.26, 24, 18]} />
				<Mat c={c} e={0.45} />
			</mesh>
		</>
	);
};

/* ------------------------------------------------------------------------------------------ vehicles */
const Wheel: React.FC<{p: V3; r: number; spin: number}> = ({p, r, spin}) => (
	<mesh position={p} rotation={[Math.PI / 2, 0, 0]}>
		<cylinderGeometry args={[r, r, 0.16, 18]} />
		<meshStandardMaterial color="#1A1F2B" roughness={0.8} />
		<mesh rotation={[0, spin, 0]} position={[0, 0.085, 0]}>
			<boxGeometry args={[r * 1.2, 0.01, r * 0.25]} />
			<meshBasicMaterial color="#B8C2D1" />
		</mesh>
	</mesh>
);
const Car: React.FC<{o: O; x: Ctx; dist: number}> = ({o, x, dist}) => {
	const c = col(x, o.color, x.accent);
	const spin = -dist / 0.22;
	return (
		<group>
			<mesh position={[0, 0.42, 0]} castShadow>
				<boxGeometry args={[1.7, 0.42, 0.85]} />
				<Mat c={c} />
			</mesh>
			<mesh position={[-0.1, 0.78, 0]} castShadow>
				<boxGeometry args={[0.95, 0.34, 0.78]} />
				<Mat c="#DCE6F2" />
			</mesh>
			{[-0.55, 0.55].flatMap((wx) => [-0.42, 0.42].map((wz) => <Wheel key={`${wx}${wz}`} p={[wx, 0.22, wz]} r={0.22} spin={spin} />))}
		</group>
	);
};
const Train: React.FC<{o: O; x: Ctx; dist: number}> = ({o, x, dist}) => {
	const c = col(x, o.color, x.accent);
	const spin = -dist / 0.2;
	return (
		<group>
			<mesh position={[0, 0.75, 0]} castShadow>
				<boxGeometry args={[3, 0.95, 1]} />
				<Mat c={c} />
			</mesh>
			<mesh position={[1.1, 1.38, 0]} castShadow>
				<boxGeometry args={[0.8, 0.35, 0.9]} />
				<Mat c="#DCE6F2" />
			</mesh>
			{[-1.1, -0.4, 0.4, 1.1].flatMap((wx) => [-0.5, 0.5].map((wz) => <Wheel key={`${wx}${wz}`} p={[wx, 0.22, wz]} r={0.2} spin={spin} />))}
		</group>
	);
};
const Plane: React.FC<{o: O; x: Ctx}> = ({o, x}) => {
	const c = col(x, o.color, '#E9EEF5');
	const round = o.windows !== 'square';
	// the capsule's v runs along the fuselage: turn the skin so the grain runs nose to tail. 06/12: smooth `skin`
	// texture (no seams or rivets) and many more segments, so the toon bands follow a round body instead of drawing
	// vertical "accordion" stripes along it
	const skin = o.texture === 'none' ? null : storyTex((o.texture as string) ?? 'skin', 1, 1, Math.PI / 2);
	const wing = texOf(o, 'metal', 1, 1);
	return (
		<group>
			<mesh rotation={[0, 0, Math.PI / 2]} castShadow>
				<capsuleGeometry args={[0.36, 2.6, 16, 48]} />
				<Mat c={c} t={skin} />
			</mesh>
			<mesh position={[0.1, -0.12, 0]} castShadow>
				<boxGeometry args={[0.8, 0.06, 3.4]} />
				<Mat c={col(x, o.color2, x.accent)} t={wing} />
			</mesh>
			<mesh position={[-1.55, 0.42, 0]} castShadow>
				<boxGeometry args={[0.5, 0.6, 0.06]} />
				<Mat c={col(x, o.color2, x.accent)} />
			</mesh>
			<mesh position={[-1.55, 0.05, 0]} castShadow>
				<boxGeometry args={[0.4, 0.05, 1.2]} />
				<Mat c={col(x, o.color2, x.accent)} />
			</mesh>
			{Array.from({length: 7}, (_, i) => (
				<mesh key={i} position={[-0.95 + i * 0.32, 0.1, 0.355]} rotation={[Math.PI / 2, 0, 0]}>
					{round ? <cylinderGeometry args={[0.07, 0.07, 0.02, 18]} /> : <boxGeometry args={[0.14, 0.02, 0.14]} />}
					<meshBasicMaterial color="#1D3A5F" />
				</mesh>
			))}
		</group>
	);
};

/* ------------------------------------------------------------------------------------------ the scene */
const Obj: React.FC<{o: O; x: Ctx; lift?: number}> = ({o, x, lift = 0}) => {
	const k = appear(x, o.at as At, o.out as At);
	const base = (o.pos as V3) ?? [0, 0, 0];
	const pos0 = kfA(x, o.move as Key<number[]>[], base) as V3;
	const pos = [pos0[0], pos0[1] + lift, pos0[2]] as V3;
	// distance travelled (for wheels) and speed (for walking)
	const prev = kfA({...x, frame: x.frame - 1}, o.move as Key<number[]>[], base);
	const speed = Math.hypot(pos[0] - prev[0], pos[2] - prev[2]);
	const dist = pos[0] - base[0] + (pos[2] - base[2]);
	const rot = kfN(x, o.rots as Key<number>[], (o.rot as number) ?? 0);
	const tilt = kfN(x, o.tilts as Key<number>[], (o.tilt as number) ?? 0);
	const sc = ((o.scale as number) ?? 1) * (o.type === 'arrow' ? 1 : k);
	if (k <= 0.001) return null;
	const t = o.type;
	const body =
		t === 'person' ? <Person o={o} x={x} speed={speed} />
		: t === 'block' ? <Block o={o} x={x} />
		: t === 'deck' ? <Deck o={o} x={x} />
		: t === 'pier' ? <Pier o={o} x={x} />
		: t === 'joint' ? <Joint o={o} x={x} />
		: t === 'arrow' ? <Arrow o={o} x={x} k={k} />
		: t === 'balance' ? <Balance o={o} x={x} />
		: t === 'ruler' ? <Ruler o={o} x={x} />
		: t === 'sun' ? <Sun o={o} x={x} />
		: t === 'thermo' ? <Thermo o={o} x={x} />
		: t === 'car' ? <Car o={o} x={x} dist={dist} />
		: t === 'train' ? <Train o={o} x={x} dist={dist} />
		: t === 'plane' ? <Plane o={o} x={x} />
		: t === 'model' ? <ModelGlb src={o.src as string} height={(o.height as number) ?? 1.6} length={o.length as number | undefined} fallback={<Obj o={{...o, type: (o.fallback as string) ?? 'block', move: undefined, pos: [0, 0, 0], rot: 0, rots: undefined, tilt: 0, tilts: undefined, scale: 1, at: undefined, out: undefined}} x={x} />} />
		: null;
	return (
		<group position={pos} rotation={[0, rot * D2R, tilt * D2R]} scale={[sc, sc, sc]}>
			{body}
		</group>
	);
};

/* ------------------------------------------------------------------------------------------ sky (05/12) */
// Every colour of the set that depends on the time of day: the sky gradient behind the 3D (covers the starry
// motion background; `a` = its opacity, 0 at night so the channel background shows), the fog (= horizon colour),
// floor / grid / water and the 3-point light rig.
type Sky = {a: number; top: string; bot: string; fog: string; floor: string; grid: string; water: string; hs: string; hg: string; hi: number;
	key: string; ki: number; fill: string; fi: number; rim: string; ri: number};
const skyPreset = (name: string, x: Ctx): Sky => {
	const night: Sky = {a: 0, top: x.bg1, bot: x.bg2, fog: x.bg1, floor: '#0F1E33', grid: '#24406A', water: '#0E3A63', hs: '#DDE6FF', hg: '#1A1530', hi: 0.38,
		key: '#FFF1E0', ki: 2.6, fill: '#CFE0FF', fi: 1.15, rim: x.accent2, ri: 2.3};
	const day: Sky = {a: 1, top: '#1E68BE', bot: '#9CCDEE', fog: '#A3D0EE', floor: '#667C96', grid: '#7D93AD', water: '#2A7FC0', hs: '#D6ECFF', hg: '#56657A', hi: 0.65,
		key: '#FFEBD0', ki: 2.8, fill: '#C4DBFF', fi: 0.95, rim: '#FFFFFF', ri: 1.3};
	// atmosphere presets (05/12, v2): the 4 official ones; the older `sky` names still work
	// studio-dark (05/12): dark slate studio for LIGHT objects (white plane, pale stone, steel), with a cool rim
	// light that cuts their outline off the background
	if (name === 'studio-dark')
		return {a: 1, top: '#121A27', bot: '#2A374B', fog: '#263247', floor: '#253043', grid: '#435471', water: '#173A5E', hs: '#DCE6F5', hg: '#141B27', hi: 0.55,
			key: '#FFFFFF', ki: 2.9, fill: '#B9CCF0', fi: 1.0, rim: '#8FB8FF', ri: 2.2};
	if (name === 'lab-clean')
		return {a: 1, top: '#D3DCE7', bot: '#F1F4F8', fog: '#E6EBF1', floor: '#BCC7D4', grid: '#8C9CB0', water: '#5E9FD0', hs: '#FFFFFF', hg: '#8794A6', hi: 0.7,
			key: '#FFFFFF', ki: 2.3, fill: '#E4EEFF', fi: 1.2, rim: '#FFFFFF', ri: 1.0};
	if (name === 'day' || name === 'day-sky') return day;
	if (name === 'sunset-warm') return {...day, top: '#3F7FC8', bot: '#FFC98A', fog: '#F4C996', floor: '#7D7A86', grid: '#93909C', water: '#3A84B8', hs: '#FFE9C8', hg: '#6E5C52', hi: 0.6, key: '#FFC07A', ki: 3.0, fill: '#B9CCFF', fi: 0.9, rim: '#FFD9A0', ri: 1.5};
	if (name === 'warm') return {...day, top: '#3E8ED6', bot: '#FFDDA8', fog: '#F6D9B0', floor: '#7A7F8E', grid: '#8F95A4', water: '#2F86C2', hs: '#FFF0D8', hg: '#6A5E58', key: '#FFD39A', ki: 3.0, fill: '#BFD6FF', rim: '#FFE7B0'};
	if (name === 'cold') return {...day, top: '#6FA7D6', bot: '#E4F2FB', fog: '#D8EBF7', floor: '#7C90A8', grid: '#93A7BD', water: '#3B7FB0', hs: '#E8F4FF', hg: '#5F7088', key: '#E6F0FF', ki: 2.4, fill: '#BFD8FF', fi: 1.1, rim: '#D8F0FF'};
	if (name === 'sunset') return {...day, top: '#2B2F6B', bot: '#FF9A5A', fog: '#D9805A', floor: '#4B4A66', grid: '#625F80', water: '#3A4F8A', hs: '#FFC9A0', hg: '#2A2040', hi: 0.5, key: '#FFB070', ki: 2.7, fill: '#8FA0FF', fi: 0.9, rim: '#FF8A5A', ri: 1.8};
	return night;
};
// colour of each textured floor surface (05/12); `grid` keeps the atmosphere's floor and grid lines
const SURF_COL: Record<string, string> = {grass: '#5E9A4B', paving: '#B4ADA2', sand: '#DCC79A', concrete: '#A4AAB3'};
const lerpC = (a: string, b: string, p: number) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), p).getHexString();
const lerpSky = (a: Sky, b: Sky, p: number): Sky => {
	const o = {...a} as Record<string, string | number>;
	for (const k of Object.keys(a) as (keyof Sky)[]) {
		const va = a[k], vb = b[k];
		o[k] = typeof va === 'number' ? va + ((vb as number) - va) * p : lerpC(va as string, vb as string, p);
	}
	return o as unknown as Sky;
};
const skyAt = (x: Ctx, sky: unknown, def: string): Sky => {
	const keys: Key<string>[] = typeof sky === 'string' ? [{v: sky}] : Array.isArray(sky) ? (sky as Key<string>[]) : [{v: def}];
	const ks = keys.map((k) => ({f: x.cue(k.at, 0), v: k.v, d: k.dur ?? (k.at === undefined ? 0 : 24)})).sort((a, b) => a.f - b.f);
	let v = skyPreset(ks[0]?.at === undefined ? ks[0]?.v ?? def : def, x);
	for (const k of ks) {
		const p = k.d <= 0 ? (x.frame >= k.f ? 1 : 0) : interpolate(x.frame, [k.f, k.f + k.d], [0, 1], {...clamp, easing: ease});
		if (p > 0) v = lerpSky(v, skyPreset(k.v, x), p);
	}
	return v;
};
export const STORY_ATMOS = ['day-sky', 'sunset-warm', 'night-sky', 'lab-clean', 'studio-dark'];
export const STORY_SKIES = ['night', 'day', 'warm', 'cold', 'sunset', ...STORY_ATMOS];
const HEAT: Record<string, number> = {'night-sky': 0.3, night: 0.3, cold: 0.12, 'lab-clean': 0.4, 'studio-dark': 0.4, 'day-sky': 0.55, day: 0.55, warm: 0.8, 'sunset-warm': 0.8, sunset: 0.65};
export const STORY_SFX = ['whoosh', 'boom', 'tick', 'pop'];

export const STORY_TYPES = ['person', 'block', 'deck', 'pier', 'joint', 'arrow', 'balance', 'ruler', 'sun', 'thermo', 'car', 'train', 'plane', 'model'];
export const STORY_GEAR = ['none', 'helmet', 'coat', 'pilot'];
export const STORY_ROLES = Object.keys(ROL_GEAR);
export const STORY_FACES = ['happy', 'surprised', 'worried', 'focused'];
export const STORY_POSES = Object.keys(POSES);

/** 08/12: preloads the scene's .glb models, then mounts the 3D scene with them already inside (see StoryModel.tsx) */
export const Story3D: React.FC<{e: Show}> = ({e}) => {
	const srcs = ((e.objs as O[]) ?? []).filter((o) => o.type === 'model').map((o) => o.src);
	return useGlbReady(srcs) ? <Story3DScene e={e} /> : null;
};

const Story3DScene: React.FC<{e: Show}> = ({e}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const c = useColors();
	const {scene, lead} = useScene();
	const x: Ctx = {frame, fps, cue: (at, fb = 0) => cueFrame(scene, lead, at, fb), accent: c.accent, accent2: c.accent2, text: c.text, bg1: c.bg1, bg2: c.bg2};
	const sceneDur = Math.max(1, (scene as {dur?: number}).dur ?? 150);
	// atmosphere (v2) / sky (v1): default day when a sun is in the scene, otherwise night
	const hasSun = ((e.objs as O[]) ?? []).some((o) => o.type === 'sun');
	const esc = e.escenario as string | undefined;
	const atmo = e.atmosphere ?? e.sky ?? (esc ? ESCENARIO_ATMOS[esc] : undefined);
	const atmoName = typeof atmo === 'string' ? atmo : Array.isArray(atmo) ? ((atmo[0] as Key<string>)?.v ?? '') : hasSun ? 'day-sky' : 'night-sky';
	x.heat = HEAT[atmoName] ?? 0.4;
	// camera: keyframes + a slow constant orbit and breathing, so it never stands still
	const ck = (e.cam as {at?: At; target?: V3; dist?: number; yaw?: number; pitch?: number; fov?: number; dur?: number}[]) ?? [{}];
	const first = ck[0] ?? {};
	const d0 = {target: first.target ?? [0, 1, 0], dist: first.dist ?? 12, yaw: first.yaw ?? 20, pitch: first.pitch ?? 18, fov: first.fov ?? 38};
	const keys = (f: 'dist' | 'yaw' | 'pitch' | 'fov') => ck.slice(1).filter((k) => k[f] !== undefined).map((k) => ({at: k.at, v: k[f] as number, dur: k.dur ?? 30}));
	const tk = ck.slice(1).filter((k) => k.target).map((k) => ({at: k.at, v: k.target as number[], dur: k.dur ?? 30}));
	const H = (e.h as number) ?? 1920;
	const stageTop = ((e.y as number) ?? 960) - H / 2;
	// 06/12: long vehicles (plane, train) always fit whole across the vertical frame. Their box (turned and tilted
	// like the object) is projected; if it spills past ±0.9 of the width, the camera backs off just enough. The pull
	// fades in as the vehicle's centre comes into the frame, so a plane flying in does not jerk the camera.
	// `"fit": false` on the object keeps a deliberate close-up (e.g. the windows filling the screen).
	const BOX: Record<string, [V3, V3]> = {plane: [[-1.85, -0.4, -1.7], [1.7, 0.9, 1.7]], train: [[-1.5, 0, -0.5], [1.5, 1.6, 0.5]]};
	// 08/12: a .glb `model` with `foot` [long, wide, tall] or `length` fits the same way (its long side lies on x)
	const modelBox = (o: O): [V3, V3] | null => {
		const f = o.foot as number[] | undefined;
		if (Array.isArray(f) && f.length === 3) return [[-f[0] / 2, 0, -f[1] / 2], [f[0] / 2, f[2], f[1] / 2]];
		const L = o.length as number | undefined;
		if (typeof L === 'number' && L > 0) return [[-L / 2, 0, -L * 0.175], [L / 2, (o.height as number) ?? L * 0.4, L * 0.175]];
		return null;
	};
	const boxOf = (o: O): [V3, V3] | null => (o.type === 'model' ? modelBox(o) : BOX[o.type] ?? null);
	const longOnes = ((e.objs as O[]) ?? []).filter((o) => boxOf(o) && o.fit !== false);
	const fitK = (c: CamP, t: number): number => {
		let need = 1;
		const y = {...x, frame: t};
		for (const o of longOnes) {
			if (appear(y, o.at as At, o.out as At) < 0.3) continue;
			const p = kfA(y, o.move as Key<number[]>[], (o.pos as V3) ?? [0, 0, 0]);
			const [cx, , vis] = project(c, 1080, H, p as V3);
			const cn = Math.abs(cx / 540 - 1);
			if (!vis || cn > 1) continue;
			const w = interpolate(cn, [0.7, 1], [1, 0], clamp);
			const sc = (o.scale as number) ?? 1;
			const rot = new THREE.Euler(0, kfN(y, o.rots as Key<number>[], (o.rot as number) ?? 0) * D2R, kfN(y, o.tilts as Key<number>[], (o.tilt as number) ?? 0) * D2R);
			const [a, b] = boxOf(o)!;
			let lo = Infinity, hi = -Infinity;
			for (const cx_ of [a[0], b[0]]) for (const cy of [a[1], b[1]]) for (const cz of [a[2], b[2]]) {
				const v = new THREE.Vector3(cx_ * sc, cy * sc, cz * sc).applyEuler(rot).add(new THREE.Vector3(...(p as V3)));
				const [px] = project(c, 1080, H, v.toArray() as V3);
				lo = Math.min(lo, px / 540 - 1);
				hi = Math.max(hi, px / 540 - 1);
			}
			// projected size shrinks ~1/dist, measured from the frame centre
			const over = Math.max(Math.abs(lo), Math.abs(hi)) / 0.9;
			if (over > 1) need = Math.max(need, 1 + (Math.min(over, 2.2) - 1) * w);
		}
		return need;
	};
	const camAt = (t: number): CamP => {
		const y = {...x, frame: t};
		const intro = spring({frame: t, fps, config: {damping: 18, stiffness: 90, mass: 1}});
		const c: CamP = {
			target: kfA(y, tk, d0.target) as V3,
			dist: kfN(y, keys('dist'), d0.dist) * interpolate(intro, [0, 1], [1.12, 1]) * (1 + 0.008 * Math.sin(t / 24)),
			yaw: kfN(y, keys('yaw'), d0.yaw) + ((e.orbit as number) ?? 2.5) * (t / fps) + 1.5 * Math.sin(t / 50),
			pitch: kfN(y, keys('pitch'), d0.pitch) + 0.8 * Math.sin(t / 37),
			fov: kfN(y, keys('fov'), d0.fov),
		};
		// v2 (08/12): shot type and set over the keyed camera
		const cv = planoCam(c, e.plano, e.escenario, t / sceneDur);
		Object.assign(c, cv);
		if (longOnes.length) {
			// two passes: backing off changes the projection, so measure again from the new distance
			c.dist *= fitK(c, t);
			c.dist *= fitK(c, t);
		}
		return c;
	};
	const t = frame;
	const cam = camAt(frame);
	// 06/12: the sun never climbs into the top bar / progress bar: if the top of its rays would sit above y 300 of
	// the screen, it is lowered (in 3D) just enough, frame by frame
	const SUN_TOP = 300;
	const placed = ((e.objs as O[]) ?? []).map((o) => {
		if (o.type !== 'sun') return o;
		const p = kfA(x, o.move as Key<number[]>[], (o.pos as V3) ?? [0, 0, 0]) as V3;
		const r = ((o.r as number) ?? 0.7) * ((o.scale as number) ?? 1);
		const topY = (yy: number) => stageTop + project(cam, 1080, H, [p[0], yy + r * 1.75 + 0.12, p[2]])[1];
		if (topY(p[1]) >= SUN_TOP) return o;
		let lo = p[1] - 30, hi = p[1];
		for (let i = 0; i < 18; i++) {
			const mid = (lo + hi) / 2;
			if (topY(mid) >= SUN_TOP) lo = mid;
			else hi = mid;
		}
		return {...o, pos: [p[0], lo, p[2]], move: undefined};
	});
	// despiece (v2): pieces lift apart like a model kit, each one a little higher; people stay on the floor
	const split = kfN(x, e.despiece as Key<number>[], 0);
	let liftN = 0;
	const objs = placed.map((o, i) => {
		const lift = o.type === 'person' || o.type === 'arrow' || o.type === 'sun' ? 0 : split * 0.6 * ++liftN;
		return <Obj key={i} o={o} x={x} lift={lift} />;
	});
	// label manager (v2): when a label enters on screen where an earlier one still is, the earlier one fades out fast
	// and is completely gone before the new one springs in, so two pills never cross
	// 06/12: a force arrow never crosses behind or over an active pill label. While the label is on screen, every
	// visible arrow is projected; if it touches the pill, the label is moved (once, for its whole life) to the first
	// free spot: higher, lower, or to one side, always inside the safe zone
	const arrows = ((e.objs as O[]) ?? []).filter((o) => o.type === 'arrow');
	const NUDGE: V3[] = [[0, 0, 0], [0, 0.6, 0], [0, 1.2, 0], [0, -0.6, 0], [1.0, 0, 0], [-1.0, 0, 0], [0, 1.8, 0], [1.0, 0.8, 0], [-1.0, 0.8, 0]];
	const LB = ((e.labels as Show[]) ?? []).map((l0) => {
		const size = (l0.size as number) ?? 72;
		const inF = x.cue(l0.at as At, 0);
		const outF = l0.out === undefined ? Infinity : x.cue(l0.out as At, 99999);
		const w = String(l0.text).length * size * 0.56 + size * 0.84, h = size * 1.35;
		let l = l0;
		if (arrows.length) {
			const base = l0.pos as V3;
			const frames: number[] = [];
			for (let f = inF; f <= Math.min(outF, inF + 150); f += 8) frames.push(f);
			const clash = (pos: V3) =>
				frames.some((f) => {
					const c = camAt(f);
					const [lx, ly] = project(c, 1080, H, pos);
					const y = {...x, frame: f};
					return arrows.some((a) => {
						const k = appear(y, a.at as At, a.out as At);
						if (k < 0.2) return false;
						const ap = kfA(y, a.move as Key<number[]>[], (a.pos as V3) ?? [0, 0, 0]);
						const d = new THREE.Vector3(...((a.dir as V3) ?? [1, 0, 0])).normalize();
						const L = ((a.len as number) ?? 1.6) * k * ((a.scale as number) ?? 1);
						for (let s = 0; s <= 6; s++) {
							const q = d.clone().multiplyScalar((L * s) / 6).add(new THREE.Vector3(...(ap as V3)));
							const [qx, qy] = project(c, 1080, H, q.toArray() as V3);
							if (Math.abs(qx - lx) < w / 2 + 28 && Math.abs(qy - ly) < h / 2 + 28) return true;
						}
						return false;
					});
				});
			const safe = (pos: V3) => {
				const [lx, ly] = project(camAt(inF + 10), 1080, H, pos);
				return lx - w / 2 > 90 && lx + w / 2 < 990 && stageTop + ly > 290 && stageTop + ly < 1180;
			};
			if (clash(base)) {
				for (const n of NUDGE.slice(1)) {
					const cand: V3 = [base[0] + n[0], base[1] + n[1], base[2] + n[2]];
					if (safe(cand) && !clash(cand)) {
						l = {...l0, pos: cand};
						break;
					}
				}
			}
		}
		return {l, size, inF, outF, w, h};
	});
	const FADE = 6;
	const GAP = 2;
	const box = (b: (typeof LB)[number], f: number) => {
		const [px, py] = project(camAt(f), 1080, H, b.l.pos as V3);
		return [px - b.w / 2, py - b.h / 2, px + b.w / 2, py + b.h / 2];
	};
	const hit = (a: number[], b: number[]) => a[0] < b[2] + 16 && b[0] < a[2] + 16 && a[1] < b[3] + 12 && b[1] < a[3] + 12;
	const enter = LB.map((b) => b.inF);
	const leave = LB.map((b) => b.outF);
	const order = LB.map((_, i) => i).sort((a, b) => LB[a].inF - LB[b].inF);
	for (const bi of order) {
		for (const ai of order) {
			if (ai === bi || LB[ai].inF > LB[bi].inF || (LB[ai].inF === LB[bi].inF && ai > bi)) continue;
			// is the earlier label still on screen when this one would enter, and in the same place?
			if (leave[ai] + 10 <= enter[bi]) continue;
			if (!hit(box(LB[ai], enter[bi]), box(LB[bi], enter[bi]))) continue;
			const cut = Math.max(LB[ai].inF + 8, enter[bi] - GAP - FADE);
			leave[ai] = Math.min(leave[ai], cut);
			enter[bi] = Math.max(enter[bi], leave[ai] + FADE + GAP);
		}
	}
	const texts: Txt[] = LB.map((b, i) => {
		const l = b.l;
		const pin = b.l.at === undefined && enter[i] === 0 ? 1 : spring({frame: frame - enter[i], fps, config: {damping: 13, stiffness: 140, mass: 0.7}});
		// natural exit (`out`) takes 10 frames; a forced exit (manager) takes FADE frames
		const forced = leave[i] < b.outF;
		const pout = leave[i] === Infinity ? 0 : interpolate(frame, [leave[i], leave[i] + (forced ? FADE : 10)], [0, 1], {...clamp, easing: ease});
		const k = frame < enter[i] ? 0 : Math.max(0, pin * (1 - pout));
		return {text: l.text as string, pos: l.pos as V3, size: b.size, color: col(x, l.color as string, x.text), font: (l.font as 'title' | 'body') ?? 'title', opacity: Math.min(1, k), pill: l.pill !== false};
	});
	const ground = (e.ground as string) ?? 'floor';
	// floor surface (05/12): grid in the lab and at night, grass outdoors by day, or `surface` by hand
	const surface = (e.surface as string) ?? (esc ? ESCENARIO_SURFACE[esc] : undefined) ?? (atmoName === 'lab-clean' || atmoName === 'studio-dark' || atmoName === 'night-sky' || atmoName === 'night' ? 'grid' : 'grass');
	const waterTex = ground === 'water' ? storyTex('water', 16, 16) : null;
	if (waterTex) waterTex.offset.set(t * 0.0009, t * 0.0004);
	const gy = (e.groundY as number) ?? 0;
	const fog = (e.fog as number[]) ?? [30, 85];
	const sk = skyAt(x, atmo, hasSun ? 'day-sky' : 'night-sky');
	const size = (e.shadow as number) ?? 14;
	const shadow = {
		castShadow: true,
		'shadow-mapSize-width': 2048,
		'shadow-mapSize-height': 2048,
		'shadow-camera-left': -size,
		'shadow-camera-right': size,
		'shadow-camera-top': size,
		'shadow-camera-bottom': -size,
		'shadow-bias': -0.0004,
		'shadow-normalBias': 0.02,
		'shadow-radius': 6,
	};
	// sound: explicit cues plus a soft whoosh on every timed camera move, all well under the voice
	type Fx = {f: number; kind: string; vol: number};
	const fx: Fx[] = ((e.sfx as Show[]) ?? []).map((s) => ({f: x.cue(s.at as At, -1), kind: (s.kind as string) ?? 'pop', vol: (s.vol as number) ?? 0.2}));
	if (e.camSfx !== false) for (const k of ck.slice(1)) if (k.at !== undefined && (k as Show).sfx !== false) fx.push({f: Math.max(0, x.cue(k.at, -1) - 4), kind: 'whoosh', vol: 0.13});
	const sounds = fx.filter((s) => s.f >= 0).map((s, i) => (
		<Sequence key={`fx${i}`} from={s.f} layout="none">
			<Audio src={staticFile(`sfx/${STORY_SFX.includes(s.kind) ? s.kind : 'pop'}.wav`)} volume={Math.min(0.35, s.vol)} />
		</Sequence>
	));
	return (
		<>
		{sk.a > 0.01 ? <div style={{position: 'absolute', left: 0, top: 0, width: 1080, height: 1920, opacity: sk.a, background: `linear-gradient(to bottom, ${sk.top} 0%, ${sk.bot} 62%, ${sk.fog} 100%)`}} /> : null}
		{sounds}
		<Stage e={{...e, look: 'toon', toonBands: (e.toonBands as number[]) ?? [55, 150, 255], toonSat: (e.toonSat as number) ?? 1.18, y: (e.y as number) ?? 960}} h={H} cam={cam} texts={texts}>
			<fog attach="fog" args={[sk.fog, fog[0], fog[1]]} />
			<hemisphereLight args={[sk.hs, sk.hg, sk.hi]} />
			<directionalLight position={[4, 8, 5]} intensity={sk.ki} color={sk.key} {...shadow} />
			<directionalLight position={[-5, 2.5, 4]} intensity={sk.fi} color={sk.fill} />
			<directionalLight position={[-2, 5, -6]} intensity={sk.ri} color={sk.rim} />
			<directionalLight position={[3, 4, -6]} intensity={sk.ri * 0.52} color={sk.rim} />
			{ground === 'floor' ? (
				<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, gy, 0]} receiveShadow userData={{noToon: true}}>
					<circleGeometry args={[60, 64]} />
					<meshStandardMaterial key={surface} color={SURF_COL[surface] ?? sk.floor} roughness={0.95} map={surface === 'grid' ? null : storyTex(surface, 30, 30)} />
				</mesh>
			) : ground === 'water' ? (
				<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, gy + 0.03 * Math.sin(t / 20), 0]} receiveShadow userData={{noToon: true}}>
					<circleGeometry args={[60, 64]} />
					<meshStandardMaterial color={sk.water} roughness={0.35} map={waterTex} />
				</mesh>
			) : null}
			{ground === 'floor' && surface === 'grid' ? <gridHelper key={sk.grid} args={[120, 60, sk.grid, sk.grid]} position={[0, gy + 0.005, 0]} /> : null}
			{esc ? <StorySet kind={esc} t={t} gy={gy} accent={c.accent} accent2={c.accent2} floor={sk.floor} /> : null}
			{objs}
		</Stage>
		</>
	);
};
