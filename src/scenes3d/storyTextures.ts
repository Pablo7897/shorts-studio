/*
 * Procedural textures for story3d (05/12/2026): drawn once on a canvas with a fixed seed, so every frame and every
 * render is identical and nothing is downloaded. They are near-white, so the object's colour still tints them
 * (the toon pass copies `map`), and they only add surface detail: joints, speckle, seams and rivets.
 *
 *   concrete  speckle, pores and faint formwork lines (blocks, piers, walls)
 *   stone     ashlar masonry: staggered blocks with mortar joints (towers, old buildings)
 *   metal     aircraft / steel skin: brushed streaks, panel seams and rivet rows
 *   skin      smooth painted fuselage (06/12): very faint lengthwise grain only, no seams or rivets, so a curved
 *             toon fuselage never shows "accordion" rings
 *   asphalt   dense dark and light grit (bridge decks, roads)
 *   soil      grains and small pebbles
 *   lead      mottled dull metal
 *   grass     blades and soft mowing stripes (outdoor floor)
 *   paving    square slabs with joints (outdoor floor)
 *   sand      fine grain with ripples (outdoor floor)
 *   water     soft ripple streaks (water ground; scrolls with the frame)
 */
import * as THREE from 'three';

export const STORY_TEXTURES = ['concrete', 'stone', 'metal', 'skin', 'asphalt', 'soil', 'lead', 'grass', 'paving', 'sand', 'water', 'none'];
export const STORY_SURFACES = ['grid', 'grass', 'paving', 'sand', 'concrete'];

const S = 512;
const rng = (seed: number) => () => {
	seed |= 0;
	seed = (seed + 0x6d2b79f5) | 0;
	let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
	t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
	return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const grey = (v: number, a: number) => `rgba(${v | 0},${v | 0},${v | 0},${a})`;

const speckle = (g: CanvasRenderingContext2D, r: () => number, n: number, lo: number, hi: number, a: number, size = 2) => {
	for (let i = 0; i < n; i++) {
		g.fillStyle = grey(lo + r() * (hi - lo), a * (0.4 + r() * 0.6));
		const s = size * (0.5 + r());
		g.fillRect(r() * S, r() * S, s, s);
	}
};
const blotch = (g: CanvasRenderingContext2D, r: () => number, n: number, v: number, a: number, rad: number) => {
	for (let i = 0; i < n; i++) {
		const x = r() * S, y = r() * S, rr = rad * (0.4 + r());
		const gr = g.createRadialGradient(x, y, 0, x, y, rr);
		gr.addColorStop(0, grey(v, a));
		gr.addColorStop(1, grey(v, 0));
		g.fillStyle = gr;
		g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
	}
};

const PAINT: Record<string, (g: CanvasRenderingContext2D, r: () => number) => void> = {
	concrete: (g, r) => {
		g.fillStyle = '#ECECEC';
		g.fillRect(0, 0, S, S);
		blotch(g, r, 26, 150, 0.08, 90);
		speckle(g, r, 9000, 120, 255, 0.35, 2);
		for (let i = 0; i < 70; i++) {
			g.fillStyle = grey(90, 0.35);
			g.beginPath();
			g.arc(r() * S, r() * S, 1 + r() * 2.2, 0, Math.PI * 2);
			g.fill();
		}
		g.fillStyle = grey(110, 0.12);
		for (let y = 128; y < S; y += 128) g.fillRect(0, y, S, 2);
	},
	stone: (g, r) => {
		g.fillStyle = '#F6F3EC';
		g.fillRect(0, 0, S, S);
		const rows = 8, rh = S / rows;
		for (let j = 0; j < rows; j++) {
			let x = -r() * 120;
			while (x < S) {
				const w = 90 + r() * 90;
				const v = 225 + r() * 30;
				g.fillStyle = `rgb(${v | 0},${(v - 4) | 0},${(v - 12) | 0})`;
				g.fillRect(x, j * rh, w, rh);
				// wrap so the tile repeats cleanly
				if (x + w > S) g.fillRect(x - S, j * rh, w, rh);
				g.fillStyle = 'rgba(95,82,66,0.55)';
				g.fillRect(x, j * rh, 3, rh);
				x += w;
			}
			g.fillStyle = 'rgba(95,82,66,0.6)';
			g.fillRect(0, j * rh, S, 3);
		}
		blotch(g, r, 30, 120, 0.07, 60);
		speckle(g, r, 6000, 140, 255, 0.3, 2);
		g.strokeStyle = 'rgba(120,105,90,0.18)';
		for (let i = 0; i < 14; i++) {
			g.beginPath();
			let x = r() * S, y = r() * S;
			g.moveTo(x, y);
			for (let k = 0; k < 5; k++) g.lineTo((x += (r() - 0.5) * 50), (y += (r() - 0.3) * 30));
			g.stroke();
		}
	},
	metal: (g, r) => {
		g.fillStyle = '#F3F5F8';
		g.fillRect(0, 0, S, S);
		for (let i = 0; i < 500; i++) {
			g.fillStyle = grey(r() < 0.5 ? 255 : 165, 0.03 + r() * 0.04);
			g.fillRect(0, r() * S, S, 1);
		}
		blotch(g, r, 12, 140, 0.05, 120);
		g.fillStyle = 'rgba(55,65,82,0.45)';
		for (let x = 0; x < S; x += 128) g.fillRect(x, 0, 2, S);
		for (let y = 0; y < S; y += 256) g.fillRect(0, y, S, 2);
		const rivet = (x: number, y: number) => {
			g.fillStyle = 'rgba(60,70,88,0.55)';
			g.beginPath();
			g.arc(x, y, 2.4, 0, Math.PI * 2);
			g.fill();
			g.fillStyle = 'rgba(255,255,255,0.7)';
			g.beginPath();
			g.arc(x - 0.7, y - 0.7, 1, 0, Math.PI * 2);
			g.fill();
		};
		for (let x = 0; x < S; x += 128) for (let y = 8; y < S; y += 16) { rivet(x + 7, y); rivet(x - 7 + 128, y); }
		for (let y = 0; y < S; y += 256) for (let x = 8; x < S; x += 16) { rivet(x, y + 7); rivet(x, y - 7 + 256); }
	},
	skin: (g, r) => {
		g.fillStyle = '#F5F7FA';
		g.fillRect(0, 0, S, S);
		for (let i = 0; i < 220; i++) {
			g.fillStyle = grey(r() < 0.5 ? 255 : 200, 0.012 + r() * 0.018);
			g.fillRect(0, r() * S, S, 1 + r() * 2);
		}
		blotch(g, r, 8, 170, 0.035, 160);
	},
	asphalt: (g, r) => {
		g.fillStyle = '#D9D9D9';
		g.fillRect(0, 0, S, S);
		speckle(g, r, 22000, 60, 255, 0.45, 2.2);
		blotch(g, r, 14, 90, 0.07, 80);
	},
	soil: (g, r) => {
		g.fillStyle = '#EEE6DA';
		g.fillRect(0, 0, S, S);
		blotch(g, r, 40, 110, 0.1, 50);
		speckle(g, r, 14000, 90, 255, 0.4, 2.5);
		for (let i = 0; i < 160; i++) {
			const v = 150 + r() * 90;
			g.fillStyle = `rgba(${v | 0},${(v - 10) | 0},${(v - 25) | 0},0.8)`;
			g.beginPath();
			g.ellipse(r() * S, r() * S, 2 + r() * 5, 2 + r() * 4, r() * 3, 0, Math.PI * 2);
			g.fill();
		}
	},
	lead: (g, r) => {
		g.fillStyle = '#E8EAEE';
		g.fillRect(0, 0, S, S);
		blotch(g, r, 60, 120, 0.12, 60);
		blotch(g, r, 30, 255, 0.15, 50);
		speckle(g, r, 4000, 130, 255, 0.25, 2);
	},
	grass: (g, r) => {
		g.fillStyle = '#F2F2F2';
		g.fillRect(0, 0, S, S);
		for (let j = 0; j < 4; j++) {
			g.fillStyle = grey(j % 2 ? 255 : 205, 0.35);
			g.fillRect(0, j * (S / 4), S, S / 4);
		}
		for (let i = 0; i < 9000; i++) {
			const x = r() * S, y = r() * S, l = 4 + r() * 8;
			g.strokeStyle = grey(r() < 0.55 ? 120 + r() * 60 : 255, 0.35);
			g.lineWidth = 1 + r();
			g.beginPath();
			g.moveTo(x, y);
			g.lineTo(x + (r() - 0.5) * 4, y - l);
			g.stroke();
		}
		blotch(g, r, 18, 140, 0.1, 70);
	},
	paving: (g, r) => {
		g.fillStyle = '#F0EFEC';
		g.fillRect(0, 0, S, S);
		const t = S / 4;
		for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
			g.fillStyle = grey(220 + r() * 35, 1);
			g.fillRect(i * t + 3, j * t + 3, t - 6, t - 6);
		}
		speckle(g, r, 6000, 130, 255, 0.3, 2);
		g.fillStyle = 'rgba(80,76,70,0.5)';
		for (let k = 0; k <= 4; k++) { g.fillRect(k * t - 2, 0, 4, S); g.fillRect(0, k * t - 2, S, 4); }
	},
	sand: (g, r) => {
		g.fillStyle = '#F4F0E8';
		g.fillRect(0, 0, S, S);
		speckle(g, r, 16000, 150, 255, 0.35, 1.6);
		g.strokeStyle = 'rgba(150,135,110,0.18)';
		g.lineWidth = 3;
		for (let y = 20; y < S; y += 42) {
			g.beginPath();
			for (let x = 0; x <= S; x += 16) g.lineTo(x, y + 6 * Math.sin((x / S) * Math.PI * 4 + y));
			g.stroke();
		}
	},
	water: (g, r) => {
		g.fillStyle = '#DDE8F2';
		g.fillRect(0, 0, S, S);
		for (let i = 0; i < 260; i++) {
			const x = r() * S, y = r() * S, w = 20 + r() * 70;
			g.strokeStyle = r() < 0.6 ? 'rgba(255,255,255,0.55)' : 'rgba(40,70,110,0.18)';
			g.lineWidth = 1.5 + r() * 2;
			g.beginPath();
			g.moveTo(x, y);
			g.quadraticCurveTo(x + w / 2, y - 4 - r() * 4, x + w, y);
			g.stroke();
		}
	},
};

const SEED: Record<string, number> = {concrete: 11, stone: 23, metal: 37, skin: 43, asphalt: 41, soil: 53, lead: 67, grass: 71, paving: 83, sand: 97, water: 101};
const CANVAS = new Map<string, HTMLCanvasElement>();
const TEX = new Map<string, THREE.CanvasTexture>();

/** shared texture `kind` repeated rx × ry times and turned `rot` radians (cached); null for "none" or unknown */
export const storyTex = (kind: string | undefined, rx = 1, ry = 1, rot = 0): THREE.Texture | null => {
	if (!kind || !PAINT[kind] || typeof document === 'undefined') return null;
	const qx = Math.max(0.5, Math.round(rx * 2) / 2), qy = Math.max(0.5, Math.round(ry * 2) / 2);
	const key = `${kind}|${qx}|${qy}|${rot}`;
	let t = TEX.get(key);
	if (!t) {
		let cv = CANVAS.get(kind);
		if (!cv) {
			cv = document.createElement('canvas');
			cv.width = cv.height = S;
			PAINT[kind](cv.getContext('2d')!, rng(SEED[kind] ?? 7));
			CANVAS.set(kind, cv);
		}
		t = new THREE.CanvasTexture(cv);
		t.wrapS = t.wrapT = THREE.RepeatWrapping;
		t.repeat.set(qx, qy);
		if (rot) {
			t.center.set(0.5, 0.5);
			t.rotation = rot;
		}
		t.colorSpace = THREE.SRGBColorSpace;
		t.anisotropy = 8;
		TEX.set(key, t);
	}
	return t;
};
