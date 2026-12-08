import React from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {clamp, useColors, useScene} from '../core';
import {Txt, V3} from '../three3d';
import {Show} from '../types';
import {baseCam, cue, Cue, enter, pick, ToonStage3D} from './kit3d';

/*
 * layers3d (07/12/2026): a cross-section whose layers come apart to show what is inside (skin / fat / muscle,
 * the layers of a road, of the Earth, of a cable, of a wall...).
 *
 *   {k: "layers3d", at, shape?: "slab" | "disc" | "core", layers: [{label, color?, h? (thickness, 0.5)}] (2–6,
 *    listed from the BOTTOM / the OUTSIDE for "core"), splitAt? (word when they separate; default shortly after
 *    `at`), gap? (0.55), camMove, cam?}
 *
 *   slab  stacked boxes that lift apart (a wall, a road, the skin)
 *   disc  stacked round slices (a muscle in section, a tree trunk, a pill)
 *   core  concentric shells with a quarter cut away (the Earth, a cable, an artery); inner shells rise out
 *
 * Labels (pills) appear next to each layer one after another as they separate.
 */

export const LAYER_SHAPES = ['slab', 'disc', 'core'];
const PALETTE = ['#E9B48A', '#F3D36B', '#E0574F', '#7FB8E8', '#8FD18B', '#B79BE8'];

type Layer = {label?: string; color?: string; h?: number};

const lighter = (col: string, k = 0.35) => `#${new THREE.Color(col).lerp(new THREE.Color('#FFFFFF'), k).getHexString()}`;

export const Layers3D: React.FC<{e: Show}> = ({e}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const c = useColors();
	const {scene, lead} = useScene();
	const f = cue(scene, lead, e.at as Cue, 0);
	if (frame < f) return null;
	const t = frame - f;
	const shape = LAYER_SHAPES.includes(e.shape as string) ? (e.shape as string) : 'slab';
	const list = ((e.layers as Layer[]) ?? []).slice(0, 6);
	const n = list.length || 1;
	const sf = cue(scene, lead, e.splitAt as Cue, f + 22) - f;
	const gap = (e.gap as number) ?? 0.55;
	const k = enter(t, fps);
	const end = scene.dur - (f - scene.from) - lead;
	const texts: Txt[] = [];
	const meshes: React.ReactNode[] = [];
	// each layer separates a little after the previous one
	const split = (i: number) => spring({frame: t - sf - i * 5, fps, config: {damping: 13, stiffness: 95, mass: 0.9}});
	if (shape === 'core') {
		// concentric shells: index 0 = outermost; a quarter (towards the camera) is cut away
		const R0 = 2.0;
		const H = 2.4;
		list.forEach((l, i) => {
			const r = R0 * (1 - i / (n + 0.6));
			const col = pick(l.color, c, PALETTE[i % PALETTE.length]);
			const lift = split(i) * gap * i * 1.4;
			const h = H * (1 - i * 0.06);
			meshes.push(
				<group key={i} position={[0, h / 2 + lift, 0]}>
					<mesh castShadow receiveShadow>
						<cylinderGeometry args={[r, r, h, 48, 1, false, Math.PI * 0.5, Math.PI * 1.5]} />
						<meshStandardMaterial color={col} roughness={0.6} side={THREE.DoubleSide} />
					</mesh>
					{/* the two cut faces, lighter, so the section reads */}
					{[0, Math.PI * 0.5].map((a, j) => (
						<mesh key={j} position={[Math.sin(a) * r * 0.5, 0, Math.cos(a) * r * 0.5]} rotation={[0, a + Math.PI / 2, 0]}>
							<planeGeometry args={[r, h]} />
							<meshStandardMaterial color={lighter(col)} roughness={0.7} side={THREE.DoubleSide} />
						</mesh>
					))}
				</group>,
			);
			if (l.label) {
				const op = interpolate(split(i), [0.4, 0.9], [0, 1], clamp);
				texts.push({text: l.label, pos: [r * 0.75, h + lift + 0.15, r * 0.75] as V3, size: 46, color: c.text, font: 'body', pill: true, opacity: op});
			}
		});
	} else {
		// stacked layers from the bottom: they lift apart, each one a little further
		const W = shape === 'disc' ? 1.7 : 3.4;
		let y = 0;
		list.forEach((l, i) => {
			const h = l.h ?? 0.5;
			const col = pick(l.color, c, PALETTE[i % PALETTE.length]);
			const s = split(i);
			const cy = y + h / 2 + s * gap * i;
			const sway = s * Math.sin(i * 1.9) * 0.18;
			meshes.push(
				<group key={i} position={[sway, cy, 0]} rotation={[0, s * (i % 2 ? 0.08 : -0.08), 0]}>
					<mesh castShadow receiveShadow>
						{shape === 'disc' ? <cylinderGeometry args={[W, W, h, 48]} /> : <boxGeometry args={[W, h, 2.3]} />}
						<meshStandardMaterial color={col} roughness={0.6} />
					</mesh>
				</group>,
			);
			if (l.label) {
				const op = interpolate(s, [0.4, 0.9], [0, 1], clamp);
				texts.push({text: l.label, pos: [(shape === 'disc' ? W : W / 2) + 0.35 + sway, cy, 0.3], size: 46, color: c.text, font: 'body', pill: true, opacity: op});
			}
			y += h;
		});
	}
	const tall = shape === 'core' ? 2.4 + gap * 1.4 * (n - 1) : list.reduce((a, l) => a + (l.h ?? 0.5), 0) + gap * (n - 1);
	const cam = baseCam(e, {target: [shape === 'core' ? 0.4 : 0.9, tall * 0.5, 0], dist: 10 + tall * 0.9, yaw: shape === 'core' ? 30 : 18, pitch: 18, fov: 36}, t, end);
	return (
		<ToonStage3D e={e} cam={cam} texts={texts} rim={c.accent}>
			<group scale={0.85 + 0.15 * k}>{meshes}</group>
		</ToonStage3D>
	);
};
