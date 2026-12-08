import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {BODY, clamp, SceneContext} from './core';
import {Mascot} from './mascot';
import {Channel, SceneData} from './types';

// Transparent layer for streamer-clip Shorts (tools/clipshort.py): the channel mascot sits under the clip
// and comments with speech bubbles. It never covers the clip and adds no sound.

export type Comment = {at: number; to: number; text: string; pose?: string; face?: string};
export type ClipOverlayProps = {channel: Channel; total: number; comments: Comment[]; layout: {mascotX: number; mascotY: number; scale: number; bubble: {x: number; y: number; w: number}}};

const scene: SceneData = {say: '', show: {type: 'clip'}, words: [], audio: '', from: 0, dur: 1};

const Bubble: React.FC<{c: Comment; channel: Channel; box: {x: number; y: number; w: number}; tailX: number}> = ({c, channel, box, tailX}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const f0 = Math.round(c.at * fps);
	const f1 = Math.round(c.to * fps);
	if (frame < f0 || frame > f1 + 8) return null;
	const p = spring({frame: frame - f0, fps, config: {damping: 11, stiffness: 190, mass: 0.6}});
	const out = interpolate(frame, [f1, f1 + 8], [1, 0], clamp);
	const col = channel.colors;
	return (
		<div
			style={{
				position: 'absolute',
				left: box.x,
				top: box.y,
				width: box.w,
				transformOrigin: `${tailX - box.x}px 100%`,
				transform: `scale(${0.6 + 0.4 * p})`,
				opacity: Math.min(p * 1.4, 1) * out,
			}}
		>
			<div
				style={{
					background: '#FFFFFF',
					border: `6px solid ${col.accent}`,
					borderRadius: 34,
					padding: '18px 26px',
					fontFamily: BODY,
					fontWeight: 900,
					fontSize: 44,
					lineHeight: 1.12,
					color: '#14102A',
					boxShadow: `0 10px 0 ${col.bg1}`,
				}}
			>
				{c.text}
			</div>
			{/* tail pointing at the mascot's head */}
			<svg width={70} height={46} style={{position: 'absolute', left: tailX - box.x - 20, top: '100%', marginTop: -6}}>
				<path d="M 4 0 L 50 0 L 8 42 Z" fill="#FFFFFF" stroke={col.accent} strokeWidth={6} strokeLinejoin="round" />
				<rect x={8} y={0} width={40} height={7} fill="#FFFFFF" />
			</svg>
		</div>
	);
};

export const ClipOverlay: React.FC<ClipOverlayProps> = ({channel, comments, layout}) => {
	const {fps} = useVideoConfig();
	// pose/face follow the comments; frames are absolute because the scene starts at 0 with no lead
	const poses = [{pose: 'idle'}, ...comments.map((c) => ({pose: c.pose ?? 'point', at: Math.round(c.at * fps)}))];
	const faces = [{face: 'happy'}, ...comments.map((c) => ({face: c.face ?? 'surprised', at: Math.round(c.at * fps)}))];
	return (
		<SceneContext.Provider value={{channel, scene, index: 0, lead: 0}}>
			<AbsoluteFill>
				<Mascot x={layout.mascotX} y={layout.mascotY} scale={layout.scale} poses={poses} faces={faces} talk={false} />
				{comments.map((c, i) => (
					<Bubble key={i} c={c} channel={channel} box={layout.bubble} tailX={layout.mascotX + 60 * layout.scale} />
				))}
			</AbsoluteFill>
		</SceneContext.Provider>
	);
};
