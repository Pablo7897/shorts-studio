import React, {useId} from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {clamp, cueFrame, useColors, useMouth, useScene} from './core';
import {Item} from './items';

/*
 * Rigged 2D "monigote". Angles in degrees: 0 = pointing down, 90 = screen right, 180 = up, -90 = screen left.
 * Elbow/knee angles are relative to the upper limb. L/R = screen left/right.
 *
 * v2 (02/12/2026): cel-shading (hard-stop gradients + shade/highlight strokes on every limb),
 * tapered forearms and calves, ground-locked legs (bent knees lower the body instead of lifting the feet),
 * spring physics on every pose change (anticipation dip before, squash & stretch after, head and forearm
 * follow-through), dynamic brows that blend between faces and lift while talking, visemes, headband tails.
 * The outer box (460 x 700 at scale 1, feet at (x, y)) is unchanged, so layouts and make.py checks still hold.
 */
type Pose = {lA: number; lE: number; rA: number; rE: number; lH: number; lK: number; rH: number; rK: number; lean: number; tilt: number; y: number};

const P = (p: Partial<Pose>): Pose => ({lA: -12, lE: 10, rA: 12, rE: -10, lH: -5, lK: 3, rH: 5, rK: -3, lean: 0, tilt: 0, y: 0, ...p});

export const POSES: Record<string, Pose> = {
	idle: P({}),
	wave: P({rA: 140, rE: 30, tilt: -4}),
	cheer: P({lA: -155, lE: -5, rA: 155, rE: 5, y: -16, lH: -12, rH: 12, tilt: 0}),
	flex: P({lA: -100, lE: -80, rA: 100, rE: 80, lH: -12, rH: 12}),
	point: P({rA: 128, rE: 12, tilt: -5}),
	pointSide: P({rA: 95, rE: 0, lean: 3}),
	pointLeft: P({lA: -95, lE: 0, lean: -3}),
	shrug: P({lA: -45, lE: -100, rA: 45, rE: 100, tilt: 8, y: -4}),
	think: P({rA: -20, rE: -143, lA: -10, lE: 70, tilt: 8}),
	hold: P({lA: -25, lE: 127, rA: 25, rE: -127}),
	present: P({rA: 62, rE: 38, tilt: -6}),
	drink: P({rA: -10, rE: -155, tilt: -10}),
	lift: P({lA: -150, lE: -25, rA: 150, rE: 25, lH: -14, rH: 14, lK: 6, rK: -6}),
	confused: P({lA: -30, lE: -125, rA: 12, rE: -10, tilt: 12}),
	stop: P({rA: 80, rE: 85, tilt: -3}),
	facepalm: P({rA: -25, rE: -150, tilt: 14, lean: 4}),
	// v2 poses
	squat: P({lA: -62, lE: -78, rA: 62, rE: 78, lH: -52, lK: 92, rH: 52, rK: -92, tilt: 0}),
	brace: P({lA: -38, lE: -18, rA: 38, rE: 18, lH: -16, lK: 34, rH: 16, rK: -34, tilt: 2}), // low, about to lift
	curl: P({lA: -10, lE: 150, rA: 10, rE: -150, lH: -8, rH: 8}),
	press: P({lA: -120, lE: -60, rA: 120, rE: 60, lH: -10, rH: 10}), // weight at shoulder height, before pushing up
};

export type MascotKind = {skin: string; top: string; bottom: string; shoe: string; band?: string; hair: string; glasses?: boolean; cap?: boolean; helmet?: string; specs?: boolean; buff?: boolean; curly?: boolean; street?: boolean; long?: boolean; zip?: string};

// Supporting cast of the GTA channels (02/12/2026): before, `person`, `worker` and `scientist` looked exactly
// the same as in the gym channels, so both channels seemed to share characters. In GTA they now have their own
// Vice-style look: long trousers, no gym shorts, other colours and hair.
const GTA_CAST: Record<string, MascotKind> = {
	// local in a teal zip-up tracksuit jacket (long sleeves), black joggers and white sneakers
	person: {skin: '#D79A6E', top: '#1FB5B5', bottom: '#1C1C28', shoe: '#FFFFFF', hair: '#15131A', long: true, zip: '#FFFFFF'},
	// road worker: yellow work shirt, white helmet, dark trousers
	worker: {skin: '#7A4A30', top: '#FFD23C', bottom: '#2B2B33', shoe: '#3A2A1E', hair: '#15131A', helmet: '#FFFFFF', long: true},
	// insider / analyst: purple blazer, grey hair, glasses
	scientist: {skin: '#F0C3A0', top: '#3E2F66', bottom: '#2A2440', shoe: '#14121C', hair: '#A3A3B5', specs: true, long: true},
};
export const KNOWN_KINDS = ['worker', 'scientist', 'person', 'gta', 'gym'];

const kindFor = (name: string, accent: string, accent2: string, gtaChannel = false): MascotKind => {
	if (gtaChannel && GTA_CAST[name]) return GTA_CAST[name];
	switch (name) {
		case 'worker':
			return {skin: '#E9B48E', top: '#FF8A1F', bottom: '#2B3A67', shoe: '#5A3A22', hair: '#2A1E1A', helmet: '#FFD23C'};
		case 'scientist':
			return {skin: '#F1C6A4', top: '#F4F6FB', bottom: '#3A4466', shoe: '#22252F', hair: '#6B4A2E', specs: true};
		case 'person':
			return {skin: '#D9A07A', top: '#4DA3FF', bottom: '#2E2F45', shoe: '#FFFFFF', hair: '#1D1A22'};
		case 'gta':
			// original streetwear character: oversized tee, baggy jeans, sneakers, chain, cap, short faded hair
			return {skin: '#8A5636', top: '#F4F6FB', bottom: '#3B5BA5', shoe: '#FFFFFF', hair: '#15131A', cap: true, glasses: true, band: accent, buff: true, street: true};
		case 'gym':
		default:
			return {skin: '#F6C49D', top: accent, bottom: '#23263D', shoe: '#FFFFFF', band: accent2, hair: '#2A1E1A', buff: true};
	}
};

type Ev = {pose?: string; face?: string; at?: string | number};

const O = '#0B0B14';
const rad = (a: number) => (a * Math.PI) / 180;
const dir = (a: number): [number, number] => [Math.sin(rad(a)), Math.cos(rad(a))];

/** darken (t > 0) or lighten (t < 0) a #RRGGBB colour */
const shade = (hex: string, t: number) => {
	const h = hex.replace('#', '');
	if (h.length !== 6) return hex;
	const n = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
	const m = n.map((v) => Math.round(t >= 0 ? v * (1 - t) : v + (255 - v) * -t));
	return `#${m.map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0')).join('')}`;
};

const Limb: React.FC<{x: number; y: number; a: number; b: number; l1: number; l2: number; w: number; color: string; cover?: string; coverPart?: number; bulge?: number; bulge2?: number; taper?: number}> = ({
	x,
	y,
	a,
	b,
	l1,
	l2,
	w,
	color,
	cover,
	coverPart = 0.5,
	bulge = 0,
	bulge2 = 0,
	taper = 0.88,
}) => {
	const [dx, dy] = dir(a);
	const ex = x + dx * l1;
	const ey = y + dy * l1;
	const [fx, fy] = dir(a + b);
	const hx = ex + fx * l2;
	const hy = ey + fy * l2;
	const up = `M ${x} ${y} L ${ex} ${ey}`;
	const low = `M ${ex} ${ey} L ${hx} ${hy}`;
	const d = `M ${x} ${y} L ${ex} ${ey} L ${hx} ${hy}`;
	const w2 = w * taper;
	const dark = shade(color, 0.2);
	const bx = x + dx * l1 * 0.5;
	const byy = y + dy * l1 * 0.5;
	const cx2 = ex + fx * l2 * 0.36;
	const cy2 = ey + fy * l2 * 0.36;
	const bend = Math.abs(b) > 35;
	return (
		<g>
			{/* outline */}
			<path d={up} stroke={O} strokeWidth={w + 12} strokeLinecap="round" fill="none" />
			<path d={low} stroke={O} strokeWidth={w2 + 12} strokeLinecap="round" fill="none" />
			{bulge > 0 ? <circle cx={bx} cy={byy} r={w * 0.5 + bulge + 6} fill={O} /> : null}
			{bulge2 > 0 ? <circle cx={cx2} cy={cy2} r={w2 * 0.5 + bulge2 + 6} fill={O} /> : null}
			{/* fill */}
			<path d={up} stroke={color} strokeWidth={w} strokeLinecap="round" fill="none" />
			<path d={low} stroke={color} strokeWidth={w2} strokeLinecap="round" fill="none" />
			<circle cx={ex} cy={ey} r={w * 0.47} fill={color} />
			{bulge > 0 ? <circle cx={bx + dy * bulge * 0.3} cy={byy - dx * bulge * 0.3} r={w * 0.5 + bulge} fill={color} /> : null}
			{bulge2 > 0 ? <circle cx={cx2} cy={cy2} r={w2 * 0.5 + bulge2} fill={color} /> : null}
			{/* cel shade (light from the top-left) and a soft highlight */}
			<g transform={`translate(${w * 0.2} ${w * 0.08})`}>
				<path d={d} stroke={dark} strokeWidth={w2 * 0.42} strokeLinecap="round" strokeLinejoin="round" fill="none" opacity={0.75} />
			</g>
			{bulge > 0 ? <circle cx={bx + dy * bulge * 0.3 + w * 0.18} cy={byy - dx * bulge * 0.3 + w * 0.16} r={(w * 0.5 + bulge) * 0.55} fill={dark} opacity={0.6} /> : null}
			{bulge2 > 0 ? <circle cx={cx2 + w2 * 0.18} cy={cy2 + 4} r={(w2 * 0.5 + bulge2) * 0.5} fill={dark} opacity={0.6} /> : null}
			<g transform={`translate(${-w * 0.2} ${-w * 0.06})`}>
				<path d={up} stroke="#FFFFFF" strokeWidth={w * 0.15} strokeLinecap="round" fill="none" opacity={0.28} />
			</g>
			{bulge > 0 ? <circle cx={bx + dy * bulge * 0.3 - w * 0.2} cy={byy - dx * bulge * 0.3 - w * 0.18} r={w * 0.13} fill="#FFFFFF" opacity={0.35} /> : null}
			{/* joint crease when bent */}
			{bend ? <circle cx={ex} cy={ey} r={w * 0.18} fill="none" stroke={dark} strokeWidth={4} strokeDasharray={`${w * 0.3} ${w * 2}`} transform={`rotate(${-a - b / 2 + 90} ${ex} ${ey})`} opacity={0.8} /> : null}
			{cover && coverPart >= 1 ? (
				// full-length sleeve / trouser leg (baggy)
				<>
					<path d={d} stroke={O} strokeWidth={w + 24} strokeLinecap="round" strokeLinejoin="round" fill="none" />
					<path d={d} stroke={cover} strokeWidth={w + 12} strokeLinecap="round" strokeLinejoin="round" fill="none" />
					<g transform={`translate(${w * 0.22} 0)`}>
						<path d={d} stroke={shade(cover, 0.2)} strokeWidth={w * 0.45} strokeLinecap="round" strokeLinejoin="round" fill="none" opacity={0.7} />
					</g>
				</>
			) : cover ? (
				<>
					<path d={`M ${x} ${y} L ${x + dx * l1 * coverPart} ${y + dy * l1 * coverPart}`} stroke={cover} strokeWidth={w + 10} strokeLinecap="round" fill="none" />
					<g transform={`translate(${w * 0.22} 0)`}>
						<path d={`M ${x} ${y} L ${x + dx * l1 * coverPart} ${y + dy * l1 * coverPart}`} stroke={shade(cover, 0.22)} strokeWidth={w * 0.4} strokeLinecap="round" fill="none" opacity={0.7} />
					</g>
				</>
			) : null}
		</g>
	);
};

const end = (x: number, y: number, a: number, b: number, l1: number, l2: number): [number, number] => {
	const [dx, dy] = dir(a);
	const [fx, fy] = dir(a + b);
	return [x + dx * l1 + fx * l2, y + dy * l1 + fy * l2];
};

const mix = (p: Pose, q: Pose, t: number): Pose => {
	const o = {} as Pose;
	(Object.keys(p) as (keyof Pose)[]).forEach((k) => (o[k] = p[k] + (q[k] - p[k]) * t));
	return o;
};

// [leftY, leftRot, rightY, rightRot]
const BROWS: Record<string, [number, number, number, number]> = {
	happy: [-312, -6, -312, 6],
	surprised: [-326, -10, -326, 10],
	confused: [-322, -14, -304, 12],
	think: [-306, 8, -322, 10],
	determined: [-304, 18, -304, -18],
	sad: [-310, -18, -310, 18],
	worried: [-318, -16, -318, 16],
	shock: [-330, -10, -330, 10],
	sleep: [-302, 0, -302, 0],
	effort: [-302, 24, -302, -24],
	proud: [-318, -4, -310, 12],
};

export type MascotProps = {
	x: number; // ground position (feet), composition px
	y: number;
	scale?: number;
	kind?: string;
	poses?: Ev[]; // [{pose:'cheer', at:'cien'}]
	faces?: Ev[]; // [{face:'surprised', at:'cien'}]
	item?: string; // held in the screen-right hand
	itemBoth?: string; // held with both hands in front (use pose "hold")
	itemScale?: number;
	itemLevel?: number;
	look?: number; // -1..1 pupils
	talk?: boolean;
	enter?: boolean;
	flip?: boolean;
	delay?: number;
	walk?: boolean; // swing legs and arms
	rotate?: number; // whole body, e.g. -90 lying in bed
};

const ANT = 6; // anticipation frames before every pose change
const STAND = 92 * Math.cos(rad(5)) + 86 * Math.cos(rad(2)); // hip-to-foot height of the idle pose

export const Mascot: React.FC<MascotProps> = ({
	x,
	y,
	scale = 1,
	kind,
	poses = [{pose: 'idle'}],
	faces = [{face: 'happy'}],
	item,
	itemBoth,
	itemScale = 1,
	itemLevel = 1,
	look = 0,
	talk = true,
	enter = true,
	flip = false,
	delay = 0,
	walk = false,
	rotate = 0,
}) => {
	const frame = useCurrentFrame() - delay;
	const {fps} = useVideoConfig();
	const {scene, lead, channel} = useScene();
	const c = useColors();
	// an unknown kind falls back to this channel's own mascot (before, it fell back to the gym mascot everywhere)
	const kname = kind && KNOWN_KINDS.includes(kind) ? kind : channel.mascot;
	const k = kindFor(kname, c.accent, c.accent2, channel.mascot === 'gta');
	const id = useId().replace(/:/g, '');
	const speaking = useMouth();
	const mouth = talk ? speaking : 0;

	// ---- pose timeline with physics
	const evs = poses.map((e) => ({name: e.pose ?? 'idle', f: cueFrame(scene, lead, e.at, 0)})).sort((a, b) => a.f - b.f);
	const sprAt = (fr: number) => spring({frame: fr, fps, config: {damping: 11, stiffness: 160, mass: 0.6}});
	const poseAt = (fr: number): {pose: Pose; crouch: number; t: number} => {
		let pose = POSES[evs[0].name] ?? POSES.idle;
		let crouch = 0;
		let t = 1;
		for (let i = 0; i < evs.length; i++) {
			const cur = POSES[evs[i].name] ?? POSES.idle;
			const instant = i === 0 && evs[i].f <= 0;
			if (fr < evs[i].f) {
				// anticipation: dip and move slightly the "wrong" way just before the change
				if (!instant) {
					const a = interpolate(fr, [evs[i].f - ANT, evs[i].f], [0, 1], clamp);
					const s = Math.sin((a * Math.PI) / 2);
					pose = mix(pose, cur, -0.14 * s);
					crouch = 12 * s;
				}
				break;
			}
			const prev = i === 0 ? POSES.idle : POSES[evs[i - 1].name] ?? POSES.idle;
			t = instant ? 1 : sprAt(fr - evs[i].f);
			const rel = instant ? 0 : Math.max(0, 1 - (fr - evs[i].f) / 5);
			pose = mix(prev, cur, t - 0.14 * rel);
			crouch = 12 * rel;
		}
		return {pose, crouch, t};
	};
	const now = poseAt(frame);
	const past = poseAt(frame - 3);
	let pose = now.pose;
	const vel = now.t - poseAt(frame - 1).t; // spring speed of the latest change

	const fevs = faces.map((e) => ({name: e.face ?? 'happy', f: cueFrame(scene, lead, e.at, 0)})).sort((a, b) => a.f - b.f);
	let face = fevs[0].name;
	let prevFace = face;
	let faceF = -999;
	for (const e of fevs)
		if (frame >= e.f) {
			if (e.name !== face) {
				prevFace = face;
				faceF = e.f;
			}
			face = e.name;
		}
	const ft = faceF < -900 ? 1 : spring({frame: frame - faceF, fps, config: {damping: 10, stiffness: 190, mass: 0.5}});

	if (walk) {
		const sw = Math.sin(frame / 3.2);
		pose = {...pose, lH: -5 + sw * 22, rH: 5 - sw * 22, lK: Math.max(0, -sw) * 30, rK: -Math.max(0, sw) * 30, y: pose.y - Math.abs(sw) * 8};
	}
	// follow-through: forearms trail the upper arm, the head lags the body
	pose = {...pose, lE: pose.lE + (past.pose.lA - now.pose.lA) * 0.2, rE: pose.rE + (past.pose.rA - now.pose.rA) * 0.2};
	const headLagT = (past.pose.lean - now.pose.lean) * 1.4 + (past.pose.tilt - now.pose.tilt) * 0.5 + (past.pose.lA + past.pose.rA - now.pose.lA - now.pose.rA) * 0.04;
	const headLagY = (past.pose.y - now.pose.y) * 0.45 + (past.crouch - now.crouch) * 0.5;

	// knees bend with the crouch; the body drops so the feet stay on the floor (ground lock)
	const crouch = now.crouch;
	pose = {...pose, lK: pose.lK + crouch * 1.6, rK: pose.rK - crouch * 1.6, lH: pose.lH - crouch * 0.6, rH: pose.rH + crouch * 0.6};
	const footRel = (a: number, b: number) => 92 * Math.cos(rad(a)) + 86 * Math.cos(rad(a + b));
	const dip = rotate ? 0 : Math.max(0, STAND - Math.max(footRel(pose.lH, pose.lK), footRel(pose.rH, pose.rK)));

	// ---- idle life
	const breathe = Math.sin(frame / 8);
	const sway = Math.sin(frame / 41) * 1.2; // slow weight shift
	const bob = breathe * 4 + mouth * 3;
	const ent = enter ? spring({frame, fps, config: {damping: 10, stiffness: 140, mass: 0.7}}) : 1;
	const enterY = interpolate(ent, [0, 1], [260, 0]);
	const blink = frame % 84 < 3 || (frame + 40) % 131 < 3;

	// squash & stretch: stretch while the spring is fast, squash in the anticipation crouch / on landing
	const sy = Math.max(0.92, Math.min(1.08, 1 + Math.max(-0.06, Math.min(0.07, vel * 0.35)) - crouch * 0.003 - (enter ? Math.max(0, (ent - 1) * 0.25) : 0)));
	const sx = 1 - (sy - 1) * 0.6;

	const by = pose.y + bob - 3 + dip;
	const shoulderY = -186 + by;
	const sw = k.buff ? 96 : 74;
	const armW = k.buff ? 40 : 32;
	const legW = k.buff ? 44 : 38;
	const sL: [number, number] = [-sw, shoulderY];
	const sR: [number, number] = [sw, shoulderY];
	const lA = pose.lA - breathe * 2;
	const rA = pose.rA + breathe * 2;
	const hL = end(sL[0], sL[1], lA, pose.lE, 82, 78);
	const hR = end(sR[0], sR[1], rA, pose.rE, 82, 78);
	const bulge = (a: number, e: number) => Math.max(0, Math.min(1, Math.abs(e) / 90)) * 10 * (Math.abs(a) > 60 ? 1 : 0.5) * (k.buff ? 1.4 : 1) + (k.buff ? 8 : 0);

	const headY = -278 + by;
	const saccade = Math.sin(frame / 53) > 0.75 ? 3 : Math.sin(frame / 53) < -0.8 ? -3 : 0;
	const ex = look * 6 + saccade;

	// brows blend between faces, lift a little on stressed syllables
	const bA = BROWS[prevFace] ?? BROWS.happy;
	const bB = BROWS[face] ?? BROWS.happy;
	const lift = -mouth * 5 + Math.sin(frame / 37) * 1.2;
	const [bly, blr, bry, brr] = bA.map((v, i) => v + (bB[i] - v) * ft + (i % 2 === 0 ? lift : 0)) as [number, number, number, number];
	const facePop = 1 + (1 - Math.min(1, ft)) * 0.06; // the head "pops" when the expression changes

	const skinD = shade(k.skin, 0.16);
	const skinL = shade(k.skin, -0.25);
	const topD = shade(k.top, 0.24);
	const topL = shade(k.top, -0.18);
	const effort = face === 'effort';

	const mouthShape = () => {
		const my = headY + 36;
		if (effort)
			return (
				<g>
					<rect x={-22} y={my - 9} width={44} height={20} rx={8} fill="#FFFFFF" stroke={O} strokeWidth={5} />
					<line x1={-22} x2={22} y1={my + 1} y2={my + 1} stroke={O} strokeWidth={3} />
					{[-11, 0, 11].map((tx) => (
						<line key={tx} x1={tx} x2={tx} y1={my - 8} y2={my + 10} stroke={O} strokeWidth={3} />
					))}
				</g>
			);
		if (mouth > 0.01) {
			// simple visemes: width and height trade off syllable to syllable
			const ph = 0.5 + 0.5 * Math.sin(frame * 0.9);
			const rx = 13 + 8 * (1 - mouth) * ph + 3;
			const ry = 4 + mouth * 13;
			return (
				<g>
					<ellipse cx={0} cy={my} rx={rx} ry={ry} fill="#5A1220" stroke={O} strokeWidth={5} />
					{ry > 8 ? <rect x={-rx * 0.6} y={my - ry + 2} width={rx * 1.2} height={Math.min(7, ry * 0.4)} rx={3} fill="#FFFFFF" /> : null}
					<ellipse cx={0} cy={my + 2 + mouth * 6} rx={rx * 0.55} ry={3 + mouth * 4} fill="#FF7A8A" />
				</g>
			);
		}
		switch (face) {
			case 'surprised':
				return <ellipse cx={0} cy={my} rx={12} ry={15} fill="#5A1220" stroke={O} strokeWidth={5} />;
			case 'shock':
				return <ellipse cx={0} cy={my + 4} rx={18} ry={22} fill="#5A1220" stroke={O} strokeWidth={5} />;
			case 'sleep':
				return <ellipse cx={0} cy={my + 2} rx={7} ry={6} fill="#5A1220" stroke={O} strokeWidth={4} />;
			case 'worried':
				return <path d={`M -18 ${my + 4} Q -9 ${my - 4} 0 ${my + 4} T 18 ${my + 4}`} stroke={O} strokeWidth={6} fill="none" strokeLinecap="round" />;
			case 'confused':
				return <path d={`M -18 ${my} Q -9 ${my - 8} 0 ${my} T 18 ${my}`} stroke={O} strokeWidth={6} fill="none" strokeLinecap="round" />;
			case 'think':
				return <path d={`M -10 ${my + 2} L 14 ${my - 3}`} stroke={O} strokeWidth={6} strokeLinecap="round" />;
			case 'determined':
				return <path d={`M -18 ${my} Q 0 ${my + 10} 18 ${my - 4}`} stroke={O} strokeWidth={6} fill="none" strokeLinecap="round" />;
			case 'proud':
				return <path d={`M -16 ${my + 2} Q 6 ${my + 14} 22 ${my - 8}`} stroke={O} strokeWidth={6} fill="none" strokeLinecap="round" />;
			case 'sad':
				return <path d={`M -18 ${my + 8} Q 0 ${my - 8} 18 ${my + 8}`} stroke={O} strokeWidth={6} fill="none" strokeLinecap="round" />;
			default:
				return (
					<g>
						<path d={`M -22 ${my - 6} Q 0 ${my + 18} 22 ${my - 6} Z`} fill="#5A1220" stroke={O} strokeWidth={5} strokeLinejoin="round" />
						<path d={`M -16 ${my - 4} Q 0 ${my + 1} 16 ${my - 4} Z`} fill="#FFFFFF" />
					</g>
				);
		}
	};

	const eyeOpen = face === 'determined' ? 0.72 : face === 'proud' ? 0.5 : face === 'surprised' || face === 'shock' ? 1.15 : 1;

	const holdItem = itemBoth ?? null;
	const overhead = (hL[1] + hR[1]) / 2 < shoulderY - 40;
	const holdEl = holdItem ? (
		<g transform={`translate(${(hL[0] + hR[0]) / 2} ${(hL[1] + hR[1]) / 2 - (overhead ? 6 : 30)})`}>
			<Item name={holdItem} scale={itemScale} accent={c.accent} accent2={c.accent2} level={itemLevel} />
		</g>
	) : null;
	const hip: [number, number] = [0, (pose.y + bob - 3) * 0.3 + dip];
	const band = !k.cap && !!k.band;
	const flutter = Math.sin(frame / 3.5) * 7 + headLagT * 2;

	return (
		<div
			style={{
				position: 'absolute',
				left: x - 230 * scale,
				top: y - 660 * scale + enterY,
				width: 460 * scale,
				height: 700 * scale,
				transform: `${flip ? 'scaleX(-1) ' : ''}rotate(${rotate}deg)`,
				transformOrigin: '50% 90%',
			}}
		>
			<svg viewBox="-230 -460 460 700" width={460 * scale} height={700 * scale} style={{overflow: 'visible'}}>
				<defs>
					<clipPath id={`head${id}`}>
						<circle cx={0} cy={headY} r={66} />
					</clipPath>
					{/* cel-shaded tank top: light band, base colour, hard-edged shadow on the right */}
					<linearGradient id={`top${id}`} x1="0" y1="0" x2="1" y2="0.25">
						<stop offset="0" stopColor={topL} />
						<stop offset="0.22" stopColor={k.top} />
						<stop offset="0.64" stopColor={k.top} />
						<stop offset="0.645" stopColor={topD} />
						<stop offset="1" stopColor={topD} />
					</linearGradient>
					<radialGradient id={`delt${id}`} cx="0.36" cy="0.32" r="0.75">
						<stop offset="0" stopColor={skinL} />
						<stop offset="0.3" stopColor={k.skin} />
						<stop offset="0.62" stopColor={k.skin} />
						<stop offset="0.63" stopColor={skinD} />
						<stop offset="1" stopColor={skinD} />
					</radialGradient>
					<linearGradient id={`trap${id}`} x1="0" y1="0" x2="1" y2="0">
						<stop offset="0" stopColor={k.skin} />
						<stop offset="0.6" stopColor={k.skin} />
						<stop offset="0.61" stopColor={skinD} />
						<stop offset="1" stopColor={skinD} />
					</linearGradient>
					<linearGradient id={`shorts${id}`} x1="0" y1="0" x2="1" y2="0">
						<stop offset="0" stopColor={shade(k.bottom, -0.15)} />
						<stop offset="0.6" stopColor={k.bottom} />
						<stop offset="0.61" stopColor={shade(k.bottom, 0.3)} />
						<stop offset="1" stopColor={shade(k.bottom, 0.3)} />
					</linearGradient>
				</defs>
				{/* shadow */}
				<ellipse cx={0} cy={200} rx={120 + pose.y * 1.5 + dip * 0.3} ry={18} fill="rgba(0,0,0,0.35)" />
				<g transform={`translate(0 200) scale(${sx} ${sy}) translate(0 -200) rotate(${pose.lean + sway} 0 0)`}>
					{/* legs (calves on athletic characters) */}
					<Limb x={-30} y={hip[1] + 6} a={pose.lH} b={pose.lK} l1={92} l2={86} w={legW} color={k.skin} cover={k.bottom} coverPart={k.street || k.long ? 1 : 0.55} bulge2={k.buff && !k.street ? 7 : 0} taper={0.86} />
					<Limb x={30} y={hip[1] + 6} a={pose.rH} b={pose.rK} l1={92} l2={86} w={legW} color={k.skin} cover={k.bottom} coverPart={k.street || k.long ? 1 : 0.55} bulge2={k.buff && !k.street ? 7 : 0} taper={0.86} />
					{[
						[-30, pose.lH, pose.lK, -1],
						[30, pose.rH, pose.rK, 1],
					].map(([lx, a, b, s]) => {
						const [fx, fy] = end(lx, hip[1] + 6, a, b, 92, 86);
						return (
							<g key={s}>
								<ellipse cx={fx + s * 12} cy={fy + 10} rx={32} ry={16} fill={k.shoe} stroke={O} strokeWidth={6} />
								<path d={`M ${fx + s * 12 - 26} ${fy + 16} Q ${fx + s * 12} ${fy + 26} ${fx + s * 12 + 26} ${fy + 16}`} stroke={shade(k.shoe, 0.25)} strokeWidth={6} fill="none" strokeLinecap="round" />
								{kname === 'gym' ? <path d={`M ${fx + s * 12 - 8} ${fy + 2} l 16 6`} stroke={c.accent} strokeWidth={5} strokeLinecap="round" /> : null}
							</g>
						);
					})}
					{/* shorts */}
					<path d={`M -56 ${hip[1] - 22} L 56 ${hip[1] - 22} L 60 ${hip[1] + 26} L -60 ${hip[1] + 26} Z`} fill={`url(#shorts${id})`} stroke={O} strokeWidth={6} strokeLinejoin="round" />
					<line x1={0} x2={0} y1={hip[1] + 2} y2={hip[1] + 24} stroke={O} strokeWidth={4} opacity={0.5} />
					{/* torso */}
					{k.street ? (
						<>
							{/* oversized boxy tee with a round collar and a chain */}
							<path
								d={`M -${sw + 6} ${shoulderY - 10} Q 0 ${shoulderY - 30} ${sw + 6} ${shoulderY - 10} L ${sw - 10} ${hip[1] + 4} Q 0 ${hip[1] + 14} -${sw - 10} ${hip[1] + 4} Z`}
								fill={`url(#top${id})`}
								stroke={O}
								strokeWidth={7}
								strokeLinejoin="round"
							/>
							<path d={`M -30 ${shoulderY - 20} Q 0 ${shoulderY + 6} 30 ${shoulderY - 20}`} stroke={O} strokeWidth={6} fill="none" strokeLinecap="round" />
							<path d={`M -24 ${shoulderY - 14} Q 0 ${shoulderY + 44} 24 ${shoulderY - 14}`} stroke="#FFC93C" strokeWidth={7} fill="none" strokeLinecap="round" strokeDasharray="2 9" />
							<path d={`M -${sw - 30} ${hip[1] - 30} L -${sw - 22} ${hip[1] - 4}`} stroke="rgba(0,0,0,0.18)" strokeWidth={6} strokeLinecap="round" />
							<path d={`M ${sw - 30} ${hip[1] - 30} L ${sw - 22} ${hip[1] - 4}`} stroke="rgba(0,0,0,0.18)" strokeWidth={6} strokeLinecap="round" />
						</>
					) : k.buff ? (
						<>
							{/* traps + V-shaped tank top, wide shoulders and narrow waist */}
							<path d={`M -40 ${headY + 66} Q -70 ${shoulderY - 30} -${sw + 8} ${shoulderY - 4} L ${sw + 8} ${shoulderY - 4} Q 70 ${shoulderY - 30} 40 ${headY + 66} Z`} fill={`url(#trap${id})`} stroke={O} strokeWidth={7} strokeLinejoin="round" />
							<path
								d={`M -${sw - 4} ${shoulderY - 8} Q -60 ${shoulderY - 20} -34 ${shoulderY - 18} Q 0 ${shoulderY + 6} 34 ${shoulderY - 18} Q 60 ${shoulderY - 20} ${sw - 4} ${shoulderY - 8} Q ${sw - 20} ${shoulderY + 70} 50 ${hip[1] - 14} Q 0 ${hip[1] - 4} -50 ${hip[1] - 14} Q -${sw - 20} ${shoulderY + 70} -${sw - 4} ${shoulderY - 8} Z`}
								fill={`url(#top${id})`}
								stroke={O}
								strokeWidth={7}
								strokeLinejoin="round"
							/>
							{/* pecs, with a soft shadow under each */}
							<path d={`M -66 ${shoulderY + 40} Q -34 ${shoulderY + 62} -4 ${shoulderY + 42}`} stroke="rgba(0,0,0,0.35)" strokeWidth={6} fill="none" strokeLinecap="round" />
							<path d={`M 66 ${shoulderY + 40} Q 34 ${shoulderY + 62} 4 ${shoulderY + 42}`} stroke="rgba(0,0,0,0.35)" strokeWidth={6} fill="none" strokeLinecap="round" />
							<path d={`M -60 ${shoulderY + 48} Q -34 ${shoulderY + 64} -8 ${shoulderY + 50}`} stroke="rgba(0,0,0,0.12)" strokeWidth={10} fill="none" strokeLinecap="round" />
							<path d={`M 60 ${shoulderY + 48} Q 34 ${shoulderY + 64} 8 ${shoulderY + 50}`} stroke="rgba(0,0,0,0.12)" strokeWidth={10} fill="none" strokeLinecap="round" />
							{/* abs through the fabric + obliques */}
							{[0, 1].map((r) => (
								<g key={r} stroke="rgba(0,0,0,0.16)" strokeWidth={4} strokeLinecap="round" fill="none">
									<path d={`M -24 ${shoulderY + 122 + r * 22} Q -12 ${shoulderY + 126 + r * 22} -3 ${shoulderY + 122 + r * 22}`} />
									<path d={`M 24 ${shoulderY + 122 + r * 22} Q 12 ${shoulderY + 126 + r * 22} 3 ${shoulderY + 122 + r * 22}`} />
								</g>
							))}
							<path d={`M 0 ${shoulderY + 110} L 0 ${hip[1] - 18}`} stroke="rgba(0,0,0,0.14)" strokeWidth={4} />
							<path d={`M -${sw - 22} ${shoulderY + 70} Q -56 ${hip[1] - 50} -48 ${hip[1] - 20}`} stroke="rgba(255,255,255,0.22)" strokeWidth={6} fill="none" strokeLinecap="round" />
						</>
					) : (
						<>
							<path
								d={`M -82 ${shoulderY - 10} Q 0 ${shoulderY - 26} 82 ${shoulderY - 10} L 56 ${hip[1] - 14} Q 0 ${hip[1] - 4} -56 ${hip[1] - 14} Z`}
								fill={`url(#top${id})`}
								stroke={O}
								strokeWidth={7}
								strokeLinejoin="round"
							/>
							{k.zip ? (
								<>
									{/* tracksuit jacket: high collar, zip, side stripes and elastic hem */}
									<path d={`M -34 ${shoulderY - 18} L -30 ${shoulderY + 6} L 30 ${shoulderY + 6} L 34 ${shoulderY - 18}`} fill={shade(k.top, 0.18)} stroke={O} strokeWidth={5} strokeLinejoin="round" />
									<line x1={0} x2={0} y1={shoulderY + 6} y2={hip[1] - 12} stroke={k.zip} strokeWidth={5} />
									<circle cx={0} cy={shoulderY + 22} r={5} fill={k.zip} stroke={O} strokeWidth={2} />
									<path d={`M -70 ${shoulderY + 4} L -50 ${hip[1] - 16}`} stroke={k.zip} strokeWidth={6} strokeLinecap="round" />
									<path d={`M 70 ${shoulderY + 4} L 50 ${hip[1] - 16}`} stroke={k.zip} strokeWidth={6} strokeLinecap="round" />
									<path d={`M -56 ${hip[1] - 22} Q 0 ${hip[1] - 12} 56 ${hip[1] - 22}`} stroke={shade(k.top, 0.3)} strokeWidth={8} fill="none" />
								</>
							) : null}
						</>
					)}
					{kname === 'gym' ? (
						<g transform={`translate(0 ${shoulderY + (k.buff ? 98 : 70)})`}>
							<rect x={-26} y={-5} width={52} height={10} rx={4} fill="#FFFFFF" />
							<rect x={-34} y={-15} width={12} height={30} rx={4} fill="#FFFFFF" />
							<rect x={22} y={-15} width={12} height={30} rx={4} fill="#FFFFFF" />
						</g>
					) : k.street ? null : k.band ? (
						<path d={`M -10 ${shoulderY - 14} L 0 ${shoulderY + 60} L 10 ${shoulderY - 14}`} fill={k.band} stroke={O} strokeWidth={5} />
					) : k.specs ? (
						<path d={`M -30 ${shoulderY - 16} L 0 ${shoulderY + 70} L 30 ${shoulderY - 16}`} fill="none" stroke="#C9CEDF" strokeWidth={6} />
					) : null}
					{/* neck */}
					<rect x={k.buff ? -26 : -18} y={headY + 50} width={k.buff ? 52 : 36} height={30} fill={k.skin} stroke={O} strokeWidth={6} />
					<rect x={k.buff ? -26 : -18} y={headY + 50} width={k.buff ? 52 : 36} height={10} fill={skinD} opacity={0.7} />
					{/* a weight held overhead goes behind the head (arms and hands stay in front) */}
					{holdItem && overhead ? holdEl : null}
					{/* head (lags behind the body, pops on expression changes) */}
					<g transform={`translate(0 ${headLagY}) rotate(${pose.tilt + Math.sin(frame / 14) * 2 + headLagT} 0 ${headY + 60}) translate(0 ${headY + 60}) scale(${1.32 * facePop} ${1.32 * (2 - facePop)}) translate(0 ${-(headY + 60)})`}>
						{/* headband tails flutter behind the head */}
						{band && kname === 'gym' ? (
							<g>
								<path d={`M 52 ${headY - 44} Q 92 ${headY - 52 + flutter} 112 ${headY - 30 + flutter * 1.4} L 104 ${headY - 18 + flutter} Q 86 ${headY - 34 + flutter * 0.6} 54 ${headY - 30} Z`} fill={shade(k.band!, 0.15)} stroke={O} strokeWidth={5} strokeLinejoin="round" />
								<path d={`M 54 ${headY - 38} Q 88 ${headY - 30 - flutter * 0.8} 100 ${headY - 6 - flutter} L 90 ${headY + 2 - flutter} Q 80 ${headY - 20 - flutter * 0.4} 56 ${headY - 28} Z`} fill={k.band} stroke={O} strokeWidth={5} strokeLinejoin="round" />
							</g>
						) : null}
						{k.curly
							? [[-72, -34], [-62, -54], [-76, -10], [72, -34], [62, -54], [76, -10]].map(([cx, cy], i) => (
									<circle key={`c${i}`} cx={cx} cy={headY + cy} r={18} fill={k.hair} stroke={O} strokeWidth={6} />
								))
							: null}
						<circle cx={-64} cy={headY + 4} r={14} fill={k.skin} stroke={O} strokeWidth={6} />
						<circle cx={64} cy={headY + 4} r={14} fill={skinD} stroke={O} strokeWidth={6} />
						<circle cx={0} cy={headY} r={66} fill={k.skin} stroke={O} strokeWidth={7} />
						<g clipPath={`url(#head${id})`}>
							{/* cel shadow crescent on the right / jaw, and a light spot top-left */}
							<circle cx={0} cy={headY} r={70} fill={skinD} />
							<circle cx={-12} cy={headY - 8} r={66} fill={k.skin} />
							<ellipse cx={-30} cy={headY - 30} rx={20} ry={12} fill={skinL} opacity={0.5} />
							{/* cheeks */}
							<ellipse cx={-38} cy={headY + 22} rx={14} ry={8} fill="#FF7A8A" opacity={effort ? 0.7 : 0.3} />
							<ellipse cx={38} cy={headY + 22} rx={14} ry={8} fill="#FF7A8A" opacity={effort ? 0.7 : 0.3} />
							<rect x={-80} y={headY - 90} width={160} height={k.cap ? 50 : 42} fill={k.hair} />
							<rect x={-80} y={headY - 52} width={160} height={6} fill={shade(k.hair, -0.25)} opacity={k.cap ? 0 : 0.6} />
							{k.street ? (
								// short faded hair showing under the cap, above the ears
								<>
									<rect x={-80} y={headY - 52} width={24} height={40} fill={k.hair} />
									<rect x={56} y={headY - 52} width={24} height={40} fill={k.hair} />
								</>
							) : null}
							{k.cap ? <rect x={-80} y={headY - 90} width={160} height={46} fill={k.band} /> : null}
							{!k.cap && k.band ? (
								<>
									<rect x={-80} y={headY - 50} width={160} height={18} fill={k.band} />
									<rect x={20} y={headY - 50} width={60} height={18} fill={shade(k.band, 0.18)} />
									<rect x={-80} y={headY - 48} width={160} height={4} fill="#FFFFFF" opacity={0.35} />
								</>
							) : null}
						</g>
						{k.helmet ? (
							<g>
								<path d={`M -74 ${headY - 10} A 74 74 0 0 1 74 ${headY - 10} Z`} fill={k.helmet} stroke={O} strokeWidth={6} />
								<rect x={-86} y={headY - 18} width={172} height={16} rx={8} fill={k.helmet} stroke={O} strokeWidth={6} />
								<rect x={-8} y={headY - 82} width={16} height={60} rx={6} fill="rgba(255,255,255,0.35)" />
							</g>
						) : null}
						{k.curly
							? [-48, -27, -6].map((cx, i) => <circle key={`f${i}`} cx={cx} cy={headY - 36} r={13} fill={k.hair} stroke={O} strokeWidth={5} />)
							: null}
						{k.cap ? <path d={`M -10 ${headY - 42} L 92 ${headY - 40} Q 96 ${headY - 30} 84 ${headY - 28} L -10 ${headY - 30} Z`} fill={k.band} stroke={O} strokeWidth={6} /> : null}
						<circle cx={0} cy={headY} r={66} fill="none" stroke={O} strokeWidth={7} />
						{/* eyes */}
						{k.glasses ? (
							<g>
								<rect x={-50} y={headY - 18} width={44} height={28} rx={10} fill={O} />
								<rect x={6} y={headY - 18} width={44} height={28} rx={10} fill={O} />
								<line x1={-6} x2={6} y1={headY - 8} y2={headY - 8} stroke={O} strokeWidth={6} />
								<rect x={-42} y={headY - 13} width={12} height={6} rx={3} fill="rgba(255,255,255,0.6)" />
							</g>
						) : (
							[-25, 25].map((exx) => (
								<g key={exx}>
									{face === 'sleep' ? (
										<path d={`M ${exx - 13} ${headY - 2} Q ${exx} ${headY + 8} ${exx + 13} ${headY - 2}`} stroke={O} strokeWidth={5} fill="none" strokeLinecap="round" />
									) : effort ? (
										// squeezed shut: > <
										<path d={exx < 0 ? `M ${exx - 12} ${headY - 14} L ${exx + 10} ${headY - 4} L ${exx - 12} ${headY + 6}` : `M ${exx + 12} ${headY - 14} L ${exx - 10} ${headY - 4} L ${exx + 12} ${headY + 6}`} stroke={O} strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
									) : (
										<>
											<ellipse cx={exx} cy={headY - 4} rx={15} ry={blink ? 2 : 18 * eyeOpen} fill="#FFFFFF" stroke={O} strokeWidth={5} />
											{!blink ? (
												<>
													<circle cx={exx + ex} cy={headY + (face === 'proud' ? 2 : -1)} r={face === 'shock' ? 4 : face === 'proud' ? 5 : 8} fill={O} />
													{face !== 'shock' ? <circle cx={exx + ex - 3} cy={headY - 5} r={2.6} fill="#FFFFFF" /> : null}
												</>
											) : null}
											{face === 'proud' && !blink ? <path d={`M ${exx - 15} ${headY - 6} L ${exx + 15} ${headY - 6}`} stroke={O} strokeWidth={5} strokeLinecap="round" /> : null}
										</>
									)}
									{k.specs ? <circle cx={exx} cy={headY - 4} r={23} fill="none" stroke={O} strokeWidth={5} /> : null}
								</g>
							))
						)}
						{/* brows */}
						{!k.glasses || face !== 'happy' ? (
							<>
								<rect x={-40} y={headY + bly + 278 - 4} width={30} height={8} rx={4} fill={O} transform={`rotate(${blr} -25 ${headY + bly + 278})`} />
								<rect x={10} y={headY + bry + 278 - 4} width={30} height={8} rx={4} fill={O} transform={`rotate(${brr} 25 ${headY + bry + 278})`} />
							</>
						) : null}
						{effort ? <path d={`M -6 ${headY - 46} L 0 ${headY - 40} L 6 ${headY - 46}`} stroke={O} strokeWidth={4} fill="none" opacity={0.6} /> : null}
						{mouthShape()}
						{face === 'worried' || face === 'shock' || effort ? (
							<path d={`M 58 ${headY - 40 + (effort ? (frame % 30) * 1.6 : 0)} Q 70 ${headY - 18 + (effort ? (frame % 30) * 1.6 : 0)} 58 ${headY - 10 + (effort ? (frame % 30) * 1.6 : 0)} Q 46 ${headY - 18 + (effort ? (frame % 30) * 1.6 : 0)} 58 ${headY - 40 + (effort ? (frame % 30) * 1.6 : 0)} Z`} fill="#7FD3FF" stroke={O} strokeWidth={4} opacity={effort ? 1 - (frame % 30) / 34 : 1} />
						) : null}
						{effort ? <path d={`M -62 ${headY - 30 + ((frame + 15) % 30) * 1.4} q 8 14 0 20 q -8 -6 0 -20 Z`} fill="#7FD3FF" stroke={O} strokeWidth={3} opacity={1 - ((frame + 15) % 30) / 34} /> : null}
					</g>
					{face === 'sleep' ? (
						<text x={90} y={headY - 90 - (frame % 45)} fontFamily="Arial Black, Arial" fontWeight={900} fontSize={42 + (frame % 45) / 3} fill="#FFFFFF" opacity={1 - (frame % 45) / 50} stroke={O} strokeWidth={4} paintOrder="stroke">
							Z
						</text>
					) : null}
					{/* effort lines */}
					{effort
						? [-1, 1].map((s) => (
								<g key={s} opacity={0.6 + 0.4 * Math.sin(frame / 2 + s)}>
									<path d={`M ${s * 110} ${headY - 70} l ${s * 22} -14`} stroke="#FFFFFF" strokeWidth={6} strokeLinecap="round" />
									<path d={`M ${s * 118} ${headY - 40} l ${s * 26} -2`} stroke="#FFFFFF" strokeWidth={6} strokeLinecap="round" />
								</g>
							))
						: null}
					{k.buff
						? [sL, sR].map(([sx2, sy2], i) => (
								<g key={i}>
									<circle cx={sx2 + (i ? -6 : 6)} cy={sy2 + 6} r={36} fill={`url(#delt${id})`} stroke={O} strokeWidth={6} />
									<path d={`M ${sx2 + (i ? -6 : 6) - 18} ${sy2 + 26} Q ${sx2 + (i ? -6 : 6)} ${sy2 + 36} ${sx2 + (i ? -6 : 6) + 18} ${sy2 + 26}`} stroke={skinD} strokeWidth={4} fill="none" opacity={0.8} />
								</g>
							))
						: null}
					{/* arms (in front of the body) */}
					<Limb x={sL[0]} y={sL[1]} a={lA} b={pose.lE} l1={82} l2={78} w={armW} color={k.skin} bulge={bulge(pose.lA, pose.lE)} cover={!k.buff && (k.cap || k.helmet || k.specs || k.zip) ? k.top : undefined} coverPart={k.zip ? 1 : 0.6} />
					<Limb x={sR[0]} y={sR[1]} a={rA} b={pose.rE} l1={82} l2={78} w={armW} color={k.skin} bulge={bulge(pose.rA, pose.rE)} cover={!k.buff && (k.cap || k.helmet || k.specs || k.zip) ? k.top : undefined} coverPart={k.zip ? 1 : 0.6} />
					{holdItem && !overhead ? holdEl : null}
					{item ? (
						<g transform={`translate(${hR[0]} ${hR[1] - 40 * itemScale})`}>
							<Item name={item} scale={itemScale} accent={c.accent} accent2={c.accent2} level={itemLevel} />
						</g>
					) : null}
					{[hL, hR].map(([hx, hy], i) => (
						<g key={i}>
							<circle cx={hx} cy={hy} r={21} fill={k.skin} stroke={O} strokeWidth={6} />
							<path d={`M ${hx - 4} ${hy + 14} A 16 16 0 0 0 ${hx + 15} ${hy - 4}`} stroke={skinD} strokeWidth={6} fill="none" strokeLinecap="round" />
						</g>
					))}
				</g>
			</svg>
		</div>
	);
};
