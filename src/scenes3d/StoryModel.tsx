import React, {useEffect, useMemo, useState} from 'react';
import {continueRender, delayRender, staticFile} from 'remotion';
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';

/*
 * Optional light .glb models for story3d (08/12/2026): {type: "model", src: "models/<name>.glb", height? (1.6),
 * fallback?: "block" | "pier" | "car" | "train" | "plane" | "none" (procedural piece drawn if the file is missing or
 * broken), ...fields of the fallback}.
 *
 * - Files live in public/models/ (not in git; keep them small, < 2 MB, no Draco needed). Only models with a licence
 *   that allows commercial reuse (CC0 / CC-BY with credit in post.md).
 * - Loaded once per file with GLTFLoader, with delayRender so every frame waits for it; a failed load (404, bad file)
 *   resolves to null and the scene draws the fallback instead, so a missing file never breaks a render.
 * - The model is normalised: centred in x/z, standing on the floor (min y = 0) and scaled to `height`.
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

/** the loaded scene (null = failed, undefined = still loading) */
export const useGlb = (src: string | undefined): THREE.Group | null | undefined => {
	const ok = typeof src === 'string' && /^models\/[\w.-]+\.glb$/.test(src);
	const [, setTick] = useState(0);
	const [handle] = useState(() => (ok && !CACHE.has(src!) ? delayRender(`glb ${src}`, {timeoutInMilliseconds: 25000}) : null));
	useEffect(() => {
		if (!ok || handle === null) return;
		load(src!).then(() => {
			setTick((n) => n + 1);
			continueRender(handle);
		});
	}, [ok, src, handle]);
	if (!ok) return null;
	return CACHE.has(src!) ? CACHE.get(src!) : undefined;
};

export const ModelGlb: React.FC<{src: string; height: number; fallback: React.ReactNode}> = ({src, height, fallback}) => {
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
		const box = new THREE.Box3().setFromObject(o);
		const size = box.getSize(new THREE.Vector3());
		const k = size.y > 1e-6 ? height / size.y : 1;
		const g = new THREE.Group();
		o.position.set(-(box.min.x + size.x / 2), -box.min.y, -(box.min.z + size.z / 2));
		g.add(o);
		g.scale.setScalar(k);
		return g;
	}, [scene, height]);
	if (scene === undefined) return null; // loading: the frame waits (delayRender)
	if (!obj) return <>{fallback}</>;
	return <primitive object={obj} />;
};
