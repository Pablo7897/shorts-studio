import {CamP, V3} from '../three3d';

/*
 * story3d v2 (08/12/2026): variety for stories-es / stories-en without slowing the CPU render.
 *
 *   escenario: "exterior" | "interior" | "blueprint" | "macro"   the set around the story (StorySets.tsx)
 *   plano:     "general" | "detalle" | "contrapicado" | "travelling"   shot type, laid over the scene's `cam` keys
 *
 * The same formulas live in tools/make.py (`story_plano_cam`), which uses them to check that no person is cut
 * off by the frame edges. Change both together.
 */
export const STORY_ESCENARIOS = ['exterior', 'interior', 'blueprint', 'macro'];
export const STORY_PLANOS = ['general', 'detalle', 'contrapicado', 'travelling'];

/** default atmosphere / floor surface of each set when the guion does not give one */
export const ESCENARIO_ATMOS: Record<string, string> = {exterior: 'day-sky', interior: 'lab-clean', blueprint: 'studio-dark', macro: 'sunset-warm'};
export const ESCENARIO_SURFACE: Record<string, string> = {exterior: 'grass', interior: 'paving', blueprint: 'grid', macro: 'sand'};

const D2R = Math.PI / 180;

/** camera eye height above the floor */
const eyeY = (c: CamP) => c.target[1] + c.dist * Math.sin(c.pitch * D2R);

/** low camera looking up: keeps the eye at `eye` above the floor and aims a little higher */
const lowShot = (c: CamP, eye: number, lift: number, distK: number, maxUp: number): CamP => {
	const target: V3 = [c.target[0], c.target[1] + lift, c.target[2]];
	const dist = c.dist * distK;
	const s = Math.max(-0.95, Math.min(0.95, (eye - target[1]) / dist));
	return {...c, target, dist, pitch: Math.max(-maxUp, Math.asin(s) / D2R)};
};

/**
 * Shot type and set over a camera. `p` = progress of the scene 0..1 (only `travelling` uses it).
 *   general       wider and a bit higher: the whole place
 *   detalle       close-up: 0.62 × distance, narrower lens
 *   contrapicado  eye at 0.45 over the floor, looking up: the subject looks big
 *   travelling    the camera slides sideways along the scene (target x −0.8 → +0.8, yaw −14 → +14)
 *   macro (set)   eye at 0.18 over the floor, wide lens, closer: everything looks giant
 */
export const planoCam = (c0: CamP, plano: unknown, escenario: unknown, p: number): CamP => {
	let c: CamP = {...c0, target: [...c0.target] as V3};
	if (escenario === 'macro') {
		c = lowShot({...c, fov: c.fov + 8}, 0.18, 0.5, 0.8, 22);
	}
	if (plano === 'general') c = {...c, dist: c.dist * 1.3, pitch: c.pitch + 6};
	else if (plano === 'detalle') c = {...c, dist: c.dist * 0.62, fov: Math.max(24, c.fov - 6)};
	else if (plano === 'contrapicado' && escenario !== 'macro') c = lowShot(c, 0.45, 0.8, 0.9, 18);
	else if (plano === 'travelling') {
		const q = Math.max(0, Math.min(1, p));
		const s = q * q * (3 - 2 * q); // smoothstep
		c = {...c, target: [c.target[0] - 0.8 + 1.6 * s, c.target[1], c.target[2]], yaw: c.yaw - 14 + 28 * s};
	}
	// never under the floor
	if (eyeY(c) < 0.12) c = lowShot(c, 0.12, 0, 1, 25);
	return c;
};
