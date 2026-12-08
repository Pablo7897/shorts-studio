import React, {useEffect, useMemo, useState} from 'react';
import {continueRender, delayRender, staticFile} from 'remotion';
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';

/*
 * Optional light .glb models for story3d (08/12/2026): {type: "model", src: "models/<name>.glb", height? (1.6), length?,
 * foot?: [long, wide, tall] (footprint for make.py checks and camera fit),
 * fallback?: "block" | "pier" | "car" | "train" | "plane" | "none" (procedural piece drawn if the file is missing or
 * broken), ...fields of the fallback}.
 *
 * - Files live in public/models/ (not in git; keep them small, < 2 MB, no Draco needed). Only models with a licence
 *   that allows commercial reuse (CC0 / CC-BY with credit in post.md).
 * - Loaded once per file with GLTFLoader. Story3D PRELOADS every model of the scene (useGlbReady) and mounts its canvas
 *   only when all are ready: while rendering, @remotion/three draws a frame only when the frame number changes
 *   (frameloop "never"), so a model that arrived after the frame was drawn would be missing from that frame and skip the
 *   toon pass. A failed load (404, bad file) resolves to null and the scene draws the fallback instead, so a missing file
 *   never breaks a render.
 * - The model is normalised: centred in x/z, standing on the floor (min y = 0), turned so its long side lies on x (like
 *   car / train / plane; use `rot` 180 to flip it) and scaled to `height`, or with `length` to that size on its longest
 *   side (ships, planes, rockets lying down: `height` would make a long model huge).
 * - Sources and licences: public/models/_fuentes.txt (make.py warns if a used model is missing there or lacks credit).
 * - Its lit materials go through the ToonPass like the rest of the scene (flat tones + outline).
 */

const CACHE = new Map<string, THREE.Group | null>();
const LOADING = new Map<string, Promise<void>>();

const load = (src: string): Promise<void> => {
	if (LOADING.has(src)) return LOADING.get(src)!;
	const p = new Promise<void>((resolve) => {
		new GLTFLoader().load(
			staticFile(src),
			(g) => {
				CACHE.set(src, g.scene);
				resolve();
			},
			undefined,
			() => {
				CACHE.set(src, null); // missing or broken: fallback
				resolve();
			},
		);
	});
	LOADING.set(src, p);
	return p;
};

const okSrc = (src: unknown): src is string => typeof src === 'string' && /^models\/[\w.-]+\.glb$/.test(src);

/**
 * Loads every .glb in `srcs` before the scene is shown. Holds one delayRender until all are loaded (or failed) and
 * releases it only after the re-render that mounts the scene, so the canvas is created with the models inside.
 */
export const useGlbReady = (srcs: unknown[]): boolean => {
	const list = useMemo(() => [...new Set(srcs.filter(okSrc))], [srcs.join('|')]); // eslint-disable-line react-hooks/exhaustive-deps
	const done = () => list.every((s) => CACHE.has(s));
	const [ready, setReady] = useState(done);
	const [handle] = useState(() => (done() ? null : delayRender(`glb ${list.join(', ')}`, {timeoutInMilliseconds: 25000})));
	useEffect(() => {
		if (ready) return;
		let live = true;
		Promise.all(list.map(load)).then(() => live && setReady(true));
		return () => {
			live = false;
		};
	}, [ready, list]);
	useEffect(() => {
		if (ready && handle !== null) continueRender(handle); // after the commit that mounted the scene
	}, [ready, handle]);
	return ready;
};

/** the loaded scene (null = failed or bad path, undefined = not preloaded) */
export const useGlb = (src: string | undefined): THREE.Group | null | undefined => (okSrc(src) ? (CACHE.has(src) ? CACHE.get(src) : undefined) : null);

export const ModelGlb: React.FC<{src: string; height: number; length?: number; fallback: React.ReactNode}> = ({src, height, length, fallback}) => {
	const scene = useGlb(src);
	const obj = useMemo(() => {
		if (!scene) return null;
		const o = scene.clone(true);
		o.traverse((m) => {
			if ((m as THREE.Mesh).isMesh) {
				m.castShadow = true;
				m.receiveShadow = true;
			}
		});
		const pre = new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3());
		const turn = new THREE.Group(); // long side on x, like the procedural vehicles
		turn.add(o);
		if (pre.z > pre.x * 1.05) turn.rotation.y = Math.PI / 2;
		turn.updateMatrixWorld(true);
		const box = new THREE.Box3().setFromObject(turn);
		const size = box.getSize(new THREE.Vector3());
		const longest = Math.max(size.x, size.y, size.z);
		const k = typeof length === 'number' && length > 0 && longest > 1e-6 ? length / longest : size.y > 1e-6 ? height / size.y : 1;
		const g = new THREE.Group();
		turn.position.set(-(box.min.x + size.x / 2), -box.min.y, -(box.min.z + size.z / 2));
		g.add(turn);
		g.scale.setScalar(k);
		return g;
	}, [scene, height, length]);
	if (scene === undefined) return <>{fallback}</>; // not preloaded (should not happen inside Story3D)
	if (!obj) return <>{fallback}</>;
	return <primitive object={obj} />;
};
