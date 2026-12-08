import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {BODY, SceneContext, TITLE} from './core';
import {ENVS} from './envs';
import {Mascot} from './mascot';
import {GymRoom} from './scenery';
import {Channel, SceneData} from './types';

/*
 * Channel artwork drawn with the same mascot and scenery as the videos:
 * - Avatar 800x800 (YouTube crops it to a circle)
 * - Banner 2560x1440 (only the centre 1546x423 is visible on every device)
 */
// art (06/12/2026, channels without mascot: stories-es / stories-en): stills rendered with the story3d engine
// (tools/brand.py renders them first). avatar = one 1080x1920 frame, panels = 3 frames side by side in the banner
export type BrandArt = {avatar: string; panels: string[]; avatarY?: number};
export type BrandProps = {channel: Channel; title: string; tagline: string; env?: string; pose?: string; art?: BrandArt};

const still: SceneData = {say: '', show: {type: 'brand'}, words: [], audio: '', from: 0, dur: 1};

const Ctx: React.FC<{channel: Channel; children: React.ReactNode}> = ({channel, children}) => (
	<SceneContext.Provider value={{channel, scene: still, index: 0, lead: 0}}>{children}</SceneContext.Provider>
);

const Backdrop: React.FC<{channel: Channel; env?: string}> = ({channel, env}) => {
	const c = channel.colors;
	if (env && ENVS[env]) {
		const Back = ENVS[env].back;
		return <Back c={c} />;
	}
	return (
		<div style={{filter: 'brightness(1.6) saturate(1.3)'}}>
			<GymRoom c={c} />
		</div>
	);
};

const ArtAvatar: React.FC<{channel: Channel; art: BrandArt}> = ({channel, art}) => (
	<AbsoluteFill style={{background: channel.colors.bg1, overflow: 'hidden'}}>
		{/* the 1080x1920 frame scaled to 800 wide; avatarY = frame row that lands at the top of the circle */}
		<Img src={staticFile(art.avatar)} style={{position: 'absolute', left: 0, top: -(art.avatarY ?? 260) * (800 / 1080), width: 800, height: 1920 * (800 / 1080)}} />
	</AbsoluteFill>
);

const ArtBanner: React.FC<BrandProps & {art: BrandArt}> = ({channel, title, tagline, art}) => {
	const c = channel.colors;
	const n = art.panels.length;
	const pw = 2560 / n;
	const ph = 1920 * (pw / 1080);
	return (
		<AbsoluteFill style={{background: c.bg1, overflow: 'hidden'}}>
			{art.panels.map((p, i) => (
				<div key={i} style={{position: 'absolute', left: i * pw, top: 0, width: pw, height: 1440, overflow: 'hidden', borderLeft: i ? `10px solid ${c.bg1}` : undefined}}>
					<Img src={staticFile(p)} style={{position: 'absolute', left: 0, top: (1440 - ph) / 2, width: pw, height: ph}} />
				</div>
			))}
			{/* dark band behind the text, inside the safe area (x 507..2053, y 508..931) */}
			<AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(5,8,18,0) 30%, rgba(5,8,18,0.6) 41%, rgba(5,8,18,0.6) 59%, rgba(5,8,18,0) 70%)'}} />
			<div style={{position: 'absolute', left: 507, top: 508, width: 1546, height: 423, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 20, textAlign: 'center'}}>
				<div style={{fontFamily: TITLE, fontSize: 170, lineHeight: 1, color: '#FFFFFF', WebkitTextStroke: '14px #0B0B14', paintOrder: 'stroke fill', textShadow: `0 10px 0 ${c.accent}`}}>{title}</div>
				<div style={{fontFamily: BODY, fontWeight: 900, fontSize: 50, whiteSpace: 'pre-line', color: c.accent2, WebkitTextStroke: '8px #0B0B14', paintOrder: 'stroke fill', lineHeight: 1.15}}>{tagline}</div>
			</div>
		</AbsoluteFill>
	);
};

export const Avatar: React.FC<BrandProps> = ({channel, pose = 'flex', art}) => {
	const c = channel.colors;
	if (art) return <ArtAvatar channel={channel} art={art} />;
	return (
		<Ctx channel={channel}>
			<AbsoluteFill style={{background: `radial-gradient(circle at 50% 40%, ${c.accent2} 0%, ${c.accent} 55%, ${c.bg2} 100%)`}}>
				{/* rays */}
				<svg width={800} height={800} style={{position: 'absolute'}}>
					{Array.from({length: 16}).map((_, i) => (
						<path key={i} d="M 400 400 L 1000 370 L 1000 430 Z" fill="#FFFFFF" opacity={0.1} transform={`rotate(${i * 22.5} 400 400)`} />
					))}
				</svg>
				<Mascot x={400} y={960} scale={1.3} poses={[{pose}]} faces={[{face: 'happy'}]} talk={false} enter={false} />
			</AbsoluteFill>
		</Ctx>
	);
};

export const Banner: React.FC<BrandProps> = (props) => {
	const {channel, title, tagline, env, pose = 'flex', art} = props;
	const c = channel.colors;
	if (art) return <ArtBanner {...props} art={art} />;
	return (
		<Ctx channel={channel}>
			<AbsoluteFill style={{background: c.bg1, overflow: 'hidden'}}>
				{/* scenery stretched across the full width (TVs show all of it) */}
				<div style={{position: 'absolute', left: 0, top: -260, width: 2560, height: 4551, transform: 'scale(2.37)', transformOrigin: '0 0'}}>
					<div style={{width: 1080, height: 1920}}>
						<Backdrop channel={channel} env={env} />
					</div>
				</div>
				<AbsoluteFill style={{background: 'linear-gradient(90deg, rgba(5,6,14,0.15) 0%, rgba(5,6,14,0.55) 30%, rgba(5,6,14,0.55) 70%, rgba(5,6,14,0.15) 100%)'}} />
				{/* safe area: x 507..2053, y 508..931 */}
				<Mascot x={740} y={928} scale={0.6} poses={[{pose}]} faces={[{face: 'happy'}]} talk={false} enter={false} />
				<div style={{position: 'absolute', left: 920, top: 600, width: 1130, display: 'flex', flexDirection: 'column', gap: 18}}>
					<div style={{fontFamily: TITLE, fontSize: 150, lineHeight: 1, color: '#FFFFFF', WebkitTextStroke: '14px #0B0B14', paintOrder: 'stroke fill', textShadow: `0 10px 0 ${c.accent}`}}>{title}</div>
					<div style={{fontFamily: BODY, fontWeight: 900, fontSize: 46, whiteSpace: 'pre-line', color: c.accent2, WebkitTextStroke: '8px #0B0B14', paintOrder: 'stroke fill', lineHeight: 1.15}}>{tagline}</div>
				</div>
			</AbsoluteFill>
		</Ctx>
	);
};
