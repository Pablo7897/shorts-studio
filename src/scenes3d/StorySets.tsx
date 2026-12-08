import React, {useMemo} from 'react';
import * as THREE from 'three';

/*
 * Sets of story3d v2 (08/12/2026): what surrounds the story, so stories stop looking like one empty floor.
 * Low-poly and few meshes (fast CPU render); everything static or moved from the frame (never useFrame).
 * The story objects stay around the centre (|x|, |z| < 4); sets keep that area free.
 *
 *   exterior   relief on the horizon (hills), a few toon trees, drifting clouds
 *   interior   lab / office corner: back wall with a window, partial side wall, table, shelf, lamp
 *   blueprint  dark plan table: blueprint sheet with a technical grid, frame, title block, rolled plans, set square
 *   macro      ground level: pebbles and grass blades in front, so the camera at floor height makes things giant
 */

type P = {kind: string; t: number; gy: number; accent: string; accent2: string; floor: string};

/** deterministic pseudo-random 0..1 */
const rnd = (i: number) => {
	const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
	return s - Math.floor(s);
};

const M: React.FC<{c: string; r?: number; e?: number}> = ({c, r = 0.8, e = 0}) => (
	<meshStandardMaterial color={c} roughness={r} emissive={e > 0 ? c : '#000000'} emissiveIntensity={e} />
);

const Exterior: React.FC<P> = ({t, gy}) => {
	const hills = useMemo(
		() =>
			Array.from({length: 9}).map((_, i) => {
				const a = (-0.95 + (i / 8) * 1.9) * Math.PI * 0.5 - Math.PI / 2; // arc behind the scene (−z)
				const r = 30 + rnd(i) * 10;
				return {p: [Math.cos(a) * r, 0, Math.sin(a) * r] as [number, number, number], s: [6 + rnd(i + 9) * 6, 1.4 + rnd(i + 3) * 1.8, 4 + rnd(i + 5) * 4] as [number, number, number], c: i % 3 === 0 ? '#5C8F56' : i % 3 === 1 ? '#6FA35F' : '#7E9B6A'};
			}),
		[],
	);
	const trees = useMemo(
		() =>
			Array.from({length: 7}).map((_, i) => {
				const side = i % 2 ? 1 : -1;
				return {p: [side * (6.5 + rnd(i + 20) * 5), 0, -4 - rnd(i + 30) * 9] as [number, number, number], s: 0.8 + rnd(i + 40) * 0.6};
			}),
		[],
	);
	return (
		<group position={[0, gy, 0]}>
			{hills.map((h, i) => (
				<mesh key={`h${i}`} position={h.p} scale={h.s} receiveShadow userData={{noLines: true}}>
					<sphereGeometry args={[1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
					<M c={h.c} r={0.95} />
				</mesh>
			))}
			{trees.map((tr, i) => (
				<group key={`t${i}`} position={tr.p} scale={tr.s}>
					<mesh position={[0, 0.5, 0]} castShadow>
						<cylinderGeometry args={[0.12, 0.16, 1, 8]} />
						<M c="#7A5636" />
					</mesh>
					<mesh position={[0, 1.6, 0]} castShadow>
						<coneGeometry args={[0.75, 1.9, 10]} />
						<M c="#3F7D45" />
					</mesh>
				</group>
			))}
			{/* clouds: 5 puffy clusters drifting slowly */}
			{Array.from({length: 5}).map((_, i) => {
				const x = ((-16 + i * 8 + t * 0.012 * (1 + rnd(i) * 0.6) + 20) % 40) - 20;
				return (
					<group key={`c${i}`} position={[x, 8 + rnd(i + 50) * 3, -16 - rnd(i + 60) * 10]} scale={1 + rnd(i + 70) * 0.8}>
						{[[-0.9, 0, 0, 0.8], [0, 0.3, 0, 1.05], [0.95, 0, 0, 0.75]].map(([cx, cy, cz, r], j) => (
							<mesh key={j} position={[cx, cy, cz]} userData={{noLines: true}}>
								<sphereGeometry args={[r, 12, 8]} />
								<M c="#FFFFFF" r={1} />
							</mesh>
						))}
					</group>
				);
			})}
		</group>
	);
};

const Interior: React.FC<P> = ({gy, accent, accent2}) => {
	const wall = '#DDE3EA';
	const wall2 = '#C9D1DC';
	return (
		<group position={[0, gy, 0]}>
			{/* back wall with a window (4 boxes around the opening) */}
			<mesh position={[-4.5, 2.6, -6]} receiveShadow castShadow>
				<boxGeometry args={[7, 5.2, 0.25]} />
				<M c={wall} />
			</mesh>
			<mesh position={[5.5, 2.6, -6]} receiveShadow castShadow>
				<boxGeometry args={[5, 5.2, 0.25]} />
				<M c={wall} />
			</mesh>
			<mesh position={[1.5, 0.75, -6]} receiveShadow>
				<boxGeometry args={[3, 1.5, 0.25]} />
				<M c={wall} />
			</mesh>
			<mesh position={[1.5, 4.6, -6]} receiveShadow>
				<boxGeometry args={[3, 1.2, 0.25]} />
				<M c={wall} />
			</mesh>
			{/* window glass and frame */}
			<mesh position={[1.5, 2.75, -6.05]} userData={{noHull: true, noLines: true}}>
				<planeGeometry args={[3, 2.5]} />
				<meshStandardMaterial color="#9CCDEE" emissive="#9CCDEE" emissiveIntensity={0.35} transparent opacity={0.85} />
			</mesh>
			<mesh position={[1.5, 2.75, -5.95]}>
				<boxGeometry args={[0.08, 2.5, 0.08]} />
				<M c={wall2} />
			</mesh>
			{/* partial side wall (does not reach the camera side) */}
			<mesh position={[-8, 2.6, -3.5]} receiveShadow castShadow>
				<boxGeometry args={[0.25, 5.2, 5]} />
				<M c={wall2} />
			</mesh>
			{/* skirting accent stripe */}
			<mesh position={[-1, 0.12, -5.85]}>
				<boxGeometry args={[14, 0.24, 0.05]} />
				<M c={accent} />
			</mesh>
			{/* table with a monitor and papers, back right */}
			<group position={[5.2, 0, -3.6]}>
				<mesh position={[0, 0.9, 0]} castShadow receiveShadow>
					<boxGeometry args={[2.6, 0.12, 1.2]} />
					<M c="#A9774E" />
				</mesh>
				{[[-1.15, -0.5], [1.15, -0.5], [-1.15, 0.5], [1.15, 0.5]].map(([lx, lz], i) => (
					<mesh key={i} position={[lx, 0.42, lz]} castShadow>
						<boxGeometry args={[0.1, 0.84, 0.1]} />
						<M c="#5B4634" />
					</mesh>
				))}
				<mesh position={[-0.4, 1.35, -0.2]} castShadow>
					<boxGeometry args={[0.9, 0.6, 0.06]} />
					<M c="#232A38" />
				</mesh>
				<mesh position={[-0.4, 1.35, -0.16]} userData={{noLines: true}}>
					<planeGeometry args={[0.8, 0.5]} />
					<M c={accent2} e={0.5} />
				</mesh>
				<mesh position={[0.7, 0.97, 0.1]} rotation={[0, 0.3, 0]} userData={{noLines: true}}>
					<boxGeometry args={[0.6, 0.02, 0.45]} />
					<M c="#F4F6FA" />
				</mesh>
			</group>
			{/* shelf with boxes, back left */}
			<group position={[-5, 0, -5.4]}>
				{[0.9, 1.9, 2.9].map((y, i) => (
					<mesh key={i} position={[0, y, 0]} castShadow receiveShadow>
						<boxGeometry args={[2.4, 0.08, 0.6]} />
						<M c="#8E6A4A" />
					</mesh>
				))}
				{[[-0.7, 1.15, '#4E7AC7'], [0.1, 1.15, '#E0574F'], [0.6, 2.15, '#F3D36B'], [-0.5, 2.15, '#8FD18B'], [0.4, 3.15, '#B79BE8']].map(([bx, by, bc], i) => (
					<mesh key={`b${i}`} position={[bx as number, by as number, 0]} castShadow>
						<boxGeometry args={[0.45, 0.42, 0.4]} />
						<M c={bc as string} />
					</mesh>
				))}
			</group>
			{/* floor lamp */}
			<group position={[-6.2, 0, 0.5]}>
				<mesh position={[0, 1.2, 0]} castShadow>
					<cylinderGeometry args={[0.04, 0.04, 2.4, 8]} />
					<M c="#3B4260" />
				</mesh>
				<mesh position={[0, 2.45, 0]} castShadow>
					<coneGeometry args={[0.35, 0.45, 16, 1, true]} />
					<M c={accent} e={0.25} />
				</mesh>
			</group>
		</group>
	);
};

const Blueprint: React.FC<P> = ({gy, accent2}) => {
	const sheet = '#173E7A';
	const ink = '#9CC8FF';
	return (
		<group position={[0, gy, 0]}>
			{/* the sheet, slightly above the table */}
			<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} receiveShadow userData={{noToon: true}}>
				<planeGeometry args={[14, 9]} />
				<meshStandardMaterial color={sheet} roughness={0.9} />
			</mesh>
			<gridHelper args={[14, 28, ink, '#3F6DB0']} position={[0, 0.02, 0]} scale={[1, 1, 9 / 14]} />
			{/* white frame */}
			{[[0, 4.4, 13.6, 0.06], [0, -4.4, 13.6, 0.06], [6.75, 0, 0.06, 8.8], [-6.75, 0, 0.06, 8.8]].map(([fx, fz, w, d], i) => (
				<mesh key={i} position={[fx, 0.03, fz]} userData={{noLines: true, noHull: true}}>
					<boxGeometry args={[w, 0.01, d]} />
					<meshBasicMaterial color="#EAF3FF" />
				</mesh>
			))}
			{/* title block, bottom right corner */}
			<mesh position={[5.2, 0.03, 3.6]} userData={{noLines: true, noHull: true}}>
				<boxGeometry args={[2.6, 0.01, 1.2]} />
				<meshBasicMaterial color="#2C5A9E" />
			</mesh>
			{[0, 0.4].map((dz, i) => (
				<mesh key={`l${i}`} position={[5.2, 0.04, 3.3 + dz]} userData={{noLines: true, noHull: true}}>
					<boxGeometry args={[2.2, 0.01, 0.04]} />
					<meshBasicMaterial color={ink} />
				</mesh>
			))}
			{/* rolled plans and a set square on the table */}
			{[[-6.2, -5.4, 0.2], [-5.5, -5.7, -0.15]].map(([rx, rz, ry], i) => (
				<mesh key={`r${i}`} position={[rx, 0.22, rz]} rotation={[0, ry, Math.PI / 2]} castShadow>
					<cylinderGeometry args={[0.2, 0.2, 2.6, 16]} />
					<M c={i ? '#E9EEF5' : '#CFE0FF'} />
				</mesh>
			))}
			<mesh position={[6.4, 0.05, -4.9]} rotation={[-Math.PI / 2, 0, 0.4]} castShadow userData={{noLines: true}}>
				<shapeGeometry args={[new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(1.8, 0), new THREE.Vector2(0, 1.2)])]} />
				<meshStandardMaterial color={accent2} transparent opacity={0.7} side={THREE.DoubleSide} />
			</mesh>
		</group>
	);
};

const Macro: React.FC<P> = ({gy, t}) => {
	const stones = useMemo(
		() =>
			Array.from({length: 26}).map((_, i) => {
				const a = rnd(i) * Math.PI * 2;
				const r = 2.5 + rnd(i + 100) * 8;
				return {p: [Math.cos(a) * r, 0, Math.sin(a) * r * 0.8 + 1.5] as [number, number, number], s: 0.12 + rnd(i + 200) * 0.38, c: ['#9C8F7C', '#B3A58E', '#7F7466', '#C7BBA4'][i % 4]};
			}),
		[],
	);
	const blades = useMemo(
		() =>
			Array.from({length: 22}).map((_, i) => {
				const side = i % 2 ? 1 : -1;
				return {p: [side * (2.6 + rnd(i + 300) * 4.5), 0, 0.5 + rnd(i + 400) * 4] as [number, number, number], h: 0.9 + rnd(i + 500) * 1.6, lean: (rnd(i + 600) - 0.5) * 0.5, ph: rnd(i + 700) * 6};
			}),
		[],
	);
	return (
		<group position={[0, gy, 0]}>
			{stones.map((s, i) => (
				<mesh key={`s${i}`} position={s.p} scale={[s.s * 1.3, s.s * 0.6, s.s]} castShadow receiveShadow>
					<sphereGeometry args={[1, 10, 7]} />
					<M c={s.c} r={0.95} />
				</mesh>
			))}
			{blades.map((b, i) => (
				<mesh key={`g${i}`} position={[b.p[0], b.h / 2, b.p[2]]} rotation={[0, i, b.lean + 0.05 * Math.sin(t / 18 + b.ph)]} castShadow>
					<coneGeometry args={[0.07, b.h, 4]} />
					<M c={i % 3 ? '#5E9A4B' : '#77B25E'} />
				</mesh>
			))}
		</group>
	);
};

export const StorySet: React.FC<P> = (p) =>
	p.kind === 'exterior' ? <Exterior {...p} /> : p.kind === 'interior' ? <Interior {...p} /> : p.kind === 'blueprint' ? <Blueprint {...p} /> : p.kind === 'macro' ? <Macro {...p} /> : null;
