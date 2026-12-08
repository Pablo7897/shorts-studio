import React, {useEffect, useLayoutEffect, useMemo} from 'react';
import {Easing, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {BODY, clamp, cueFrame, TITLE, useColors, useScene} from './core';
import {Show} from './types';
import {Mascot} from './mascot';

/*
 * Real 3D elements for "motion" scenes (03/12/2026, test): three.js through @remotion/three.
 * Objects have volume, a key light that casts real shadows on the floor, a coloured rim light, and a camera
 * that moves through the scene (light and shadows change with the angle). Everything is a pure function of
 * the frame, so every frame is deterministic.
 *
 *   bars3d: {bars: [{label, value, color?, at?}], unit, dec, at, y, h}   bars that grow, values count up
 *   spin3d: {obj: dumbbell | pill | box | coin, label, at, y, h, scale}   object that drops in and turns
 *   map3d:  {pins: [{label, x, y, at}], focus, focusAt, note, at, y, h}   schematic map (ORIGINAL, not Rockstar's),
 *                                                                          the camera flies to pin number `focus`
 *
 * The canvas is transparent: the scene background (MotionBg, depth layers) shows through.
 * Texts are NOT drawn inside the 3D scene (canvas text cannot use the channel fonts, which are loaded as CSS):
 * each label has a 3D anchor point that is projected to the screen with the same camera, and the text is drawn
 * on top as normal HTML in the channel fonts. It follows the object when the camera moves.
 */

const INK = '#07070D';
const stroke = (px: number) => ({WebkitTextStroke: `${px}px ${INK}`, paintOrder: 'stroke fill' as const});

export type V3 = [number, number, number];
export type CamP = {target: V3; dist: number; yaw: number; pitch: number; fov: number};
export type Txt = {text: string; pos: V3; size: number; color: string; font?: 'title' | 'body'; opacity?: number; pill?: boolean};

const camPos = (c: CamP): V3 => {
	const y = (c.yaw * Math.PI) / 180;
	const p = (c.pitch * Math.PI) / 180;
	return [c.target[0] + c.dist * Math.sin(y) * Math.cos(p), c.target[1] + c.dist * Math.sin(p), c.target[2] + c.dist * Math.cos(y) * Math.cos(p)];
};

/** camera inside the canvas, set every frame from the same parameters used to project the labels */
const Cam: React.FC<{c: CamP}> = ({c}) => {
	const {camera} = useThree();
	camera.position.set(...camPos(c));
	camera.lookAt(...c.target);
	const pc = camera as THREE.PerspectiveCamera;
	if (pc.fov !== c.fov) {
		pc.fov = c.fov;
		pc.updateProjectionMatrix();
	}
	return null;
};

/** 3D point -> pixel position inside the stage */
export const project = (c: CamP, w: number, h: number, p: V3): [number, number, boolean] => {
	const cam = new THREE.PerspectiveCamera(c.fov, w / h, 0.1, 200);
	cam.position.set(...camPos(c));
	cam.lookAt(...c.target);
	cam.updateMatrixWorld();
	cam.updateProjectionMatrix();
	const v = new THREE.Vector3(...p).project(cam);
	return [((v.x + 1) / 2) * w, ((1 - v.y) / 2) * h, v.z < 1];
};

/*
 * ToonStage (05/12/2026): optional cel-shaded look for ANY 3D element, with `"look": "toon"` on the element.
 * Every lit material (standard / physical / lambert / phong) is drawn with a MeshToonMaterial (3 flat tones) that
 * copies its colour, texture, emissive and opacity every frame, plus a black outline of constant pixel width
 * (back-face hull pushed out in screen space) and thin black crease lines (EdgesGeometry, the same thing drei's
 * <Edges> does; drei is not installed and not needed). Unlit materials (neon glows, shadows, labels) are left alone.
 * It runs in a layout effect every frame, before @remotion/three renders the frame: no useFrame.
 *
 * Embedded character (05/12/2026): `"actor": {pos: [x, y, z], height?, at?, pose?, poses?, face?, faces?, item?,
 * flip?, kind?}` on any 3D element puts our 2D mascot (same drawing, unchanged) standing at that 3D point. It is
 * projected with the scene camera, scaled with distance, and casts a soft contact shadow on the 3D floor.
 */
type Actor3D = {pos: V3; height?: number; at?: string | number; pose?: string; poses?: {pose?: string; at?: string | number}[]; face?: string; faces?: {face?: string; at?: string | number}[]; item?: string; flip?: boolean; kind?: string};
const MASCOT_H = 620; // feet to top of the cap at scale 1, in px (mascot.tsx viewBox)

// toon bands (shadow, mid, light); an element can ask for its own with `toonBands` (story3d: deeper shadows, 05/12)
const GRADS = new Map<string, THREE.DataTexture>();
const gradient = (bands: number[] = [80, 165, 255]) => {
	const key = bands.join(',');
	let g = GRADS.get(key);
	if (!g) {
		g = new THREE.DataTexture(new Uint8Array(bands), bands.length, 1, THREE.RedFormat);
		g.minFilter = THREE.NearestFilter;
		g.magFilter = THREE.NearestFilter;
		g.generateMipmaps = false;
		g.needsUpdate = true;
		GRADS.set(key, g);
	}
	return g;
};
const INK3D = '#0B0714';
const HSL = {h: 0, s: 0, l: 0};
const outlineMat = (px: number, w: number, h: number) => {
	const m = new THREE.MeshBasicMaterial({color: INK3D, side: THREE.BackSide});
	m.onBeforeCompile = (sh) => {
		sh.uniforms.uRes = {value: new THREE.Vector2(w, h)};
		sh.vertexShader = 'uniform vec2 uRes;\n' + sh.vertexShader.replace(
			'#include <project_vertex>',
			`#include <project_vertex>
			vec3 nv = normalize(normalMatrix * normal);
			vec2 dir = normalize(nv.xy + vec2(1e-5));
			gl_Position.xy += dir * ${px.toFixed(1)} * 2.0 / uRes * gl_Position.w;`,
		);
	};
	return m;
};
const FLAT = new Set(['PlaneGeometry', 'CircleGeometry', 'RingGeometry', 'ShapeGeometry', 'TubeGeometry']);
type Lit = THREE.MeshStandardMaterial & {userData: {toon?: THREE.MeshToonMaterial}};

const ToonPass: React.FC<{w: number; h: number; px?: number; bands?: number[]; sat?: number}> = ({w, h, px = 3.2, bands, sat = 1}) => {
	const frame = useCurrentFrame(); // re-run every frame
	const {scene} = useThree();
	const hull = useMemo(() => outlineMat(px, w, h), [px, w, h]);
	const line = useMemo(() => new THREE.LineBasicMaterial({color: INK3D, transparent: true, opacity: 0.85}), []);
	useLayoutEffect(() => {
		const meshes: THREE.Mesh[] = [];
		scene.traverse((o) => {
			if ((o as THREE.Mesh).isMesh && !o.userData.toonHelper) meshes.push(o as THREE.Mesh);
		});
		for (const m of meshes) {
			if (Array.isArray(m.material) || m.userData.noToon) continue;
			let std = m.material as Lit;
			if ((std as unknown as THREE.Material).userData?.isToon) std = m.userData.std as Lit;
			else m.userData.std = std;
			const lit = std && ((std as THREE.Material & {isMeshStandardMaterial?: boolean}).isMeshStandardMaterial || (std as unknown as THREE.MeshLambertMaterial).isMeshLambertMaterial || (std as unknown as THREE.MeshPhongMaterial).isMeshPhongMaterial);
			if (!lit) continue;
			let toon = std.userData.toon;
			if (!toon) {
				toon = new THREE.MeshToonMaterial({gradientMap: gradient(bands)});
				toon.userData.isToon = true;
				std.userData.toon = toon;
			}
			toon.color.copy(std.color);
			// dark plastics read as black blobs once flattened: lift the lightness to a floor (hue kept)
			toon.color.getHSL(HSL);
			const lit0 = std.emissiveIntensity * Math.max(std.emissive.r, std.emissive.g, std.emissive.b);
			if (HSL.l < 0.28 && lit0 < 0.1) toon.color.setHSL(HSL.h, Math.min(HSL.s * 1.2, 0.45), 0.28);
			// optional colour punch (`toonSat`): more saturated tones, same lightness
			else if (sat !== 1) toon.color.setHSL(HSL.h, Math.min(1, HSL.s * sat), HSL.l);
			toon.map = std.map;
			toon.alphaMap = std.alphaMap;
			toon.emissive.copy(std.emissive);
			toon.emissiveIntensity = std.emissiveIntensity;
			toon.emissiveMap = std.emissiveMap;
			toon.opacity = std.opacity;
			toon.transparent = std.transparent;
			toon.side = std.side;
			toon.depthWrite = std.depthWrite;
			toon.visible = std.visible;
			toon.vertexColors = std.vertexColors;
			if (toon.version === 0) toon.needsUpdate = true;
			m.material = toon;
			// outline + crease lines: only for solid, opaque, non-glowing volumes
			const geo = m.geometry;
			const glowing = std.emissiveIntensity * Math.max(std.emissive.r, std.emissive.g, std.emissive.b) > 0.5;
			const solid = !FLAT.has(geo.type) && !glowing && !(std.transparent && std.opacity < 0.95) && std.visible;
			let hm = m.userData.hull as THREE.Mesh | undefined;
			if (!hm && solid && !m.userData.noHull) {
				hm = new THREE.Mesh(geo, hull);
				hm.userData.toonHelper = true;
				hm.raycast = () => {};
				m.add(hm);
				m.userData.hull = hm;
				if (geo.attributes.position.count < 4000 && !m.userData.noLines) {
					const ln = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 38), line);
					ln.userData.toonHelper = true;
					m.add(ln);
					m.userData.lines = ln;
				}
			}
			if (hm) {
				hm.geometry = geo;
				hm.visible = solid;
				if (m.userData.lines) (m.userData.lines as THREE.Object3D).visible = solid;
			}
		}
	}, [frame, scene, hull, line, bands, sat]);
	useEffect(
		() => () => {
			scene.traverse((o) => {
				const t = (o.userData.std as Lit | undefined)?.userData.toon;
				t?.dispose();
				((o.userData.lines as THREE.LineSegments | undefined)?.geometry as THREE.BufferGeometry | undefined)?.dispose();
			});
			hull.dispose();
			line.dispose();
		},
		[scene, hull, line],
	);
	return null;
};

/** soft dark disc on the 3D floor under an embedded 2D character */
const ActorShadow: React.FC<{pos: V3; r: number; op: number}> = ({pos, r, op}) => {
	const tex = useMemo(() => {
		const cv = document.createElement('canvas');
		cv.width = cv.height = 128;
		const x = cv.getContext('2d')!;
		const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
		g.addColorStop(0, 'rgba(0,0,0,0.85)');
		g.addColorStop(0.5, 'rgba(0,0,0,0.4)');
		g.addColorStop(1, 'rgba(0,0,0,0)');
		x.fillStyle = g;
		x.fillRect(0, 0, 128, 128);
		return new THREE.CanvasTexture(cv);
	}, []);
	useEffect(() => () => tex.dispose(), [tex]);
	return (
		<mesh rotation={[-Math.PI / 2, 0, 0]} position={[pos[0], pos[1] + 0.006, pos[2]]} scale={[r, r * 0.55, 1]} userData={{noToon: true}}>
			<planeGeometry args={[2, 2]} />
			<meshBasicMaterial map={tex} transparent opacity={op} depthWrite={false} />
		</mesh>
	);
};

/*
 * camMove (06/12/2026, gym y GTA): every 3D scene names its own camera move, laid OVER the element's own camera,
 * and make.py makes it differ from the previous 3D scene's. Over the first 4 s of the scene, eased:
 *   zoom-in   close push-in (distance 1.18 → 0.82)
 *   top-down  overhead view (pitch rises to ~62°)
 *   orbit     wide side orbit (yaw -38° → +38°)
 *   sweep     lateral sweep: the camera slides in from one side and settles on the subject
 * Labels, the embedded actor and the safe zone use the moved camera, so everything stays pinned.
 */
export const CAM_MOVES = ['zoom-in', 'top-down', 'orbit', 'sweep'];
const moveCam = (c: CamP, mv: unknown, t: number, fps: number): CamP => {
	if (typeof mv !== 'string' || !CAM_MOVES.includes(mv)) return c;
	const p = interpolate(t, [0, fps * 4], [0, 1], {...clamp, easing: Easing.inOut(Easing.sin)});
	if (mv === 'zoom-in') return {...c, dist: c.dist * (1.18 - 0.36 * p)};
	if (mv === 'top-down') return {...c, pitch: c.pitch + (62 - c.pitch) * (0.55 + 0.45 * p), dist: c.dist * 1.08};
	if (mv === 'orbit') return {...c, yaw: c.yaw - 38 + 76 * p};
	const yr = (c.yaw * Math.PI) / 180;
	const off = (1 - p) * c.dist * 0.22;
	return {...c, yaw: c.yaw - 22 * (1 - p), target: [c.target[0] + Math.cos(yr) * off, c.target[1], c.target[2] - Math.sin(yr) * off]};
};

export const Stage: React.FC<{e: Show; h: number; cam: CamP; texts?: Txt[]; children: React.ReactNode}> = ({e, h, cam: cam0, texts = [], children}) => {
	const y = (e.y as number) ?? 900;
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const cam = moveCam(cam0, e.camMove, frame, fps);
	const {scene, lead} = useScene();
	const toon = e.look === 'toon';
	const actor = e.actor as Actor3D | undefined;
	let act: React.ReactNode = null;
	let shadow: React.ReactNode = null;
	if (actor && actor.pos) {
		const f = cueFrame(scene, lead, actor.at, 0);
		const pin = spring({frame: frame - f, fps, config: {damping: 12, stiffness: 140, mass: 0.7}});
		const [fx, fy, vis] = project(cam, 1080, h, actor.pos);
		const [, hy] = project(cam, 1080, h, [actor.pos[0], actor.pos[1] + (actor.height ?? 1.7), actor.pos[2]]);
		const sc = Math.max(0.1, (fy - hy) / MASCOT_H);
		if (vis && frame >= f) {
			act = (
				<div style={{position: 'absolute', inset: 0, opacity: Math.min(1, pin * 1.5), transform: `translateY(${(1 - pin) * 60}px)`}}>
					<Mascot x={fx} y={fy} scale={sc} kind={actor.kind} poses={actor.poses ?? [{pose: actor.pose ?? 'point'}]} faces={actor.faces ?? [{face: actor.face ?? 'happy'}]} item={actor.item} flip={actor.flip} enter={false} />
				</div>
			);
			shadow = <ActorShadow pos={actor.pos} r={(actor.height ?? 1.7) * 0.32} op={0.55 * Math.min(1, pin)} />;
		}
	}
	return (
		<div style={{position: 'absolute', left: 0, top: y - h / 2, width: 1080, height: h}}>
			{/* soft top/bottom edges so the 3D never ends in a hard line */}
			<div style={{position: 'absolute', inset: 0, WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, black 9%, black 91%, transparent 100%)', maskImage: 'linear-gradient(to bottom, transparent 0%, black 9%, black 91%, transparent 100%)'}}>
			<ThreeCanvas width={1080} height={h} shadows gl={{antialias: true, alpha: true, preserveDrawingBuffer: true}} camera={{fov: cam.fov, near: 0.1, far: 200, position: camPos(cam)}}>
				<Cam c={cam} />
				<Env />
				{children}
				{shadow}
				{toon ? <ToonPass w={1080} h={h} bands={e.toonBands as number[] | undefined} sat={(e.toonSat as number) ?? 1} /> : null}
			</ThreeCanvas>
			</div>
			{act}
			{texts.map((t, i) => {
				const [px, py, vis] = project(cam, 1080, h, t.pos);
				if (!vis) return null;
				// YouTube Shorts safe zone (skill 3d-cinematography-lighting): a label that the camera carries towards the
				// side buttons, the top bar or the subtitles fades out instead of being cut or covered
				const ay = y - h / 2 + py;
				const safe =
					interpolate(px, [70, 170, 870, 950], [0, 1, 1, 0], clamp) *
					interpolate(ay, [200, 260, 1210, 1260], [0, 1, 1, 0], clamp);
				if (safe <= 0.01) return null;
				const title = (t.font ?? 'title') === 'title';
				return (
					<div
						key={i}
						style={{
							position: 'absolute',
							left: px,
							top: py,
							transform: 'translate(-50%, -50%)',
							whiteSpace: 'nowrap',
							fontFamily: title ? TITLE : BODY,
							fontWeight: title ? 400 : 900,
							fontSize: t.size,
							lineHeight: 1,
							color: t.color,
							opacity: (t.opacity ?? 1) * safe,
							letterSpacing: title ? 1 : 2,
							// pill (05/12): dark semi-transparent badge with a thin light border, so a label reads on any sky
							...(t.pill
								? {
										background: 'rgba(10, 14, 24, 0.62)',
										border: '2px solid rgba(255, 255, 255, 0.35)',
										borderRadius: 999,
										padding: `${Math.round(t.size * 0.2)}px ${Math.round(t.size * 0.42)}px ${Math.round(t.size * 0.14)}px`,
										boxShadow: '0 6px 18px rgba(0, 0, 0, 0.25)',
										...stroke(Math.max(2, t.size * 0.04)),
									}
								: stroke(Math.max(4, t.size * 0.09))),
						}}
					>
						{t.text}
					</div>
				);
			})}
		</div>
	);
};

/** soft studio reflections (shiny and metal materials would look black without something to reflect) */
const Env: React.FC = () => {
	const {gl, scene} = useThree();
	// built synchronously on first render, so every frame (stills and video) has the same lighting
	const tex = useMemo(() => {
		const pm = new THREE.PMREMGenerator(gl);
		const t = pm.fromScene(new RoomEnvironment(), 0.04).texture;
		pm.dispose();
		return t;
	}, [gl]);
	scene.environment = tex;
	(scene as THREE.Scene & {environmentIntensity: number}).environmentIntensity = 0.35;
	useEffect(() => () => {
		scene.environment = null;
		tex.dispose();
	}, [scene, tex]);
	return null;
};

/** 3-point rig (skill 3d-cinematography-lighting): warm key with the only shadow, cool fill on the other side,
 *  channel-coloured rim from behind. `classic` keeps the old 03/12 rig for the map. */
export const Lights: React.FC<{rim: string; keyPos?: V3; size?: number; classic?: boolean; preset?: 'vice-neon'}> = ({rim, keyPos, size = 8, classic, preset}) => {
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
	if (classic)
		return (
			<>
				<hemisphereLight args={['#DDE6FF', '#1A1530', 0.6]} />
				<directionalLight position={keyPos ?? [4, 9, 6]} intensity={2.6} {...shadow} />
				<directionalLight position={[-6, 3, -5]} intensity={2.2} color={rim} />
				<pointLight position={[0, 2.5, 5]} intensity={6} distance={14} color="#FFFFFF" />
			</>
		);
	// vice-neon (GTA, 04/12/2026): warm sunset key with the only shadow, cyan fill, magenta rim from behind
	if (preset === 'vice-neon')
		return (
			<>
				<hemisphereLight args={['#3A2A6E', '#140A24', 0.45]} />
				<directionalLight position={keyPos ?? [4, 8, 5]} intensity={2.3} color="#FFC48A" {...shadow} />
				<directionalLight position={[-5, 2.5, 4]} intensity={1.1} color="#22E5FF" />
				<directionalLight position={[-2, 5, -6]} intensity={2.6} color="#FF3DBB" />
				<directionalLight position={[3, 4, -6]} intensity={1.4} color="#FF3DBB" />
			</>
		);
	return (
		<>
			<hemisphereLight args={['#DDE6FF', '#1A1530', 0.38]} />
			<directionalLight position={keyPos ?? [4, 8, 5]} intensity={2.6} color="#FFF1E0" {...shadow} />
			<directionalLight position={[-5, 2.5, 4]} intensity={1.15} color="#CFE0FF" />
			<directionalLight position={[-2, 5, -6]} intensity={2.3} color={rim} />
			<directionalLight position={[3, 4, -6]} intensity={1.2} color={rim} />
		</>
	);
};

/** contact shadow: dark radial disc under a floating object, smaller and darker the closer it is to the floor */
const ContactShadow: React.FC<{height: number; r?: number}> = ({height, r = 1.6}) => {
	const tex = useMemo(() => {
		const cv = document.createElement('canvas');
		cv.width = cv.height = 256;
		const x = cv.getContext('2d')!;
		const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
		g.addColorStop(0, 'rgba(0,0,0,1)');
		g.addColorStop(0.45, 'rgba(0,0,0,0.55)');
		g.addColorStop(1, 'rgba(0,0,0,0)');
		x.fillStyle = g;
		x.fillRect(0, 0, 256, 256);
		return new THREE.CanvasTexture(cv);
	}, []);
	useEffect(() => () => tex.dispose(), [tex]);
	const k = Math.max(0, Math.min(1, 1 - height / 3));
	const s = r * (1.35 - 0.45 * k);
	return (
		<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]} scale={[s, s, 1]}>
			<planeGeometry args={[2, 2]} />
			<meshBasicMaterial map={tex} transparent opacity={0.25 + 0.3 * k} depthWrite={false} />
		</mesh>
	);
};

export const glowTex = () => {
	const c = document.createElement('canvas');
	c.width = c.height = 256;
	const x = c.getContext('2d')!;
	const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
	g.addColorStop(0, 'rgba(255,255,255,0.5)');
	g.addColorStop(0.6, 'rgba(255,255,255,0.15)');
	g.addColorStop(1, 'rgba(255,255,255,0)');
	x.fillStyle = g;
	x.fillRect(0, 0, 256, 256);
	return new THREE.CanvasTexture(c);
};

/** opaque white centre -> black edge, for alphaMap (alphaMap reads the colour, not the alpha) */
const fadeTex = () => {
	const c = document.createElement('canvas');
	c.width = c.height = 256;
	const x = c.getContext('2d')!;
	const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
	g.addColorStop(0, '#FFFFFF');
	g.addColorStop(0.3, '#FFFFFF');
	g.addColorStop(1, '#000000');
	x.fillStyle = g;
	x.fillRect(0, 0, 256, 256);
	return new THREE.CanvasTexture(c);
};

/** round floor that only shows the shadows, plus a soft glow that fades out before the canvas edge */
export const Floor: React.FC<{color: string; r?: number}> = ({color, r = 5}) => {
	const glow = useMemo(glowTex, []);
	useEffect(() => () => glow.dispose(), [glow]);
	return (
		<>
			<mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
				<circleGeometry args={[r * 1.3, 64]} />
				<shadowMaterial opacity={0.42} />
			</mesh>
			<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.005, 0]}>
				<circleGeometry args={[r, 64]} />
				<meshBasicMaterial map={glow} color={color} transparent opacity={0.55} depthWrite={false} />
			</mesh>
		</>
	);
};

const fmtNum = (v: number, dec: number, lang: string) => {
	const s = v.toFixed(dec);
	return lang === 'es' ? s.replace('.', ',') : s;
};

/* ------------------------------------------------------------------ bars3d */
type BarM = {x: number; h: number; col: string; top: string};

const Bars3DScene: React.FC<{bars: BarM[]; rim: string}> = ({bars, rim}) => (
	<>
		<Lights rim={rim} />
		<Floor color={rim} r={6} />
		{bars.map((b, i) => (
			<group key={i} position={[b.x, 0, 0]}>
				<mesh position={[0, b.h / 2, 0]} castShadow receiveShadow>
					<boxGeometry args={[1.15, b.h, 1.15]} />
					<meshPhysicalMaterial color={b.col} roughness={0.32} metalness={0.1} clearcoat={0.3} clearcoatRoughness={0.2} />
				</mesh>
				<mesh position={[0, b.h + 0.03, 0]} castShadow>
					<boxGeometry args={[1.2, 0.06, 1.2]} />
					<meshStandardMaterial color={b.top} roughness={0.25} />
				</mesh>
			</group>
		))}
	</>
);

export const Bars3D: React.FC<{e: Show}> = ({e}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const c = useColors();
	const {scene, lead, channel} = useScene();
	const f = cueFrame(scene, lead, e.at, 0);
	if (frame < f) return null;
	const list = e.bars as {label: string; value: number; color?: string; at?: string}[];
	const max = Math.max(...list.map((b) => b.value)) || 1;
	const n = list.length;
	const t = frame - f;
	// camera (skill 3d-camera-director): slow orbit + settling pitch, one punch-in when the winning bar's figure
	// has finished counting (or at e.punchAt), micro-breathing, still for the last 10 frames
	const maxI = list.findIndex((b) => b.value === max);
	const punch = e.punchAt ? cueFrame(scene, lead, e.punchAt, f) - 3 : cueFrame(scene, lead, list[maxI]?.at, f + maxI * 7) + 16;
	const k = spring({frame: frame - punch, fps, config: {damping: 16, stiffness: 150, mass: 0.8}});
	const end = Math.max(40, scene.dur - (frame - t) - 10);
	const cam: CamP = {
		target: [0, interpolate(k, [0, 1], [2.0, 2.3]), 0],
		dist: interpolate(k, [0, 1], [14.5, 12.2]) * (1 + 0.006 * Math.sin(t / 22)),
		yaw: interpolate(t, [0, end], [-22, 16], {...clamp, easing: Easing.inOut(Easing.sin)}),
		pitch: interpolate(t, [0, 40], [26, 14], {...clamp, easing: Easing.out(Easing.cubic)}),
		fov: interpolate(k, [0, 1], [35, 31]),
	};
	const texts: Txt[] = [];
	const bars: BarM[] = list.map((b, i) => {
		const at = cueFrame(scene, lead, b.at, f + i * 7);
		const s = spring({frame: frame - at, fps, config: {damping: 13, stiffness: 120, mass: 0.8}});
		const h = Math.max(0.02, (b.value / max) * 4.0 * s);
		const x = (i - (n - 1) / 2) * 1.9;
		const col = b.color ?? (b.value === max ? c.accent : '#7D86A8');
		if (frame >= at) {
			texts.push({text: `${fmtNum(b.value * Math.min(1, s), (e.dec as number) ?? 0, channel.lang)}${e.unit ?? ''}`, pos: [x, h + 0.7, 0], size: 96, color: b.value === max ? c.accent : '#FFFFFF'});
			texts.push({text: b.label, pos: [x, 0, 1.05], size: 38, color: c.text, font: 'body', opacity: interpolate(frame - at, [0, 10], [0, 1], clamp)});
		}
		return {x, h, col, top: `#${new THREE.Color(col).lerp(new THREE.Color('#FFFFFF'), 0.35).getHexString()}`};
	});
	return (
		<Stage e={e} h={(e.h as number) ?? 1000} cam={cam} texts={texts}>
			<Bars3DScene bars={bars} rim={c.accent} />
		</Stage>
	);
};

/* ------------------------------------------------------------------ spin3d */
const Dumbbell: React.FC<{c1: string; c2: string}> = ({c1, c2}) => (
	<group rotation={[0, 0, Math.PI / 2]}>
		<mesh castShadow>
			<cylinderGeometry args={[0.16, 0.16, 2.2, 32]} />
			<meshStandardMaterial color="#C9CEDF" metalness={1} roughness={0.2} envMapIntensity={1.4} />
		</mesh>
		{[-1, 1].map((s) => (
			<group key={s} position={[0, s * 1.25, 0]}>
				<mesh castShadow rotation={[0, Math.PI / 6, 0]}>
					<cylinderGeometry args={[0.78, 0.78, 0.62, 6]} />
					<meshStandardMaterial color={c1} roughness={0.72} metalness={0} flatShading />
				</mesh>
				<mesh position={[0, -s * 0.34, 0]} castShadow>
					<cylinderGeometry args={[0.36, 0.36, 0.08, 32]} />
					<meshStandardMaterial color={c2} metalness={0.6} roughness={0.3} />
				</mesh>
			</group>
		))}
	</group>
);

const Pill: React.FC<{c1: string; c2: string}> = ({c1, c2}) => (
	<group rotation={[0, 0, Math.PI / 2.6]}>
		<mesh position={[0, 0.55, 0]} castShadow>
			<capsuleGeometry args={[0.62, 1.1, 12, 32]} />
			<meshPhysicalMaterial color={c1} roughness={0.18} clearcoat={1} clearcoatRoughness={0.1} />
		</mesh>
		<mesh position={[0, -0.55, 0]} castShadow>
			<capsuleGeometry args={[0.625, 1.1, 12, 32]} />
			<meshPhysicalMaterial color={c2} roughness={0.18} clearcoat={1} clearcoatRoughness={0.1} />
		</mesh>
	</group>
);

/** generic game case (original artwork, no logos); the cover text uses a system font (canvas cannot use CSS fonts) */
const GameBox: React.FC<{c1: string; c2: string; label: string}> = ({c1, c2, label}) => {
	const front = useMemo(() => {
		const cv = document.createElement('canvas');
		cv.width = 512;
		cv.height = 680;
		const x = cv.getContext('2d')!;
		const g = x.createLinearGradient(0, 0, 512, 680);
		g.addColorStop(0, c1);
		g.addColorStop(1, c2);
		x.fillStyle = g;
		x.fillRect(0, 0, 512, 680);
		x.fillStyle = 'rgba(255,255,255,0.16)';
		for (let i = 0; i < 6; i++) x.fillRect(0, 360 + i * 34, 512, 14 - i * 2);
		x.fillStyle = '#FFD86B';
		x.beginPath();
		x.arc(256, 380, 120, Math.PI, 0);
		x.fill();
		x.fillStyle = 'rgba(7,7,13,0.85)';
		x.fillRect(0, 560, 512, 120);
		x.fillStyle = '#FFFFFF';
		x.textAlign = 'center';
		x.font = '64px Impact, "Arial Black", sans-serif';
		const words = label.split(' ');
		const l1 = words.slice(0, Math.ceil(words.length / 2)).join(' ');
		const l2 = words.slice(Math.ceil(words.length / 2)).join(' ');
		x.fillText(l1, 256, l2 ? 612 : 640);
		if (l2) x.fillText(l2, 256, 668);
		x.fillRect(0, 0, 512, 52);
		const t = new THREE.CanvasTexture(cv);
		t.colorSpace = THREE.SRGBColorSpace;
		t.anisotropy = 8;
		return t;
	}, [c1, c2, label]);
	useEffect(() => () => front.dispose(), [front]);
	return (
		<mesh castShadow>
			<boxGeometry args={[1.9, 2.5, 0.22]} />
			{[0, 1, 2, 3].map((i) => (
				<meshStandardMaterial key={i} attach={`material-${i}`} color="#F2F4FA" roughness={0.4} />
			))}
			<meshPhysicalMaterial map={front} roughness={0.25} clearcoat={0.8} clearcoatRoughness={0.15} attach="material-4" />
			<meshStandardMaterial color="#1B1B26" roughness={0.6} attach="material-5" />
		</mesh>
	);
};

const Coin: React.FC<{c1: string}> = ({c1}) => (
	<mesh castShadow rotation={[Math.PI / 2, 0, 0]}>
		<cylinderGeometry args={[1.1, 1.1, 0.2, 64]} />
		<meshStandardMaterial color={c1} metalness={0.55} roughness={0.3} envMapIntensity={1.6} emissive={c1} emissiveIntensity={0.12} />
	</mesh>
);

export const Spin3D: React.FC<{e: Show}> = ({e}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const c = useColors();
	const {scene, lead} = useScene();
	const f = cueFrame(scene, lead, e.at, 0);
	if (frame < f) return null;
	const t = frame - f;
	const drop = spring({frame: t, fps, config: {damping: 9, stiffness: 110, mass: 0.9}});
	const lift = 1.6 + (1 - drop) * 3.2 + Math.sin(t / 14) * 0.12;
	const obj0 = (e.obj as string) ?? 'dumbbell';
	const rot = obj0 === 'box' ? Math.sin(t / 26) * 0.55 + (1 - drop) * 1.2 : t * 0.045 + (1 - drop) * 2;
	const sc = ((e.scale as number) ?? 1) * interpolate(drop, [0, 1], [0.6, 1]);
	const obj = (e.obj as string) ?? 'dumbbell';
	// camera (skill 3d-camera-director): punch-in as the object lands + gentle low angle + short orbit + breathing
	const k = spring({frame: t - 4, fps, config: {damping: 16, stiffness: 150, mass: 0.8}});
	const end = Math.max(40, scene.dur - f - 10);
	const cam: CamP = {
		target: [0, interpolate(k, [0, 1], [1.5, 1.7]), 0],
		dist: interpolate(k, [0, 1], [9 * 1.35, 9]) * (1 + 0.006 * Math.sin(t / 22)),
		yaw: interpolate(t, [0, end], [-15, 15], {...clamp, easing: Easing.inOut(Easing.sin)}),
		pitch: interpolate(k, [0, 1], [14, -4]),
		fov: interpolate(k, [0, 1], [34, 30]),
	};
	return (
		<Stage e={e} h={(e.h as number) ?? 900} cam={cam}>
			<Lights rim={c.accent} size={5} />
			<Floor color={c.accent} r={3} />
			<ContactShadow height={lift - 0.9 * sc} r={1.5 * sc} />
			<group position={[0, lift, 0]} rotation={[0.25 * Math.sin(t / 30), rot, obj === 'box' ? 0.08 : 0.18]} scale={sc}>
				{obj === 'pill' ? <Pill c1={c.accent} c2="#F4F6FB" /> : obj === 'box' ? <GameBox c1={c.accent} c2={c.accent2} label={(e.label as string) ?? ''} /> : obj === 'coin' ? <Coin c1={c.accent2} /> : <Dumbbell c1="#3A3F4E" c2={c.accent} />}
			</group>
		</Stage>
	);
};

/* ------------------------------------------------------------------ map3d */
// ORIGINAL schematic peninsula + keys (not Rockstar's map): x,y in 0..1, y down (north at the top)
const LAND: [number, number][] = [
	[0.08, 0.05], [0.62, 0.04], [0.7, 0.1], [0.74, 0.22], [0.8, 0.34], [0.86, 0.48], [0.9, 0.6], [0.88, 0.72],
	[0.8, 0.8], [0.7, 0.84], [0.6, 0.82], [0.52, 0.74], [0.46, 0.62], [0.4, 0.5], [0.34, 0.4], [0.24, 0.3],
	[0.14, 0.24], [0.06, 0.18],
];
const KEYS: [number, number, number][] = [
	[0.66, 0.9, 0.035], [0.58, 0.93, 0.03], [0.5, 0.95, 0.026], [0.42, 0.96, 0.022], [0.35, 0.965, 0.018],
];
const MW = 10; // world width of the map
const toW = (x: number, y: number): [number, number] => [(x - 0.5) * MW, (y - 0.5) * MW * 1.1];

type PinM = {x: number; z: number; s: number; bob: number; col: string; hl: boolean};

const Map3DScene: React.FC<{t: number; rise: number; pins: PinM[]; rim: string}> = ({t, rise, pins, rim}) => {
	const land = useMemo(() => {
		const s = new THREE.Shape();
		LAND.forEach(([x, y], i) => {
			const [wx, wz] = toW(x, y);
			if (i === 0) s.moveTo(wx, -wz);
			else s.lineTo(wx, -wz);
		});
		s.closePath();
		const g = new THREE.ExtrudeGeometry(s, {depth: 0.35, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 3, curveSegments: 4});
		g.rotateX(-Math.PI / 2);
		return g;
	}, []);
	useEffect(() => () => land.dispose(), [land]);
	const seaFade = useMemo(fadeTex, []);
	useEffect(() => () => seaFade.dispose(), [seaFade]);
	return (
		<>
			<Lights rim={rim} keyPos={[5, 10, 4]} size={9} classic />
			<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
				<circleGeometry args={[11, 64]} />
				<meshStandardMaterial color="#0E5C7A" roughness={0.3} metalness={0.2} transparent alphaMap={seaFade} opacity={0.95} depthWrite={false} />
			</mesh>
			{Array.from({length: 26}, (_, i) => {
				const x = ((i * 37) % 16) - 8 + Math.sin((t + i * 9) / 40) * 0.5;
				const z = ((i * 53) % 14) - 7;
				return (
					<mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.0, z]}>
						<planeGeometry args={[0.9, 0.05]} />
						<meshBasicMaterial color="#FFFFFF" transparent opacity={0.18 + 0.15 * Math.sin((t + i * 13) / 10)} />
					</mesh>
				);
			})}
			<group scale={[1, Math.max(0.01, rise), 1]}>
				<mesh geometry={land} castShadow receiveShadow>
					<meshStandardMaterial color="#3FA66B" roughness={0.85} />
				</mesh>
				<mesh geometry={land} position={[0, -0.06, 0]} scale={[1.015, 1, 1.015]}>
					<meshStandardMaterial color="#E8D39A" roughness={0.9} />
				</mesh>
				{KEYS.map(([x, y, r], i) => {
					const [wx, wz] = toW(x, y);
					return (
						<mesh key={i} position={[wx, 0.12, wz]} castShadow receiveShadow>
							<cylinderGeometry args={[r * MW, r * MW * 1.1, 0.25, 20]} />
							<meshStandardMaterial color="#4DB877" roughness={0.85} />
						</mesh>
					);
				})}
			</group>
			{pins.map((p, i) =>
				p.s <= 0 ? null : (
					<group key={i} position={[p.x, 0.45 + p.bob, p.z]} scale={p.s}>
						<mesh position={[0, 0.55, 0]} rotation={[Math.PI, 0, 0]} castShadow>
							<coneGeometry args={[0.22, 0.7, 24]} />
							<meshStandardMaterial color={p.col} roughness={0.35} />
						</mesh>
						<mesh position={[0, 1.0, 0]} castShadow>
							<sphereGeometry args={[0.3, 32, 16]} />
							<meshStandardMaterial color={p.col} roughness={0.3} emissive={p.col} emissiveIntensity={p.hl ? 0.5 : 0.15} />
						</mesh>
					</group>
				),
			)}
		</>
	);
};

export const Map3D: React.FC<{e: Show}> = ({e}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const c = useColors();
	const {scene, lead} = useScene();
	const f = cueFrame(scene, lead, e.at, 0);
	if (frame < f) return null;
	const t = frame - f;
	const h = (e.h as number) ?? 1100;
	const y = (e.y as number) ?? 900;
	const list = (e.pins as {label: string; x: number; y: number; at?: string}[]) ?? [];
	const rise = spring({frame: t, fps, config: {damping: 14, stiffness: 90}});
	const fi = (e.focus as number) ?? -1;
	const fAt = cueFrame(scene, lead, e.focusAt as string | undefined, f + 45);
	const fly = fi >= 0 && list[fi] ? interpolate(frame, [fAt, fAt + 40], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)}) : 0;
	const fp = fi >= 0 && list[fi] ? toW(list[fi].x, list[fi].y) : [0, 0];
	const cam: CamP = {
		target: [fp[0] * fly, 0.3, 1.0 * (1 - fly) + fp[1] * fly], // overview looks a bit south: the map sits higher, clear of the subtitles
		dist: interpolate(fly, [0, 1], [21, 11]),
		pitch: interpolate(fly, [0, 1], [58, 42]) + interpolate(t, [0, 30], [8, 0], clamp),
		yaw: interpolate(t, [0, 200], [-12, 10], {...clamp, easing: Easing.inOut(Easing.sin)}),
		fov: 34,
	};
	const texts: Txt[] = [];
	const pins: PinM[] = list.map((p, i) => {
		const at = cueFrame(scene, lead, p.at, f + 20 + i * 10);
		const s = frame < at ? 0 : spring({frame: frame - at, fps, config: {damping: 8, stiffness: 160}});
		const [wx, wz] = toW(p.x, p.y);
		const hl = i === fi && fly > 0.5;
		const bob = Math.sin((frame - at) / 8) * 0.06;
		if (s > 0) texts.push({text: p.label, pos: [wx, 0.45 + bob + 1.75 * s, wz], size: hl ? 64 : 50, color: hl ? c.accent : '#FFFFFF', opacity: Math.min(1, s)});
		return {x: wx, z: wz, s, bob, col: hl ? c.accent : c.accent2, hl};
	});
	return (
		<>
			<Stage e={e} h={h} cam={cam} texts={texts}>
				<Map3DScene t={t} rise={rise} pins={pins} rim={c.accent} />
			</Stage>
			{e.note ? (
				<div style={{position: 'absolute', left: 0, width: 1080, top: y - h / 2 + 10, textAlign: 'center', fontFamily: BODY, fontWeight: 800, fontSize: 30, color: c.dim, letterSpacing: 2}}>{e.note as string}</div>
			) : null}
		</>
	);
};
