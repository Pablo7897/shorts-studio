import React from 'react';
import {AbsoluteFill, Audio, Freeze, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Captions} from './Captions';
import {clamp, cueFrame, SceneContext} from './core';
import {VIEWS} from './scenes';
import {Scenery} from './scenery';
import {Channel, SceneData, ShortProps, Show} from './types';

const Background: React.FC<{channel: Channel; kind?: string}> = ({channel, kind}) => {
	const frame = useCurrentFrame();
	const c = channel.colors;
	const off = (frame * 1.2) % 120;
	if (kind) {
		return (
			<AbsoluteFill style={{background: c.bg1}}>
				<Scenery kind={kind} c={c} />
				{/* soft dark area where the mascot and captions live, edges stay bright */}
				<AbsoluteFill style={{background: 'radial-gradient(ellipse 60% 42% at 50% 52%, rgba(5,6,14,0.55) 0%, rgba(5,6,14,0.3) 55%, rgba(5,6,14,0) 100%)'}} />
				<AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(5,6,14,0.35) 0%, rgba(5,6,14,0) 18%, rgba(5,6,14,0) 75%, rgba(5,6,14,0.5) 100%)'}} />
			</AbsoluteFill>
		);
	}
	return (
		<AbsoluteFill style={{background: `radial-gradient(circle at 50% 38%, ${c.bg2} 0%, ${c.bg1} 70%)`}}>
			<AbsoluteFill
				style={{
					backgroundImage: `linear-gradient(${c.accent}12 2px, transparent 2px), linear-gradient(90deg, ${c.accent}12 2px, transparent 2px)`,
					backgroundSize: '120px 120px',
					backgroundPosition: `0 ${off}px`,
					maskImage: 'radial-gradient(circle at 50% 45%, black 20%, transparent 75%)',
				}}
			/>
			{Array.from({length: 18}).map((_, i) => {
				const x = (i * 197) % 1080;
				const y = (((i * 331) % 1920) - frame * (0.6 + (i % 4) * 0.25) + 1920 * 4) % 1920;
				return <div key={i} style={{position: 'absolute', left: x, top: y, width: 6 + (i % 3) * 4, height: 6 + (i % 3) * 4, borderRadius: 99, background: i % 3 ? c.accent : c.accent2, opacity: 0.18}} />;
			})}
		</AbsoluteFill>
	);
};

const FADE = 10;
const BgFade: React.FC<{fade: number; children: React.ReactNode}> = ({fade, children}) => {
	const frame = useCurrentFrame();
	return <AbsoluteFill style={{opacity: fade ? interpolate(frame, [0, fade], [0, 1], clamp) : 1}}>{children}</AbsoluteFill>;
};

const TRANSITIONS = ['zoom', 'slideLeft', 'slideUp', 'punch'];

const SceneShell: React.FC<{index: number; dur: number; children: React.ReactNode}> = ({index, dur, children}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	if (index === 0) {
		const push = interpolate(frame, [0, dur], [1, 1.04]);
		return <AbsoluteFill style={{transform: `scale(${push})`}}>{children}</AbsoluteFill>;
	}
	const p = spring({frame, fps, config: {damping: 16, stiffness: 180, mass: 0.6}});
	const kind = TRANSITIONS[(index - 1) % TRANSITIONS.length];
	const push = interpolate(frame, [0, dur], [1, 1.035]);
	let t = '';
	if (kind === 'zoom') t = `scale(${interpolate(p, [0, 1], [1.35, 1])})`;
	if (kind === 'slideLeft') t = `translateX(${interpolate(p, [0, 1], [1080, 0])}px)`;
	if (kind === 'slideUp') t = `translateY(${interpolate(p, [0, 1], [1200, 0])}px)`;
	if (kind === 'punch') t = `scale(${interpolate(p, [0, 1], [0.6, 1])}) rotate(${interpolate(p, [0, 1], [-6, 0])}deg)`;
	const blur = interpolate(frame, [0, 6], [12, 0], clamp);
	return (
		<AbsoluteFill style={{transform: `${t} scale(${push})`, filter: blur > 0.5 ? `blur(${blur}px)` : undefined, opacity: interpolate(frame, [0, 4], [0.3, 1], clamp)}}>
			{children}
		</AbsoluteFill>
	);
};

/**
 * Neon cut (GTA, 04/12/2026): a 5-frame cyan/magenta flash ("flash", default) or a fast light sweep ("sweep") when a
 * scene with a `gta3d` element starts and ends. Never on the first frame of the video nor on the last scene's end,
 * so the loop cut stays clean. `"trans": "none"` in the show turns it off.
 */
const NEON_LEN = 5;
const NeonCut: React.FC<{dur: number; enter: boolean; exit: boolean; kind: string}> = ({dur, enter, exit, kind}) => {
	const frame = useCurrentFrame();
	const fin = enter && frame < NEON_LEN ? frame / NEON_LEN : null; // 0 -> 1
	const fout = exit && frame >= dur - NEON_LEN ? (frame - (dur - NEON_LEN)) / NEON_LEN : null; // 0 -> 1
	const u = fin ?? fout;
	if (u === null) return null;
	if (kind === 'sweep') {
		const x = fin !== null ? interpolate(u, [0, 1], [-300, 1400]) : interpolate(u, [0, 1], [-300, 1400]);
		return (
			<AbsoluteFill style={{pointerEvents: 'none', mixBlendMode: 'screen'}}>
				<div style={{position: 'absolute', top: -200, left: x - 260, width: 260, height: 2400, transform: 'skewX(-18deg)', background: 'linear-gradient(90deg, rgba(34,229,255,0) 0%, rgba(34,229,255,0.9) 35%, #FFFFFF 50%, rgba(255,61,187,0.9) 65%, rgba(255,61,187,0) 100%)'}} />
			</AbsoluteFill>
		);
	}
	// flash: peaks at the cut (start of the scene for enter, end for exit)
	const a = fin !== null ? interpolate(u, [0, 1], [0.85, 0]) : interpolate(u, [0, 1], [0, 0.85]);
	return (
		<AbsoluteFill style={{pointerEvents: 'none', mixBlendMode: 'screen', opacity: a}}>
			<AbsoluteFill style={{background: 'linear-gradient(160deg, #22E5FF 0%, rgba(34,229,255,0.2) 45%, rgba(255,61,187,0.25) 55%, #FF3DBB 100%)'}} />
			<AbsoluteFill style={{background: 'radial-gradient(ellipse 60% 40% at 50% 45%, rgba(255,255,255,0.9) 0%, rgba(255,255,255,0) 70%)'}} />
		</AbsoluteFill>
	);
};

const hasGta3d = (show: Show) => Array.isArray(show.els) && show.els.some((e: Show) => e && e.k === 'gta3d');

/** all "at" cues inside a scene's show, to place pop sounds */
const collectCues = (show: Show): {at: string; sfx?: string}[] => {
	const out: {at: string; sfx?: string}[] = [];
	const walk = (o: unknown) => {
		if (Array.isArray(o)) o.forEach(walk);
		else if (o && typeof o === 'object') {
			const r = o as Record<string, unknown>;
			if (typeof r.at === 'string') out.push({at: r.at, sfx: typeof r.sfx === 'string' ? r.sfx : undefined});
			if (typeof r.stampAt === 'string') out.push({at: r.stampAt, sfx: 'boom'});
			Object.entries(r).forEach(([k, v]) => k !== 'at' && walk(v));
		}
	};
	walk(show);
	return out;
};

const SceneView: React.FC<{scene: SceneData}> = ({scene}) => {
	const View = VIEWS[scene.show.type];
	if (!View) throw new Error(`Unknown scene type: ${scene.show.type}`);
	return <View s={scene.show} />;
};

const ProgressBar: React.FC<{total: number; color: string}> = ({total, color}) => {
	const frame = useCurrentFrame();
	return (
		<div style={{position: 'absolute', top: 0, left: 0, width: 1080, height: 14, background: 'rgba(255,255,255,0.12)'}}>
			<div style={{width: `${(frame / Math.max(1, total - 1)) * 100}%`, height: '100%', background: color, boxShadow: `0 0 18px ${color}`}} />
		</div>
	);
};

export const Short: React.FC<ShortProps> = ({channel, scenes, total, music, subs, lead}) => {
	const frame = useCurrentFrame();
	const loopLen = 10;
	return (
		<AbsoluteFill style={{overflow: 'hidden'}}>
			{scenes.length === 0 ? <Background channel={channel} kind={channel.scenery} /> : null}
			{scenes.map((s, i) => (
				<Sequence key={`bg${i}`} from={Math.max(0, s.from - (i ? FADE : 0))} durationInFrames={s.dur + (i ? FADE : 0)}>
					<BgFade fade={i ? FADE : 0}>
						<Background channel={channel} kind={['shot', 'split', 'saga', 'motion'].includes(s.show.type) ? undefined : s.show.bg ?? channel.scenery} />
					</BgFade>
				</Sequence>
			))}
			{music ? <Audio src={staticFile(music)} volume={0.15} /> : null}
			{scenes.map((s, i) => (
				<Sequence key={i} from={s.from} durationInFrames={s.dur}>
					<SceneContext.Provider value={{channel, scene: s, index: i, lead}}>
						<SceneShell index={i} dur={s.dur}>
							<SceneView scene={s} />
						</SceneShell>
						{channel.id.startsWith('gta') && hasGta3d(s.show) && s.show.trans !== 'none' ? (
							<NeonCut dur={s.dur} enter={i > 0} exit={i < scenes.length - 1} kind={s.show.trans === 'sweep' ? 'sweep' : 'flash'} />
						) : null}
						<Captions subs={subs} />
					</SceneContext.Provider>
					<Sequence from={lead}>
						{s.audio ? <Audio src={staticFile(s.audio)} /> : null}
					</Sequence>
					{i === 0 ? <Audio src={staticFile('sfx/boom.wav')} volume={0.55} /> : <Audio src={staticFile('sfx/whoosh.wav')} volume={0.45} />}
					{collectCues(s.show).map((cu, j) => {
						let f = 0;
						try {
							f = cueFrame(s, lead, cu.at);
						} catch {
							return null;
						}
						return (
							<Sequence key={j} from={f}>
								<Audio src={staticFile(`sfx/${cu.sfx ?? 'pop'}.wav`)} volume={cu.sfx === 'boom' ? 0.5 : 0.35} />
							</Sequence>
						);
					})}
				</Sequence>
			))}
			{/* seamless loop: the last frames dissolve into the very first frame of the hook */}
			{scenes.length > 1 && frame >= total - loopLen ? (
				<AbsoluteFill style={{opacity: interpolate(frame, [total - loopLen, total - 1], [0, 1], clamp)}}>
					<Background channel={channel} kind={['shot', 'split', 'saga', 'motion'].includes(scenes[0].show.type) ? undefined : scenes[0].show.bg ?? channel.scenery} />
					<Freeze frame={0}>
						<SceneContext.Provider value={{channel, scene: scenes[0], index: 0, lead}}>
							<SceneShell index={0} dur={scenes[0].dur}>
								<SceneView scene={scenes[0]} />
							</SceneShell>
						</SceneContext.Provider>
					</Freeze>
				</AbsoluteFill>
			) : null}
			<ProgressBar total={total} color={channel.colors.accent} />
		</AbsoluteFill>
	);
};
