import React, {useEffect, useMemo} from 'react';
import {Easing, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {clamp, cueFrame, useColors, useScene} from './core';
import {CamP, Floor, glowTex, Lights, Stage, Txt, V3} from './three3d';
import {Show} from './types';

/*
 * muscle3d (04/12/2026): stylised anatomical mannequin for the gym channels, in real 3D (three.js).
 *
 *   {k: "muscle3d", exercise, primaryMuscle?, secondaryMuscles?, cameraAngle?, framing?, angle?, arrow?, incline?, at, y, h}
 *
 *   exercise:      bench-press | incline-press | lateral-raise | bicep-curl | tricep-pushdown | lat-pulldown | row |
 *                  squat | rdl | anatomy-focus (neutral pose turning slowly, showing primaryMuscle)
 *   muscles:       chest, upper-chest, lats, front-delt, side-delt, rear-delt, biceps, triceps, quads, hamstrings,
 *                  glutes, abs. The primary one glows red/orange and pulses with the concentric phase; the
 *                  secondary ones glow a dimmer amber. Defaults come from the exercise.
 *   cameraAngle:   front-34 | side-profile | top-angle | orbit          framing: full-body | muscle-zoom
 *   angle:         true/false: live joint-angle arc with its label (incline-press: the bench angle). Default true.
 *   arrow:         true/false: 3D arrow along the path of the load (line of force). Default true.
 *   incline:       incline-press bench angle, 15-45 (default 30).
 *
 * Rules (skills 3d-cinematography-lighting / 3d-camera-director): no useFrame, everything is a pure function of the
 * frame; 3-point light with the channel colour as rim; one main camera move (punch-in) + micro life; labels are HTML
 * projected from 3D and fade out near the YouTube UI (Stage).
 *
 * The mannequin is built once with plain three.js objects (one per body segment, so the muscles are separate meshes
 * that move with their bone) and posed every frame from the exercise table. The same objects are used to measure
 * hands, joints and muscles for the barbell, the arrows, the angle arcs and the camera framing.
 */

const S = 2; // metres -> scene units (the other 3D elements are ~2-4 units tall)
const CYCLE = 72; // frames per rep: hold 6, concentric 24, hold 10, eccentric 32

export const MUSCLES = ['chest', 'upper-chest', 'lats', 'front-delt', 'side-delt', 'rear-delt', 'biceps', 'triceps', 'quads', 'hamstrings', 'glutes', 'abs'] as const;
type M = (typeof MUSCLES)[number];

type Pose = {recline: number; lean: number; hip: number; knee: number; flex: number; abd: number; elbow: number; twist: number};
const P0: Pose = {recline: 0, lean: 0, hip: 2, knee: 3, flex: 4, abd: 10, elbow: 8, twist: 0};

type Ex = {
	A: Partial<Pose>; // start of the concentric phase (stretched)
	B: Partial<Pose>; // end of the concentric phase (contracted)
	primary: M;
	secondary: M[];
	gear: 'barbell' | 'dumbbells' | 'cable-bar' | 'lat-bar' | 'none';
	bench?: 'flat' | 'incline' | 'seat';
	barOnBack?: boolean;
	startAtB?: boolean; // the loop starts at the top (lockout / standing)
	joint?: 'elbow' | 'shoulder' | 'knee' | 'hip' | 'incline';
	track?: 'bar' | 'hand' | 'pelvis';
	arrowOff?: number; // metres to the camera's right of the load's path
	pulley?: 'above' | 'front';
};

const SEATED = {hip: 90, knee: 90};
export const EXERCISES: Record<string, Ex> = {
	'bench-press': {
		A: {recline: 90, hip: -30, knee: 60, flex: -15, abd: 70, elbow: 95},
		B: {recline: 90, hip: -30, knee: 60, flex: 90, abd: 29, elbow: 2},
		primary: 'chest', secondary: ['front-delt', 'triceps'], gear: 'barbell', bench: 'flat', startAtB: true,
		joint: 'elbow', track: 'bar', arrowOff: 0.3,
	},
	'incline-press': {
		A: {hip: 30, knee: 90, flex: -10, abd: 65, elbow: 95},
		B: {hip: 30, knee: 90, flex: 115, abd: 29, elbow: 2},
		primary: 'upper-chest', secondary: ['front-delt', 'triceps'], gear: 'barbell', bench: 'incline', startAtB: true,
		joint: 'incline', track: 'bar', arrowOff: 0.3,
	},
	'lateral-raise': {
		A: {flex: 8, abd: 12, elbow: 15},
		B: {flex: 12, abd: 86, elbow: 15},
		primary: 'side-delt', secondary: ['front-delt'], gear: 'dumbbells', joint: 'shoulder', track: 'hand', arrowOff: 0.12,
	},
	'bicep-curl': {
		A: {flex: 3, abd: 7, elbow: 8},
		B: {flex: 14, abd: 7, elbow: 138},
		primary: 'biceps', secondary: ['front-delt'], gear: 'dumbbells', joint: 'elbow', track: 'hand', arrowOff: 0.14,
	},
	'tricep-pushdown': {
		A: {lean: 12, hip: 8, knee: 14, flex: 12, abd: 8, elbow: 105},
		B: {lean: 12, hip: 8, knee: 14, flex: 4, abd: 8, elbow: 6},
		primary: 'triceps', secondary: [], gear: 'cable-bar', joint: 'elbow', track: 'bar', arrowOff: 0.26, pulley: 'front',
	},
	'lat-pulldown': {
		A: {lean: -8, ...SEATED, flex: 8, abd: 165, elbow: 5, twist: 90},
		B: {lean: -14, ...SEATED, flex: 8, abd: 52, elbow: 128, twist: 90},
		primary: 'lats', secondary: ['biceps', 'rear-delt'], gear: 'lat-bar', bench: 'seat', joint: 'shoulder', track: 'bar', arrowOff: 0.3, pulley: 'above',
	},
	row: {
		A: {lean: 50, hip: 18, knee: 30, flex: 50, abd: 8, elbow: 5},
		B: {lean: 50, hip: 18, knee: 30, flex: -32, abd: 16, elbow: 88},
		primary: 'lats', secondary: ['rear-delt', 'biceps'], gear: 'barbell', joint: 'elbow', track: 'bar', arrowOff: 0.3,
	},
	squat: {
		A: {lean: 40, hip: 100, knee: 112, flex: -30, abd: 62, elbow: 105, twist: 90},
		B: {lean: 4, hip: 4, knee: 4, flex: -30, abd: 62, elbow: 105, twist: 90},
		primary: 'quads', secondary: ['glutes'], gear: 'barbell', barOnBack: true, startAtB: true, joint: 'knee', track: 'pelvis', arrowOff: 0.34,
	},
	rdl: {
		A: {lean: 78, hip: 14, knee: 24, flex: 78, abd: 8, elbow: 3},
		B: {lean: 2, hip: 3, knee: 5, flex: 2, abd: 8, elbow: 3},
		primary: 'hamstrings', secondary: ['glutes'], gear: 'barbell', startAtB: true, joint: 'hip', track: 'bar', arrowOff: 0.3,
	},
	'anatomy-focus': {
		A: {flex: 4, abd: 14, elbow: 12},
		B: {flex: 4, abd: 14, elbow: 12},
		primary: 'chest', secondary: [], gear: 'none',
	},
};
export const CAMERA_ANGLES = ['front-34', 'side-profile', 'top-angle', 'orbit'] as const;
export const FRAMINGS = ['full-body', 'muscle-zoom'] as const;

/** direction each muscle faces in the body frame (degrees around Y, 0 = front): used by anatomy-focus */
const FACING: Record<M, number> = {chest: 0, 'upper-chest': 0, abs: 0, 'front-delt': 20, biceps: 10, quads: 0, 'side-delt': 80, lats: 150, 'rear-delt': 160, triceps: 170, hamstrings: 180, glutes: 180};

/* ---------------------------------------------------------------- the mannequin (plain three.js) */
type Rig = {
	world: THREE.Group;
	root: THREE.Group;
	spine: THREE.Group;
	head: THREE.Object3D;
	upper: THREE.Group[]; // [left (+X), right (-X)]
	fore: THREE.Group[];
	hand: THREE.Object3D[];
	thigh: THREE.Group[];
	shin: THREE.Group[];
	foot: THREE.Group[];
	muscles: Record<M, THREE.Mesh[]>;
	glows: Record<M, THREE.Sprite[]>;
	mat: Record<M, THREE.MeshPhysicalMaterial>;
	dumbbells: THREE.Object3D[];
	gear: THREE.Group; // barbell / handle, placed every frame
	plates: THREE.Object3D[];
	cable: THREE.Mesh;
	pulley: THREE.Mesh;
	bench: THREE.Mesh[]; // pads and posts, placed every frame
	arrow: THREE.Mesh;
	arrowHead: THREE.Mesh;
	arc: THREE.Mesh;
	spot: THREE.PointLight;
	dispose: () => void;
};

const BASE_MUSCLE = '#3C4358';

const buildRig = (accent: string): Rig => {
	const geos: THREE.BufferGeometry[] = [];
	const mats: THREE.Material[] = [];
	const g = <T extends THREE.BufferGeometry>(x: T) => (geos.push(x), x);
	const m = <T extends THREE.Material>(x: T) => (mats.push(x), x);

	// dark semi-matte "lab mannequin": sheen gives a soft studio edge, clearcoat a subtle sheen of translucency
	const skin = m(new THREE.MeshPhysicalMaterial({color: '#262B3A', roughness: 0.58, metalness: 0, clearcoat: 0.15, clearcoatRoughness: 0.5, sheen: 0.8, sheenRoughness: 0.45, sheenColor: new THREE.Color('#7F8DC0')}));
	const sphere = g(new THREE.SphereGeometry(1, 40, 28));
	const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, pos: V3, scale?: V3, rot?: V3) => {
		const o = new THREE.Mesh(geo, mat);
		o.position.set(...pos);
		if (scale) o.scale.set(...scale);
		if (rot) o.rotation.set(...rot);
		o.castShadow = true;
		o.receiveShadow = true;
		return o;
	};
	const capsule = (r: number, len: number) => g(new THREE.CapsuleGeometry(r, len, 10, 24));

	const world = new THREE.Group();
	world.scale.setScalar(S);
	const root = new THREE.Group(); // pelvis
	world.add(root);
	root.add(mesh(sphere, skin, [0, 0.02, 0], [0.155, 0.11, 0.105]));
	const spine = new THREE.Group();
	spine.position.set(0, 0.06, 0);
	root.add(spine);
	spine.add(mesh(sphere, skin, [0, 0.25, 0], [0.165, 0.26, 0.115]));
	spine.add(mesh(sphere, skin, [0, 0.4, 0], [0.19, 0.14, 0.12]));
	spine.add(mesh(g(new THREE.CylinderGeometry(0.048, 0.055, 0.12, 20)), skin, [0, 0.55, 0]));
	const head = new THREE.Object3D();
	head.position.set(0, 0.64, 0);
	spine.add(head);
	head.add(mesh(sphere, skin, [0, 0.03, 0.005], [0.1, 0.118, 0.108]));

	const mat = {} as Record<M, THREE.MeshPhysicalMaterial>;
	const muscles = {} as Record<M, THREE.Mesh[]>;
	const glows = {} as Record<M, THREE.Sprite[]>;
	const glowMap = glowTex();
	for (const k of MUSCLES) {
		mat[k] = m(new THREE.MeshPhysicalMaterial({color: BASE_MUSCLE, roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.3, sheen: 0.6, sheenRoughness: 0.4, sheenColor: new THREE.Color('#9AA6D6'), emissive: '#000000'}));
		muscles[k] = [];
		glows[k] = [];
	}
	const glowMat = m(new THREE.SpriteMaterial({map: glowMap, color: '#FF3A14', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending}));
	const addMuscle = (k: M, parent: THREE.Object3D, pos: V3, scale: V3, out: V3, rot?: V3) => {
		const o = mesh(sphere, mat[k], pos, scale, rot);
		o.name = k;
		parent.add(o);
		muscles[k].push(o);
		// halo just outside the muscle, follows its bone
		const n = new THREE.Vector3(...out).normalize();
		const sp = new THREE.Sprite(glowMat.clone());
		mats.push(sp.material);
		sp.position.set(pos[0] + n.x * 0.05, pos[1] + n.y * 0.05, pos[2] + n.z * 0.05);
		sp.visible = false;
		sp.renderOrder = 5;
		parent.add(sp);
		glows[k].push(sp);
	};
	for (const s of [1, -1]) {
		addMuscle('chest', spine, [s * 0.085, 0.385, 0.098], [0.085, 0.06, 0.04], [0, 0, 1], [0, 0, s * 0.15]);
		addMuscle('upper-chest', spine, [s * 0.08, 0.448, 0.1], [0.075, 0.032, 0.03], [0, 0.3, 1], [0, 0, s * 0.12]);
		addMuscle('lats', spine, [s * 0.125, 0.31, -0.045], [0.055, 0.13, 0.065], [s * 0.6, 0, -0.8], [0, 0, -s * 0.25]);
		addMuscle('glutes', root, [s * 0.07, -0.02, -0.085], [0.08, 0.085, 0.06], [0, 0, -1]);
		for (const y of [0.13, 0.2, 0.27]) addMuscle('abs', spine, [s * 0.033, y, 0.106], [0.028, 0.03, 0.016], [0, 0, 1]);
	}

	const upper: THREE.Group[] = [];
	const fore: THREE.Group[] = [];
	const hand: THREE.Object3D[] = [];
	const thigh: THREE.Group[] = [];
	const shin: THREE.Group[] = [];
	const foot: THREE.Group[] = [];
	const dumbbells: THREE.Object3D[] = [];
	const chrome = m(new THREE.MeshStandardMaterial({color: '#C9CEDF', metalness: 1, roughness: 0.22, envMapIntensity: 1.4}));
	const rubber = m(new THREE.MeshStandardMaterial({color: '#2C303C', metalness: 0, roughness: 0.8}));
	const accentMat = m(new THREE.MeshStandardMaterial({color: accent, metalness: 0.4, roughness: 0.35}));
	for (const s of [1, -1]) {
		const u = new THREE.Group();
		u.position.set(s * 0.195, 0.47, 0);
		spine.add(u);
		u.add(mesh(capsule(0.047, 0.2), skin, [0, -0.145, 0]));
		addMuscle('front-delt', u, [0, -0.035, 0.04], [0.042, 0.07, 0.032], [0, 0, 1]);
		addMuscle('side-delt', u, [s * 0.04, -0.045, 0], [0.032, 0.075, 0.042], [s, 0, 0]);
		addMuscle('rear-delt', u, [0, -0.035, -0.04], [0.042, 0.07, 0.032], [0, 0, -1]);
		addMuscle('biceps', u, [0, -0.15, 0.035], [0.037, 0.085, 0.035], [0, 0, 1]);
		addMuscle('triceps', u, [0, -0.14, -0.035], [0.04, 0.095, 0.037], [0, 0, -1]);
		const f = new THREE.Group();
		f.rotation.order = 'YXZ'; // flex in the arm's plane, then turn that plane around the arm (lat-pulldown, squat)
		f.position.set(0, -0.29, 0);
		u.add(f);
		f.add(mesh(capsule(0.04, 0.19), skin, [0, -0.135, 0]));
		const hd = new THREE.Object3D();
		hd.position.set(0, -0.3, 0);
		f.add(hd);
		hd.add(mesh(sphere, skin, [0, 0.015, 0], [0.042, 0.055, 0.032]));
		// dumbbell in each hand (only shown for dumbbell exercises)
		const db = new THREE.Group();
		db.add(mesh(g(new THREE.CylinderGeometry(0.014, 0.014, 0.17, 16)), chrome, [0, 0, 0], undefined, [0, 0, Math.PI / 2]));
		for (const e of [-1, 1]) {
			db.add(mesh(g(new THREE.CylinderGeometry(0.052, 0.052, 0.06, 6)), rubber, [e * 0.11, 0, 0], undefined, [0, 0, Math.PI / 2]));
			db.add(mesh(g(new THREE.CylinderGeometry(0.03, 0.03, 0.012, 20)), accentMat, [e * 0.075, 0, 0], undefined, [0, 0, Math.PI / 2]));
		}
		db.visible = false;
		hd.add(db);
		dumbbells.push(db);
		upper.push(u);
		fore.push(f);
		hand.push(hd);

		const t = new THREE.Group();
		t.position.set(s * 0.095, -0.03, 0);
		root.add(t);
		t.add(mesh(capsule(0.068, 0.3), skin, [0, -0.22, 0]));
		addMuscle('quads', t, [0, -0.19, 0.04], [0.062, 0.16, 0.05], [0, 0, 1]);
		addMuscle('hamstrings', t, [0, -0.2, -0.04], [0.058, 0.15, 0.048], [0, 0, -1]);
		const sh = new THREE.Group();
		sh.position.set(0, -0.44, 0);
		t.add(sh);
		sh.add(mesh(capsule(0.05, 0.33), skin, [0, -0.215, 0]));
		const ft = new THREE.Group();
		ft.position.set(0, -0.43, 0);
		sh.add(ft);
		ft.add(mesh(capsule(0.045, 0.15), skin, [0, -0.015, 0.055], undefined, [Math.PI / 2, 0, 0]));
		thigh.push(t);
		shin.push(sh);
		foot.push(ft);
	}

	// barbell / handles, placed every frame in scene units
	const gear = new THREE.Group();
	const bar = mesh(g(new THREE.CylinderGeometry(0.014 * S, 0.014 * S, 1.6 * S, 20)), chrome, [0, 0, 0], undefined, [0, 0, Math.PI / 2]);
	bar.name = 'bar';
	gear.add(bar);
	const plates: THREE.Object3D[] = [];
	for (const e of [-1, 1]) {
		const p = new THREE.Group();
		const pr = m(rubber.clone());
		const pa = m(accentMat.clone());
		pr.transparent = pa.transparent = true;
		p.add(mesh(g(new THREE.CylinderGeometry(0.2 * S, 0.2 * S, 0.055 * S, 40)), pr, [0, 0, 0], undefined, [0, 0, Math.PI / 2]));
		p.add(mesh(g(new THREE.TorusGeometry(0.17 * S, 0.008 * S, 8, 48)), pa, [e * 0.03 * S, 0, 0], undefined, [0, Math.PI / 2, 0]));
		p.add(mesh(g(new THREE.CylinderGeometry(0.03 * S, 0.03 * S, 0.06 * S, 16)), pa, [-e * 0.05 * S, 0, 0], undefined, [0, 0, Math.PI / 2]));
		p.userData.mats = [pr, pa];
		p.position.x = e * 0.62 * S;
		gear.add(p);
		plates.push(p);
	}
	const metal = m(new THREE.MeshStandardMaterial({color: '#8A90A2', metalness: 0.7, roughness: 0.35}));
	const cable = mesh(g(new THREE.CylinderGeometry(0.006 * S, 0.006 * S, 1, 8)), metal, [0, 0, 0]);
	const pulley = mesh(g(new THREE.TorusGeometry(0.06 * S, 0.018 * S, 10, 32)), metal, [0, 0, 0]);
	const pad = m(new THREE.MeshPhysicalMaterial({color: '#1C1F2B', roughness: 0.62, clearcoat: 0.25, clearcoatRoughness: 0.5}));
	const box = g(new THREE.BoxGeometry(1, 1, 1));
	const bench = [mesh(box, pad, [0, 0, 0]), mesh(box, pad, [0, 0, 0]), mesh(box, metal, [0, 0, 0]), mesh(box, metal, [0, 0, 0])];
	bench.forEach((b) => (b.visible = false));

	const arrowMat = m(new THREE.MeshStandardMaterial({color: accent, emissive: accent, emissiveIntensity: 0.6, roughness: 0.4, transparent: true, depthWrite: false}));
	const arrow = new THREE.Mesh(g(new THREE.BufferGeometry()), arrowMat);
	const arrowHead = new THREE.Mesh(g(new THREE.ConeGeometry(0.04 * S, 0.1 * S, 24)), arrowMat);
	const arcMat = m(new THREE.MeshStandardMaterial({color: '#FFFFFF', emissive: '#FFFFFF', emissiveIntensity: 0.55, roughness: 0.5, transparent: true, depthWrite: false}));
	const arc = new THREE.Mesh(g(new THREE.BufferGeometry()), arcMat);
	arrow.renderOrder = arrowHead.renderOrder = arc.renderOrder = 6;

	const spot = new THREE.PointLight('#FF4A1F', 0, 1.4 * S, 2);

	const extra = [gear, cable, pulley, ...bench, arrow, arrowHead, arc, spot];
	return {
		world, root, spine, head, upper, fore, hand, thigh, shin, foot, muscles, glows, mat, dumbbells, gear, plates, cable, pulley, bench, arrow, arrowHead, arc, spot,
		dispose: () => {
			extra.forEach((x) => x.removeFromParent());
			arrow.geometry.dispose();
			arc.geometry.dispose();
			geos.forEach((x) => x.dispose());
			mats.forEach((x) => x.dispose());
			glowMap.dispose();
		},
	};
};

const D2R = Math.PI / 180;

const applyPose = (r: Rig, p: Pose) => {
	r.root.rotation.set(-p.recline * D2R, 0, 0);
	r.spine.rotation.set(p.lean * D2R, 0, 0);
	[1, -1].forEach((s, i) => {
		r.upper[i].rotation.set(-p.flex * D2R, 0, s * p.abd * D2R);
		r.fore[i].rotation.set(-p.elbow * D2R, s * p.twist * D2R, 0);
		r.thigh[i].rotation.set(-p.hip * D2R, 0, s * 0.05);
		r.shin[i].rotation.set(p.knee * D2R, 0, 0);
		r.foot[i].rotation.set((p.recline + p.hip - p.knee) * D2R, 0, 0);
	});
	// feet flat on the floor (y 0) and centred on z 0: the whole rig moves, never the floor
	r.world.position.set(0, 0, 0);
	r.world.updateMatrixWorld(true);
	const f = r.foot.map((x) => x.getWorldPosition(new THREE.Vector3()));
	r.world.position.set(-(f[0].x + f[1].x) / 2, -Math.min(f[0].y, f[1].y) + 0.03 * S, -(f[0].z + f[1].z) / 2);
	r.world.updateMatrixWorld(true);
};

const wp = (o: THREE.Object3D, local?: V3) => o.localToWorld(local ? new THREE.Vector3(...local) : new THREE.Vector3());
const mix = (a: Pose, b: Pose, t: number): Pose => {
	const o = {...a};
	(Object.keys(a) as (keyof Pose)[]).forEach((k) => (o[k] = a[k] + (b[k] - a[k]) * t));
	return o;
};

/** position + orientation of the barbell / handle for the current pose */
const barFrame = (r: Rig, ex: Ex) => {
	const hL = wp(r.hand[0]);
	const hR = wp(r.hand[1]);
	const centre = ex.barOnBack ? wp(r.spine, [0, 0.47, -0.135]) : hL.clone().add(hR).multiplyScalar(0.5);
	const axis = hL.clone().sub(hR);
	if (ex.barOnBack || axis.length() < 0.05) axis.set(1, 0, 0).applyQuaternion(r.root.getWorldQuaternion(new THREE.Quaternion()));
	return {centre, axis: axis.normalize()};
};

const placeBox = (o: THREE.Mesh, centre: THREE.Vector3, ax: THREE.Vector3, ay: THREE.Vector3, size: V3) => {
	const az = ax.clone().cross(ay).normalize();
	const ayn = az.clone().cross(ax).normalize();
	o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(ax.clone().normalize(), ayn, az));
	o.position.copy(centre);
	o.scale.set(...size);
	o.visible = true;
};

const placeRod = (o: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3) => {
	const d = b.clone().sub(a);
	o.position.copy(a.clone().add(b).multiplyScalar(0.5));
	o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
	o.scale.set(1, d.length(), 1);
	o.visible = true;
};

const phase = (c: number) => {
	// position inside one rep -> {p: 0 = A, 1 = B; glow 0.25..1, peaks at the end of the concentric phase}
	if (c < 6) return {p: 0, glow: 0.25, conc: false};
	if (c < 30) return {p: interpolate(c, [6, 30], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)}), glow: interpolate(c, [6, 30], [0.25, 1], clamp), conc: true};
	if (c < 40) return {p: 1, glow: 1, conc: false};
	return {p: interpolate(c, [40, 72], [1, 0], {...clamp, easing: Easing.inOut(Easing.sin)}), glow: interpolate(c, [40, 54], [1, 0.25], clamp), conc: false};
};

export const Muscle3D: React.FC<{e: Show}> = ({e}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const c = useColors();
	const {scene, lead} = useScene();
	const rig = useMemo(() => buildRig(c.accent), [c.accent]);
	useEffect(() => () => rig.dispose(), [rig]);
	const f = cueFrame(scene, lead, e.at, 0);
	if (frame < f) return null;
	const t = frame - f;
	const end = Math.max(40, scene.dur - f - 10);

	const exName = (e.exercise as string) in EXERCISES ? (e.exercise as string) : 'anatomy-focus';
	const ex = EXERCISES[exName];
	const focus = exName === 'anatomy-focus';
	const primary = ((e.primaryMuscle as M) ?? ex.primary) as M;
	const secondary = ((e.secondaryMuscles as M[]) ?? ex.secondary).filter((m) => m !== primary);
	const angleName = (e.cameraAngle as string) ?? 'front-34';
	const framing = (e.framing as string) ?? 'full-body';
	const incline = Math.max(15, Math.min(45, (e.incline as number) ?? 30));
	const pose = (q: Partial<Pose>): Pose => ({...P0, ...q, ...(exName === 'incline-press' ? {recline: 90 - incline} : {})});
	const A = pose(ex.A);
	const B = pose(ex.B);

	// camera angle; in anatomy-focus the body turns slowly (set before measuring) so the muscle passes the camera
	const angles: Record<string, {yaw: number; pitch: number}> = {
		'front-34': {yaw: 32, pitch: 10},
		'side-profile': {yaw: 90, pitch: 4},
		'top-angle': {yaw: 24, pitch: 50},
		orbit: {yaw: 0, pitch: 13},
	};
	const ang = angles[angleName] ?? angles['front-34'];
	const lying = A.recline >= 55 ? 16 : A.recline > 0 ? 8 : 0;
	const orbitSpan = Math.min(70, 0.35 * end);
	const drift = interpolate(t, [0, end], [-5, 5], {...clamp, easing: Easing.inOut(Easing.sin)});
	const yaw = focus ? ang.yaw : angleName === 'orbit' ? interpolate(t, [0, end], [-orbitSpan / 2, orbitSpan / 2], {...clamp, easing: Easing.inOut(Easing.sin)}) : ang.yaw + drift;
	const turn = interpolate(t, [0, end], [-38, 38], {...clamp, easing: Easing.inOut(Easing.sin)});
	rig.world.rotation.set(0, focus ? (yaw - FACING[primary] + turn) * D2R : 0, 0);
	const pitch = Math.min(62, ang.pitch + lying);

	// ---- measure the two extreme poses (camera framing, arrow path) ------------------------------------
	const pts = (r: Rig) => [wp(r.head, [0, 0.15, 0]), ...r.hand.map((h) => wp(h)), ...r.foot.map((x) => wp(x)), wp(r.root), ...r.fore.map((x) => wp(x)), ...r.shin.map((x) => wp(x))];
	const box = new THREE.Box3();
	const focusPts: THREE.Vector3[] = [];
	const trackAt = (q: number) => {
		applyPose(rig, mix(A, B, q));
		if (ex.track === 'pelvis') return wp(rig.root);
		if (ex.track === 'hand') return wp(rig.hand[0]);
		return barFrame(rig, ex).centre;
	};
	const perMesh: THREE.Vector3[][] = rig.muscles[primary].map(() => []);
	for (const q of [0, 1]) {
		applyPose(rig, mix(A, B, q));
		pts(rig).forEach((p) => box.expandByPoint(p));
		rig.muscles[primary].forEach((mm, i) => perMesh[i].push(wp(mm)));
		if (ex.gear === 'barbell') {
			const bf = barFrame(rig, ex);
			for (const sg of [-1, 1]) box.expandByPoint(bf.centre.clone().addScaledVector(bf.axis, sg * 0.68 * S).add(new THREE.Vector3(0, 0.2 * S, 0)));
		}
	}
	// muscle-zoom on a left/right pair (biceps, delts, quads...): frame the one on the camera's side
	const toEye = new THREE.Vector3(Math.sin(ang.yaw * D2R) * Math.cos(pitch * D2R), Math.sin(pitch * D2R), Math.cos(ang.yaw * D2R) * Math.cos(pitch * D2R));
	const meshMid = perMesh.map((l) => l.reduce((a, b) => a.add(b), new THREE.Vector3()).multiplyScalar(1 / l.length));
	const apart = meshMid.length === 2 && meshMid[0].distanceTo(meshMid[1]) > 0.2 * S;
	if (apart) focusPts.push(meshMid[0].dot(toEye) >= meshMid[1].dot(toEye) ? meshMid[0] : meshMid[1]);
	else focusPts.push(...meshMid);
	const path: THREE.Vector3[] = [];
	if (!focus && e.arrow !== false) for (let i = 0; i <= 14; i++) path.push(trackAt(0.06 + (0.86 * i) / 14));

	// ---- current pose -----------------------------------------------------------------------------------
	const c0 = ex.startAtB ? 40 : 0;
	const ph = focus ? {p: 0, glow: 0.62 + 0.38 * Math.sin(t / 9), conc: false} : phase((t + c0) % CYCLE);
	const breathe = focus ? Math.sin(t / 20) * 2 : 0;
	applyPose(rig, mix(A, B, ph.p));
	if (breathe) {
		rig.spine.rotation.x += breathe * D2R * 0.5;
		rig.world.updateMatrixWorld(true);
	}
	const intro = spring({frame: t, fps, config: {damping: 16, stiffness: 120, mass: 0.8}});


	// ---- muscles: primary red/orange pulse, secondary dim amber --------------------------------------------
	const g = ph.glow * intro;
	for (const k of MUSCLES) {
		const mt = rig.mat[k];
		const on = k === primary ? 2 : secondary.includes(k) ? 1 : 0;
		mt.color.set(on === 2 ? '#E5391E' : on === 1 ? '#C9822A' : BASE_MUSCLE);
		mt.emissive.set(on === 2 ? '#FF2D12' : on === 1 ? '#FF9A1F' : '#000000');
		mt.emissiveIntensity = on === 2 ? 0.25 + 1.25 * g : on === 1 ? 0.12 + 0.3 * g : 0;
		rig.glows[k].forEach((sp) => {
			sp.visible = on > 0;
			const mat = sp.material as THREE.SpriteMaterial;
			mat.color.set(on === 2 ? '#FF3A14' : '#FFA42A');
			mat.opacity = on === 2 ? 0.16 + 0.38 * g : 0.07 + 0.12 * g;
			const sz = on === 2 ? 0.12 + 0.05 * g : 0.09;
			sp.scale.set(sz, sz, 1);
		});
	}
	const pm = rig.muscles[primary].map((x) => wp(x));
	const pc = pm.reduce((a, b) => a.add(b), new THREE.Vector3()).multiplyScalar(1 / pm.length);

	// ---- equipment -------------------------------------------------------------------------------------------
	rig.dumbbells.forEach((d) => (d.visible = ex.gear === 'dumbbells'));
	const barbell = ex.gear === 'barbell' || ex.gear === 'lat-bar' || ex.gear === 'cable-bar';
	rig.gear.visible = barbell;
	rig.cable.visible = rig.pulley.visible = false;
	if (barbell) {
		const bf = barFrame(rig, ex);
		rig.gear.position.copy(bf.centre);
		rig.gear.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), bf.axis);
		const bar = rig.gear.getObjectByName('bar')!;
		bar.scale.set(1, ex.gear === 'cable-bar' ? 0.32 : ex.gear === 'lat-bar' ? 0.8 : 1, 1);
		rig.plates.forEach((p) => (p.visible = ex.gear === 'barbell'));
		if (ex.pulley) {
			applyPose(rig, A);
			const a = barFrame(rig, ex).centre;
			applyPose(rig, mix(A, B, ph.p));
			const top = ex.pulley === 'above' ? new THREE.Vector3(bf.centre.x, a.y + 0.45 * S, bf.centre.z) : new THREE.Vector3(bf.centre.x, 2.15 * S, a.z + 0.18 * S);
			placeRod(rig.cable, bf.centre, top);
			rig.pulley.position.copy(top);
			rig.pulley.rotation.set(0, Math.PI / 2, 0);
			rig.pulley.visible = true;
		}
	}
	// benches: pads follow the body (they are measured from the pelvis, the head and the back)
	rig.bench.forEach((b) => (b.visible = false));
	if (ex.bench) {
		const q = rig.root.getWorldQuaternion(new THREE.Quaternion());
		const side = new THREE.Vector3(1, 0, 0).applyQuaternion(q);
		const back = new THREE.Vector3(0, 0, -1).applyQuaternion(q);
		const pelvis = wp(rig.root);
		const headP = wp(rig.head);
		const along = headP.clone().sub(pelvis).normalize();
		const floorY = 0;
		if (ex.bench === 'flat' || ex.bench === 'incline') {
			const a = pelvis.clone().addScaledVector(along, ex.bench === 'flat' ? -0.28 * S : 0.02 * S);
			const b = headP.clone().addScaledVector(along, 0.06 * S);
			const len = a.distanceTo(b);
			const ctr = a.clone().add(b).multiplyScalar(0.5).addScaledVector(back, 0.15 * S);
			placeBox(rig.bench[0], ctr, side, back.clone().negate(), [0.3 * S, 0.07 * S, len]);
			const low = ctr.clone().addScaledVector(along, -len * 0.3);
			placeRod(rig.bench[2], low, new THREE.Vector3(low.x, floorY, low.z));
			rig.bench[2].scale.x = rig.bench[2].scale.z = 0.08 * S;
			if (ex.bench === 'flat') {
				const hi = ctr.clone().addScaledVector(along, len * 0.32);
				placeRod(rig.bench[3], hi, new THREE.Vector3(hi.x, floorY, hi.z));
				rig.bench[3].scale.x = rig.bench[3].scale.z = 0.08 * S;
			}
		}
		if (ex.bench === 'incline' || ex.bench === 'seat') {
			const seat = new THREE.Vector3(pelvis.x, pelvis.y - 0.155 * S, pelvis.z + 0.1 * S);
			placeBox(rig.bench[1], seat, new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), [0.32 * S, 0.07 * S, 0.4 * S]);
			placeRod(rig.bench[3], seat, new THREE.Vector3(seat.x, floorY, seat.z));
			rig.bench[3].scale.x = rig.bench[3].scale.z = 0.08 * S;
		}
		box.expandByPoint(pelvis.clone().addScaledVector(back, 0.2 * S));
	}

	// ---- arrow: line of force along the path of the load ---------------------------------------------------
	rig.arrow.visible = rig.arrowHead.visible = false;
	const texts: Txt[] = [];
	if (path.length) {
		const right = new THREE.Vector3(Math.cos(yaw * D2R), 0, -Math.sin(yaw * D2R));
		const toCam = new THREE.Vector3(Math.sin(yaw * D2R), 0, Math.cos(yaw * D2R));
		const mid = path.reduce((a, b) => a.clone().add(b), new THREE.Vector3()).multiplyScalar(1 / path.length);
		const bodyMid = wp(rig.root).add(wp(rig.spine, [0, 0.35, 0])).multiplyScalar(0.5);
		const away = mid.clone().sub(bodyMid).dot(right) < -0.02 * S ? -1 : 1;
		const off = right.multiplyScalar(away * (ex.arrowOff ?? 0.2) * S).addScaledVector(toCam, 0.06 * S);
		const pts2 = path.map((p) => p.clone().add(off));
		const curve = new THREE.CatmullRomCurve3(pts2);
		rig.arrow.geometry.dispose();
		rig.arrow.geometry = new THREE.TubeGeometry(curve, 40, (framing === 'muscle-zoom' ? 0.008 : 0.013) * S, 10, false);
		const tip = curve.getPoint(1);
		const dir = curve.getTangent(1).normalize();
		rig.arrowHead.scale.setScalar(framing === 'muscle-zoom' ? 0.6 : 0.85);
		rig.arrowHead.position.copy(tip).addScaledVector(dir, 0.03 * S);
		rig.arrowHead.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
		const mt = rig.arrow.material as THREE.MeshStandardMaterial;
		mt.opacity = (0.35 + 0.6 * ph.glow) * intro;
		mt.emissiveIntensity = 0.3 + 0.9 * ph.glow;
		rig.arrow.visible = rig.arrowHead.visible = true;
		pts2.forEach((p) => box.expandByPoint(p));
	}

	// ---- joint-angle arc with its label ----------------------------------------------------------------------
	rig.arc.visible = false;
	if (!focus && e.angle !== false && ex.joint) {
		let J: THREE.Vector3;
		let u: THREE.Vector3;
		let v: THREE.Vector3;
		const s0 = 0; // +X arm / leg (camera side for front-34 and side-profile)
		if (ex.joint === 'elbow') {
			J = wp(rig.fore[s0]);
			u = wp(rig.upper[s0]).sub(J);
			v = wp(rig.hand[s0]).sub(J);
		} else if (ex.joint === 'shoulder') {
			J = wp(rig.upper[s0]);
			u = wp(rig.spine).sub(wp(rig.spine, [0, 1, 0]));
			v = wp(rig.fore[s0]).sub(J);
		} else if (ex.joint === 'knee') {
			J = wp(rig.shin[s0]);
			u = wp(rig.thigh[s0]).sub(J);
			v = wp(rig.foot[s0]).sub(J);
		} else if (ex.joint === 'hip') {
			J = wp(rig.thigh[s0]);
			u = wp(rig.spine, [0, 0.47, 0]).sub(J);
			v = wp(rig.shin[s0]).sub(J);
		} else {
			// incline bench: angle between the floor and the backrest
			const q = rig.root.getWorldQuaternion(new THREE.Quaternion());
			const back = new THREE.Vector3(0, 0, -1).applyQuaternion(q);
			J = wp(rig.root).addScaledVector(back, 0.2 * S).add(new THREE.Vector3(0.2 * S, -0.12 * S, 0));
			v = wp(rig.head).sub(wp(rig.root));
			u = new THREE.Vector3(v.x, 0, v.z);
		}
		u.normalize();
		v.normalize();
		const deg = (u.angleTo(v) * 180) / Math.PI;
		const r0 = (framing === 'muscle-zoom' ? 0.075 : 0.14) * S;
		const arcPts: THREE.Vector3[] = [];
		const qq = new THREE.Quaternion();
		const axis = u.clone().cross(v);
		if (axis.length() > 1e-4) {
			axis.normalize();
			for (let i = 0; i <= 24; i++) {
				qq.setFromAxisAngle(axis, (deg * D2R * i) / 24);
				arcPts.push(J.clone().addScaledVector(u.clone().applyQuaternion(qq), r0));
			}
			rig.arc.geometry.dispose();
			rig.arc.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arcPts), 32, 0.007 * S, 8, false);
			(rig.arc.material as THREE.MeshStandardMaterial).opacity = 0.9 * intro;
			rig.arc.visible = true;
			const bis = u.clone().add(v).normalize();
			const shown = ex.joint === 'incline' ? Math.round(deg) : Math.round(deg / 5) * 5;
			texts.push({text: `${shown}°`, pos: J.clone().addScaledVector(bis, r0 + (framing === 'muscle-zoom' ? 0.07 : 0.13) * S).toArray() as V3, size: framing === 'muscle-zoom' ? 58 : 64, color: c.accent, opacity: intro});
		}
	}

	// ---- camera: framing + angle, punch-in when it appears, breathing, still for the last 10 frames ---------
	const k = spring({frame: t - 2, fps, config: {damping: 16, stiffness: 150, mass: 0.8}});
	const size = box.getSize(new THREE.Vector3());
	const centre = box.getCenter(new THREE.Vector3());
	const fov = 30;
	const tan = Math.tan((fov / 2) * D2R);
	const zoom = framing === 'muscle-zoom';
	const target: V3 = zoom
		? (focusPts.reduce((a, b) => a.add(b), new THREE.Vector3()).multiplyScalar(1 / focusPts.length).toArray() as V3)
		: (centre.toArray() as V3);
	if (focus && zoom) {
		const fp = pc.clone();
		target[0] = fp.x;
		target[1] = fp.y;
		target[2] = fp.z;
	}
	const radius = Math.max(size.y * 0.5, Math.hypot(size.x, size.z) * 0.42);
	const base = zoom ? (0.48 * S) / tan : (radius * 1.22) / tan;
	const cam: CamP = {
		target,
		dist: interpolate(k, [0, 1], [base * 1.3, base]) * (1 + 0.006 * Math.sin(t / 22)),
		yaw,
		pitch: interpolate(k, [0, 1], [pitch + 6, pitch]),
		fov: interpolate(k, [0, 1], [fov + 4, fov]),
	};

	const eye = new THREE.Vector3(
		cam.target[0] + cam.dist * Math.sin(cam.yaw * D2R) * Math.cos(cam.pitch * D2R),
		cam.target[1] + cam.dist * Math.sin(cam.pitch * D2R),
		cam.target[2] + cam.dist * Math.cos(cam.yaw * D2R) * Math.cos(cam.pitch * D2R),
	);
	// a plate between the camera and what it looks at (the target or the glowing muscle) fades out
	const looks = [new THREE.Line3(eye, new THREE.Vector3(...cam.target)), new THREE.Line3(eye, pc.clone())];
	rig.plates.forEach((p) => {
		const pp = p.getWorldPosition(new THREE.Vector3());
		const d = Math.min(...looks.map((l) => l.closestPointToPoint(pp, true, new THREE.Vector3()).distanceTo(pp)));
		const op = interpolate(d, [0.14 * S, 0.3 * S], [0.07, 1], clamp);
		(p.userData.mats as THREE.Material[]).forEach((mm, j) => {
			mm.opacity = j === 0 ? op : op * op;
			mm.depthWrite = op > 0.99;
		});
	});
	const rim = c.accent;
	return (
		<Stage e={e} h={(e.h as number) ?? 1000} cam={cam} texts={texts}>
			<Lights rim={rim} size={zoom ? 3.5 : 6} keyPos={[4, 8, 5]} />
			<Floor color={rim} r={zoom ? 2.5 : 3.6} />
			<primitive object={rig.world} />
			<primitive object={rig.gear} />
			<primitive object={rig.cable} />
			<primitive object={rig.pulley} />
			{rig.bench.map((b, i) => (
				<primitive key={i} object={b} />
			))}
			<primitive object={rig.arrow} />
			<primitive object={rig.arrowHead} />
			<primitive object={rig.arc} />
		</Stage>
	);
};
