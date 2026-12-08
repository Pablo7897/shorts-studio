import React, {createContext, useContext} from 'react';
import {Easing, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {loadFont as loadAnton} from '@remotion/google-fonts/Anton';
import {loadFont as loadMontserrat} from '@remotion/google-fonts/Montserrat';
import {Channel, SceneData} from './types';

export const TITLE = loadAnton().fontFamily;
export const BODY = loadMontserrat('normal', {weights: ['700', '800', '900']}).fontFamily;

export const W = 1080;
export const H = 1920;
// YouTube Shorts UI: keep important things inside this box
// (top bar, bottom title/channel block and the right-hand button column)
export const SAFE = {top: 230, bottom: 1440, left: 70, right: 930};

export const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
export const easeOut = Easing.bezier(0.16, 1, 0.3, 1);

export type Ctx = {channel: Channel; scene: SceneData; index: number; lead: number};
export const SceneContext = createContext<Ctx | null>(null);
export const useScene = () => {
	const c = useContext(SceneContext);
	if (!c) throw new Error('useScene outside a scene');
	return c;
};
export const useColors = () => useScene().channel.colors;

export const norm = (s: string) =>
	s
		.normalize('NFD')
		.replace(/[̀-ͯ]/g, '')
		.toLowerCase()
		.replace(/[^a-z0-9ñ]/g, '');

/**
 * Frame (relative to the scene start) where a cue happens.
 * at: "palabra", "palabra#2" (2nd occurrence), or a number of frames.
 */
export const cueFrame = (scene: SceneData, lead: number, at: string | number | undefined, fallback = 0): number => {
	if (at === undefined || at === null) return fallback;
	if (typeof at === 'number') return at;
	const [w, nth] = at.split('#');
	const target = norm(w);
	let count = 0;
	for (const word of scene.words) {
		if (norm(word.text) === target) {
			count++;
			if (count === (nth ? Number(nth) : 1)) return lead + Math.round(word.start * 30);
		}
	}
	throw new Error(`Cue "${at}" not found in scene: ${scene.say}`);
};

export const useCue = (at: string | number | undefined, fallback = 0) => {
	const {scene, lead} = useScene();
	return cueFrame(scene, lead, at, fallback);
};

/** Is the voice speaking at this frame? returns 0..1 mouth opening */
export const useMouth = () => {
	const frame = useCurrentFrame();
	const {scene, lead} = useScene();
	const t = (frame - lead) / 30;
	for (const w of scene.words) {
		if (t >= w.start && t <= w.end) {
			const p = (t - w.start) / Math.max(0.05, w.end - w.start);
			return 0.35 + 0.65 * Math.abs(Math.sin(p * Math.PI * Math.max(1, Math.round((w.end - w.start) / 0.12))));
		}
	}
	return 0;
};

export const useAppear = (from: number, damping = 13) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	return spring({frame: frame - from, fps, config: {damping, stiffness: 170, mass: 0.7}});
};

export const Pop: React.FC<{
	at?: string | number;
	delay?: number;
	from?: 'scale' | 'up' | 'left' | 'right' | 'down';
	style?: React.CSSProperties;
	children: React.ReactNode;
}> = ({at, delay = 0, from = 'scale', style, children}) => {
	const f = useCue(at, 0) + delay;
	const frame = useCurrentFrame();
	const p = useAppear(f);
	if (frame < f) return null;
	const t =
		from === 'scale'
			? `scale(${interpolate(p, [0, 1], [0.4, 1])})`
			: from === 'up'
			? `translateY(${interpolate(p, [0, 1], [140, 0])}px)`
			: from === 'down'
			? `translateY(${interpolate(p, [0, 1], [-140, 0])}px)`
			: from === 'left'
			? `translateX(${interpolate(p, [0, 1], [-400, 0])}px)`
			: `translateX(${interpolate(p, [0, 1], [400, 0])}px)`;
	return <div style={{...style, transform: `${style?.transform ?? ''} ${t}`, opacity: Math.min(1, p * 1.5)}}>{children}</div>;
};

/** Big two-line headline at the top of a scene */
export const Headline: React.FC<{top?: string; main: string; accentMain?: boolean; color?: string; y?: number; size?: number}> = ({
	top,
	main,
	accentMain,
	color,
	y = 250,
	size = 120,
}) => {
	const c = useColors();
	const frame = useCurrentFrame();
	const p = useAppear(0, 12);
	return (
		<div style={{position: 'absolute', top: y, left: SAFE.left, width: SAFE.right - SAFE.left + 80, textAlign: 'center'}}>
			{top ? (
				<div
					style={{
						fontFamily: BODY,
						fontWeight: 900,
						fontSize: 40,
						letterSpacing: 4,
						color: c.accent2,
						opacity: interpolate(frame, [0, 6], [0, 1], clamp),
						marginBottom: 6,
					}}
				>
					{top}
				</div>
			) : null}
			<div
				style={{
					fontFamily: TITLE,
					fontSize: size,
					lineHeight: 1.0,
					color: color ?? (accentMain ? c.accent : c.text),
					transform: `scale(${interpolate(p, [0, 1], [1.15, 1])})`,
					textShadow: '0 8px 0 rgba(0,0,0,0.35)',
				}}
			>
				{main}
			</div>
		</div>
	);
};

/** Rounded label pill */
export const Tag: React.FC<{children: React.ReactNode; color?: string; text?: string; size?: number}> = ({
	children,
	color,
	text,
	size = 44,
}) => {
	const c = useColors();
	return (
		<div
			style={{
				display: 'inline-block',
				background: color ?? c.accent,
				color: text ?? '#0B0B14',
				fontFamily: BODY,
				fontWeight: 900,
				fontSize: size,
				padding: `${size * 0.25}px ${size * 0.6}px`,
				borderRadius: size,
				boxShadow: '0 10px 30px rgba(0,0,0,0.35)',
				whiteSpace: 'nowrap',
			}}
		>
			{children}
		</div>
	);
};
