import React from 'react';
import {AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {BODY, clamp, cueFrame, TITLE, useColors, useScene} from './core';
import {Item} from './items';
import {Mascot} from './mascot';
import {Show} from './types';
import {Bars3D, Map3D, Spin3D} from './three3d';
import {Muscle3D} from './muscle3d';
import {Gta3D} from './gta3d';
import {Flow3D} from './scenes3d/Flow3D';
import {Scale3D} from './scenes3d/Scale3D';
import {Layers3D} from './scenes3d/Layers3D';
import {Gauge3D} from './scenes3d/Gauge3D';
import {Story3D} from './scenes3d/StoryProps';

/*
 * "motion": an animated infographic scene WITHOUT characters, in the channel's colours.
 * It breaks up the character shots so the video keeps changing: numbers that count up, icon rain,
 * impact bursts, rings, versus cards, charts, timelines, stamps, tickers... The mascot can still
 * pop in for a second with a "peek" element.
 *
 * show = {
 *   type: "motion", bg: "beams" | "grid" | "dots" | "rays",
 *   cam: {z0, z1},
 *   els: [{k, at, ...}]      // see EL at the bottom
 * }
 */

const INK = '#07070D';

const rnd = (i: number) => {
	const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
	return x - Math.floor(x);
};

const useAt = (at: string | number | undefined, fallback = 0) => {
	const {scene, lead} = useScene();
	return cueFrame(scene, lead, at, fallback);
};

const useSpr = (from: number, damping = 12, stiffness = 170) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	return spring({frame: frame - from, fps, config: {damping, stiffness, mass: 0.7}});
};

const fmt = (v: number, dec: number, lang: string) => {
	const s = v.toFixed(dec);
	const [i, d] = s.split('.');
	const th = lang === 'es' ? '.' : ',';
	const ds = lang === 'es' ? ',' : '.';
	const int = i.replace(/\B(?=(\d{3})+(?!\d))/g, th);
	return d ? `${int}${ds}${d}` : int;
};

const stroke = (px: number) => ({WebkitTextStroke: `${px}px ${INK}`, paintOrder: 'stroke fill' as const});

// ============================================================ backgrounds


/*
 * Real official screenshot (GTA channels only, user 02/12/2026): show.photo = "gta/vice_city_01.jpg",
 * optional photoY (centre of the card, default 860). Blurred full-bleed copy behind, framed card with a
 * slow zoom, and the credit line always on screen. Use at most one scene every 2-3 videos.
 */
const PhotoBg: React.FC<{src: string; y?: number}> = ({src, y = 860}) => {
	const frame = useCurrentFrame();
	const {scene, channel} = useScene();
	const c = useColors();
	const p = interpolate(frame, [0, scene.dur], [0, 1], clamp);
	const inn = spring({frame, fps: 30, config: {damping: 14, stiffness: 140, mass: 0.7}});
	const W = 1000, H = 562;
	const credit = channel.lang === 'es' ? 'Imagen: Rockstar Games' : 'Image: Rockstar Games';
	return (
		<AbsoluteFill style={{background: c.bg1, overflow: 'hidden'}}>
			<Img src={staticFile(src)} style={{position: 'absolute', width: '100%', height: '100%', objectFit: 'cover', filter: 'blur(38px) brightness(0.45) saturate(1.2)', transform: 'scale(1.25)'}} />
			<AbsoluteFill style={{background: `linear-gradient(180deg, ${c.bg1}CC 0%, transparent 30%, transparent 70%, ${c.bg1}DD 100%)`}} />
			<div style={{position: 'absolute', left: (1080 - W) / 2, top: y - H / 2, width: W, height: H, borderRadius: 28, overflow: 'hidden', border: `8px solid ${c.accent}`, boxShadow: '0 30px 80px rgba(0,0,0,0.6)', transform: `scale(${0.85 + 0.15 * inn}) rotate(${(1 - inn) * -3}deg)`, opacity: Math.min(1, inn * 1.5)}}>
				<Img src={staticFile(src)} style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${1.04 + 0.1 * p}) translateX(${-12 * p}px)`}} />
			</div>
			<div style={{position: 'absolute', left: 0, right: 0, top: y + H / 2 + 22, textAlign: 'center', fontFamily: BODY, fontSize: 30, fontWeight: 700, color: '#FFFFFF', opacity: 0.85, letterSpacing: 1, textShadow: '0 2px 8px #000'}}>{credit}</div>
		</AbsoluteFill>
	);
};

/**
 * Depth (02/12/2026): far out-of-focus bokeh that drifts slowly (parallax against the camera push),
 * near foreground particles that pass fast and blurred, and a vignette. On by default in gym channels.
 */
const DepthLayers: React.FC<{z: number}> = ({z}) => {
	const frame = useCurrentFrame();
	const c = useColors();
	return (
		<>
			<div style={{position: 'absolute', inset: 0, filter: 'blur(34px)', transform: `scale(${1 + (z - 1) * 0.3})`}}>
				<svg viewBox="0 0 1080 1920" width={1080} height={1920}>
					{Array.from({length: 8}).map((_, i) => {
						const x = rnd(i + 70) * 1080 + Math.sin(frame / 90 + i) * 50;
						const y = rnd(i + 80) * 1920 + Math.cos(frame / 110 + i * 2) * 40;
						return <circle key={i} cx={x} cy={y} r={110 + rnd(i + 90) * 160} fill={i % 3 ? c.accent : c.accent2} opacity={0.05 + 0.05 * Math.sin(frame / 45 + i)} />;
					})}
				</svg>
			</div>
			<AbsoluteFill style={{background: 'radial-gradient(ellipse 75% 60% at 50% 45%, transparent 55%, rgba(0,0,0,0.45) 100%)'}} />
		</>
	);
};

const NearLayer: React.FC = () => {
	const frame = useCurrentFrame();
	const c = useColors();
	return (
		<div style={{position: 'absolute', inset: 0, filter: 'blur(9px)', pointerEvents: 'none'}}>
			<svg viewBox="0 0 1080 1920" width={1080} height={1920}>
				{Array.from({length: 6}).map((_, i) => {
					const side = i % 2 ? 1000 + rnd(i + 20) * 80 : rnd(i + 20) * 80;
					const y = (((rnd(i + 30) * 2400 - frame * (5 + rnd(i + 31) * 4)) % 2400) + 2400) % 2400 - 240;
					return <circle key={i} cx={side} cy={y} r={26 + rnd(i + 32) * 34} fill={i % 3 ? c.accent : '#FFFFFF'} opacity={0.22} />;
				})}
			</svg>
		</div>
	);
};

const MotionBg: React.FC<{kind: string}> = ({kind}) => {
	const frame = useCurrentFrame();
	const c = useColors();
	return (
		<AbsoluteFill style={{background: `radial-gradient(circle at 50% 40%, ${c.bg2} 0%, ${c.bg1} 75%)`}}>
			{kind === 'grid' ? (
				<AbsoluteFill
					style={{
						backgroundImage: `linear-gradient(${c.accent}22 3px, transparent 3px), linear-gradient(90deg, ${c.accent}22 3px, transparent 3px)`,
						backgroundSize: '108px 108px',
						backgroundPosition: `0 ${(frame * 2) % 108}px`,
						transform: 'perspective(900px) rotateX(55deg) scale(2.2) translateY(260px)',
						transformOrigin: '50% 100%',
						maskImage: 'linear-gradient(180deg, transparent 0%, black 45%, black 100%)',
					}}
				/>
			) : null}
			{kind === 'rays' ? (
				<svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
					<g transform={`translate(540 820) rotate(${frame * 0.5})`} opacity={0.16}>
						{Array.from({length: 20}).map((_, i) => (
							<path key={i} d="M 0 0 L -70 -1500 L 70 -1500 Z" fill={c.accent} transform={`rotate(${i * 18})`} />
						))}
					</g>
				</svg>
			) : null}
			{kind === 'dots' ? (
				<AbsoluteFill
					style={{
						backgroundImage: `radial-gradient(${c.accent}40 3px, transparent 4px)`,
						backgroundSize: '60px 60px',
						backgroundPosition: `${(frame * 0.8) % 60}px ${(frame * 1.2) % 60}px`,
						maskImage: 'radial-gradient(circle at 50% 45%, black 15%, transparent 70%)',
					}}
				/>
			) : null}
			{kind === 'beams' || !kind ? (
				<svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
					{[0, 1, 2].map((i) => {
						const x = 200 + i * 340 + Math.sin(frame / 30 + i * 2) * 120;
						return <path key={i} d={`M ${x - 40} -50 L ${x + 40} -50 L ${x + 260} 1970 L ${x - 260} 1970 Z`} fill={i === 1 ? c.accent2 : c.accent} opacity={0.07} />;
					})}
				</svg>
			) : null}
			{/* drifting particles */}
			<svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
				{Array.from({length: 22}).map((_, i) => {
					const x = (rnd(i) * 1080 + Math.sin(frame / 22 + i) * 26 + 1080) % 1080;
					const y = (((rnd(i + 40) * 1920 - frame * (1 + rnd(i + 3) * 2.2)) % 1920) + 1920) % 1920;
					return <circle key={i} cx={x} cy={y} r={3 + rnd(i + 6) * 7} fill={i % 3 ? c.accent : c.accent2} opacity={0.12 + 0.2 * rnd(i + 9)} />;
				})}
			</svg>
		</AbsoluteFill>
	);
};

// ============================================================ elements

/** big title, word by word; words listed in `hi` get the accent colour */
const Title: React.FC<{e: Show}> = ({e}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const c = useColors();
	const f = useAt(e.at, 0);
	if (frame < f) return null;
	const hi = ((e.hi ?? []) as string[]).map((w) => w.toUpperCase());
	const size = e.size ?? 130;
	return (
		<div style={{position: 'absolute', left: 60, width: 960, top: e.y ?? 260, textAlign: 'center', lineHeight: 0.98}}>
			{String(e.text)
				.split(' ')
				.map((w, i) => {
					const p = e.instant ? 1 : spring({frame: frame - f - i * 3, fps, config: {damping: 10, stiffness: 210, mass: 0.6}});
					return (
						<span
							key={i}
							style={{
								display: 'inline-block',
								margin: '0 14px',
								fontFamily: TITLE,
								fontSize: size,
								color: hi.includes(w.toUpperCase()) ? c.accent : '#FFFFFF',
								...stroke(size / 10),
								textShadow: '0 10px 0 rgba(0,0,0,0.4)',
								transform: `translateY(${interpolate(p, [0, 1], [90, 0]) + Math.sin((frame - f) / 11 + i * 1.3) * 3 * Math.min(1, p)}px) scale(${interpolate(p, [0, 1], [0.3, 1])})`,
								opacity: Math.min(1, p * 2),
							}}
						>
							{w}
						</span>
					);
				})}
			{e.sub ? (
				<div style={{fontFamily: BODY, fontWeight: 900, fontSize: 42, letterSpacing: 3, color: c.accent2, marginTop: 14, ...stroke(7), opacity: interpolate(frame, [f + 8, f + 16], [0, 1], clamp)}}>{e.sub}</div>
			) : null}
		</div>
	);
};

/** number that counts up, with a punch and glow when it lands */
const Count: React.FC<{e: Show}> = ({e}) => {
	const frame = useCurrentFrame();
	const c = useColors();
	const {channel} = useScene();
	const f = useAt(e.at, 0);
	const dur = e.dur ?? 24;
	if (frame < f) return null;
	const p = interpolate(frame, [f, f + dur], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
	const land = interpolate(frame, [f + dur, f + dur + 8], [1.25, 1], clamp);
	const v = (e.from ?? 0) + ((e.to ?? 0) - (e.from ?? 0)) * p;
	const size = e.size ?? 230;
	return (
		<div style={{position: 'absolute', left: (e.x ?? 540) - 480, width: 960, top: e.y ?? 560, textAlign: 'center'}}>
			{e.label ? <div style={{fontFamily: BODY, fontWeight: 900, fontSize: 46, letterSpacing: 4, color: c.accent2, ...stroke(7)}}>{e.label}</div> : null}
			<div
				style={{
					fontFamily: TITLE,
					fontSize: size,
					lineHeight: 1,
					color: e.color === 'white' ? '#FFFFFF' : c.accent,
					...stroke(size / 11),
					textShadow: `0 0 ${p >= 1 ? 60 : 0}px ${c.accent}AA, 0 12px 0 rgba(0,0,0,0.45)`,
					transform: `scale(${(p >= 1 ? land : 0.85 + 0.15 * p) * (1 + 0.012 * Math.sin(frame / 9))})`,
				}}
			>
				{e.prefix ?? ''}
				{fmt(v, e.dec ?? 0, channel.lang)}
				{e.suffix ?? ''}
			</div>
			{e.sub ? <div style={{fontFamily: BODY, fontWeight: 800, fontSize: 40, color: '#FFFFFF', ...stroke(6), opacity: p}}>{e.sub}</div> : null}
		</div>
	);
};

const IconSvg: React.FC<{name: string; size: number; scale?: number; level?: number}> = ({name, size, scale = 1, level = 1}) => {
	const c = useColors();
	return (
		<svg width={size} height={size} viewBox="-80 -80 160 160" style={{overflow: 'visible'}}>
			<Item name={name} scale={scale} accent={c.accent} accent2={c.accent2} level={level} />
		</svg>
	);
};

/** lots of the same icon raining down and bouncing */
const Rain: React.FC<{e: Show}> = ({e}) => {
	const frame = useCurrentFrame();
	const f = useAt(e.at, 0);
	const n = e.n ?? 18;
	if (frame < f) return null;
	return (
		<AbsoluteFill>
			{Array.from({length: n}).map((_, i) => {
				const start = f + i * (e.gap ?? 2);
				const t = frame - start;
				if (t < 0) return null;
				const floor = (e.floor ?? 1150) - rnd(i + 2) * 160;
				const fall = Math.min(floor + 100, -200 + t * t * 1.6);
				const bounce = fall >= floor + 100 ? Math.abs(Math.sin((t - 12) / 3)) * Math.max(0, 40 - (t - 12) * 2) : 0;
				const y = Math.min(fall, floor + 100) - bounce;
				const x = 80 + rnd(i) * 920;
				return (
					<div key={i} style={{position: 'absolute', left: x - 70, top: y - 70, transform: `rotate(${(rnd(i + 5) - 0.5) * 60 + (fall < floor ? t * 6 : 0)}deg)`}}>
						<IconSvg name={e.item} size={140} scale={(e.s ?? 1) * (0.7 + rnd(i + 8) * 0.5)} />
					</div>
				);
			})}
		</AbsoluteFill>
	);
};

/** one big icon that slams in with a ring burst and sparks */
const Burst: React.FC<{e: Show}> = ({e}) => {
	const frame = useCurrentFrame();
	const c = useColors();
	const f = useAt(e.at, 0);
	const p = useSpr(f, 9);
	if (frame < f) return null;
	const t = frame - f;
	const x = e.x ?? 540;
	const y = e.y ?? 820;
	const float = Math.sin(frame / 12) * 10;
	return (
		<>
			<svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
				<circle cx={x} cy={y} r={interpolate(t, [0, 18], [60, 420], clamp)} fill="none" stroke={c.accent} strokeWidth={interpolate(t, [0, 18], [30, 2], clamp)} opacity={interpolate(t, [0, 18], [0.9, 0], clamp)} />
				<circle cx={x} cy={y} r={230 + Math.sin(frame / 8) * 10} fill={c.accent} opacity={0.12} />
				{Array.from({length: 12}).map((_, i) => {
					const a = (i / 12) * Math.PI * 2 + frame / 40;
					const d = interpolate(t, [0, 16], [80, 300], clamp) + Math.sin(frame / 6 + i) * 10;
					return <circle key={i} cx={x + Math.cos(a) * d} cy={y + Math.sin(a) * d} r={8 + (i % 3) * 4} fill={i % 2 ? c.accent2 : '#FFFFFF'} opacity={0.85} />;
				})}
			</svg>
			<div style={{position: 'absolute', left: x - 200, top: y - 200 + float, transform: `scale(${interpolate(p, [0, 1], [0.2, 1])}) rotate(${interpolate(p, [0, 1], [-30, e.rot ?? 0])}deg)`, filter: `drop-shadow(0 0 30px ${c.accent}99)`}}>
				<IconSvg name={e.item} size={400} scale={e.s ?? 1.6} level={e.level ?? 1} />
			</div>
		</>
	);
};

/** progress ring that fills to `pct` */
const Ring: React.FC<{e: Show}> = ({e}) => {
	const frame = useCurrentFrame();
	const c = useColors();
	const {channel} = useScene();
	const f = useAt(e.at, 0);
	if (frame < f) return null;
	const p = interpolate(frame, [f, f + (e.dur ?? 30)], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
	const r = e.r ?? 250;
	const L = 2 * Math.PI * r;
	const x = e.x ?? 540;
	const y = e.y ?? 800;
	return (
		<>
			<svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
				<circle cx={x} cy={y} r={r} fill="rgba(0,0,0,0.3)" stroke="rgba(255,255,255,0.12)" strokeWidth={44} />
				<circle cx={x} cy={y} r={r} fill="none" stroke={c.accent} strokeWidth={44} strokeLinecap="round" strokeDasharray={`${L * (e.pct / 100) * p} ${L}`} transform={`rotate(-90 ${x} ${y})`} style={{filter: `drop-shadow(0 0 18px ${c.accent})`}} />
			</svg>
			<div style={{position: 'absolute', left: x - r, width: 2 * r, top: y - 110, textAlign: 'center'}}>
				<div style={{fontFamily: TITLE, fontSize: 170, lineHeight: 1, color: '#FFFFFF', ...stroke(14)}}>{e.text ?? `${fmt(e.pct * p, 0, channel.lang)} %`}</div>
				{e.label ? <div style={{fontFamily: BODY, fontWeight: 900, fontSize: 40, color: c.accent2, ...stroke(6)}}>{e.label}</div> : null}
			</div>
		</>
	);
};

/** two cards slam in from both sides; the winner glows, the loser dims */
const Versus: React.FC<{e: Show}> = ({e}) => {
	const frame = useCurrentFrame();
	const c = useColors();
	const fl = useAt(e.at, 0);
	const fr = useAt(e.rightAt ?? e.at, 0);
	const fw = useAt(e.winAt ?? e.rightAt ?? e.at, 999);
	const pl = useSpr(fl, 11);
	const pr = useSpr(fr, 11);
	const won = frame >= fw && e.win;
	const card = (side: Show, i: number, p: number, from: number) => {
		if (frame < from) return null;
		const win = won && e.win === (i ? 'right' : 'left');
		const lose = won && !win;
		return (
			<div
				style={{
					position: 'absolute',
					top: e.y ?? 560,
					left: i ? 560 : 80,
					width: 440,
					height: 560,
					borderRadius: 40,
					background: win ? c.accent : 'rgba(255,255,255,0.08)',
					border: `6px solid ${win ? '#FFFFFF' : c.accent + '66'}`,
					transform: `translateX(${interpolate(p, [0, 1], [i ? 700 : -700, 0])}px) rotate(${i ? 3 : -3}deg) scale(${win ? 1.06 : lose ? 0.92 : 1})`,
					opacity: lose ? 0.45 : 1,
					display: 'flex',
					flexDirection: 'column',
					alignItems: 'center',
					justifyContent: 'center',
					gap: 10,
					boxShadow: win ? `0 0 60px ${c.accent}AA` : '0 20px 40px rgba(0,0,0,0.4)',
				}}
			>
				{side.item ? <IconSvg name={side.item} size={220} scale={1.3} level={side.level ?? 1} /> : null}
				<div style={{fontFamily: TITLE, fontSize: side.size ?? 110, lineHeight: 1, color: win ? INK : '#FFFFFF', ...(win ? {} : stroke(10))}}>{side.text}</div>
				{side.sub ? <div style={{fontFamily: BODY, fontWeight: 900, fontSize: 36, color: win ? INK : c.accent2, textAlign: 'center', padding: '0 20px'}}>{side.sub}</div> : null}
			</div>
		);
	};
	return (
		<>
			{card(e.left, 0, pl, fl)}
			{card(e.right, 1, pr, fr)}
			{frame >= fr ? (
				<div style={{position: 'absolute', left: 460, top: (e.y ?? 560) + 210, width: 160, height: 160, borderRadius: 80, background: c.accent2, border: '8px solid #FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: TITLE, fontSize: 70, color: INK, transform: `scale(${pr}) rotate(${(1 - pr) * 90}deg)`}}>
					VS
				</div>
			) : null}
		</>
	);
};

/** line chart that draws itself; the last point glows */
const Chart: React.FC<{e: Show}> = ({e}) => {
	const frame = useCurrentFrame();
	const c = useColors();
	const f = useAt(e.at, 0);
	if (frame < f) return null;
	const vals = e.pts as number[];
	const max = Math.max(...vals) * 1.1;
	const x0 = 130;
	const x1 = 950;
	const y0 = e.y ?? 1150;
	const h = e.h ?? 560;
	const pts = vals.map((v, i) => [x0 + ((x1 - x0) * i) / (vals.length - 1), y0 - (v / max) * h]);
	const p = interpolate(frame, [f, f + (e.dur ?? 36)], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)});
	const d = pts.map(([x, y], i) => `${i ? 'L' : 'M'} ${x} ${y}`).join(' ');
	let len = 0;
	for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
	const n = (pts.length - 1) * p;
	const k = Math.min(pts.length - 2, Math.floor(n));
	const tt = n - k;
	const head = [pts[k][0] + (pts[k + 1][0] - pts[k][0]) * tt, pts[k][1] + (pts[k + 1][1] - pts[k][1]) * tt];
	const area = `${pts.map(([x, y], i) => `${i ? 'L' : 'M'} ${x} ${y}`).join(' ')} L ${x1} ${y0} L ${x0} ${y0} Z`;
	return (
		<>
			<svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
				<defs>
					<clipPath id="chartClip">
						<rect x={0} y={0} width={head[0]} height={1920} />
					</clipPath>
					<linearGradient id="chartArea" x1="0" y1="0" x2="0" y2="1">
						<stop offset="0" stopColor={c.accent} stopOpacity="0.45" />
						<stop offset="1" stopColor={c.accent} stopOpacity="0" />
					</linearGradient>
				</defs>
				{[0, 1, 2, 3].map((i) => (
					<line key={i} x1={x0} x2={x1} y1={y0 - (h * i) / 3} y2={y0 - (h * i) / 3} stroke="rgba(255,255,255,0.12)" strokeWidth={3} />
				))}
				<path d={area} fill="url(#chartArea)" clipPath="url(#chartClip)" />
				<path d={d} stroke={c.accent} strokeWidth={14} fill="none" strokeLinejoin="round" strokeLinecap="round" strokeDasharray={`${len * p} ${len}`} style={{filter: `drop-shadow(0 0 14px ${c.accent})`}} />
				<circle cx={head[0]} cy={head[1]} r={22 + Math.sin(frame / 4) * 4} fill="#FFFFFF" stroke={c.accent} strokeWidth={8} />
			</svg>
			{e.endText && p >= 1 ? (
				<div style={{position: 'absolute', left: head[0] - 250, width: 300, top: head[1] - 130, textAlign: 'right', fontFamily: TITLE, fontSize: 90, color: c.accent2, ...stroke(9)}}>{e.endText}</div>
			) : null}
			{e.labels ? (
				<div style={{position: 'absolute', left: x0 - 60, width: x1 - x0 + 120, top: y0 + 16, display: 'flex', justifyContent: 'space-between', fontFamily: BODY, fontWeight: 900, fontSize: 32, color: c.dim}}>
					{(e.labels as string[]).map((l, i) => (
						<span key={i} style={{width: 120, textAlign: 'center'}}>
							{l}
						</span>
					))}
				</div>
			) : null}
		</>
	);
};

/** horizontal timeline with marks that pop in */
const Timeline: React.FC<{e: Show}> = ({e}) => {
	const frame = useCurrentFrame();
	const c = useColors();
	const {scene, lead} = useScene();
	const marks = e.marks as {label: string; sub?: string; at?: string; item?: string}[];
	const y = e.y ?? 820;
	const first = cueFrame(scene, lead, marks[0]?.at, 0);
	const lp = interpolate(frame, [first, first + 30], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
	return (
		<>
			<div style={{position: 'absolute', left: 110, top: y - 6, width: 860 * lp, height: 12, borderRadius: 6, background: c.accent, boxShadow: `0 0 20px ${c.accent}`}} />
			{marks.map((m, i) => {
				const f = cueFrame(scene, lead, m.at, first + i * 10);
				if (frame < f) return null;
				const p = spring({frame: frame - f, fps: 30, config: {damping: 10, stiffness: 200, mass: 0.6}});
				const x = 110 + (860 * (i + 0.5)) / marks.length;
				const up = i % 2 === 0;
				return (
					<div key={i}>
						<div style={{position: 'absolute', left: x - 26, top: y - 26, width: 52, height: 52, borderRadius: 26, background: '#FFFFFF', border: `10px solid ${c.accent}`, transform: `scale(${p})`}} />
						<div style={{position: 'absolute', left: x - 150, width: 300, top: up ? y - 260 : y + 50, textAlign: 'center', transform: `translateY(${interpolate(p, [0, 1], [up ? 60 : -60, 0])}px)`, opacity: Math.min(1, p * 2)}}>
							{m.item && up ? <IconSvg name={m.item} size={130} scale={1.7} /> : null}
							<div style={{fontFamily: TITLE, fontSize: 70, color: '#FFFFFF', lineHeight: 1, ...stroke(8)}}>{m.label}</div>
							{m.sub ? <div style={{fontFamily: BODY, fontWeight: 900, fontSize: 32, color: c.accent2, ...stroke(5)}}>{m.sub}</div> : null}
							{m.item && !up ? <IconSvg name={m.item} size={130} scale={1.7} /> : null}
						</div>
					</div>
				);
			})}
		</>
	);
};

/** rubber stamp slammed on screen */
const Stamp: React.FC<{e: Show}> = ({e}) => {
	const frame = useCurrentFrame();
	const c = useColors();
	const f = useAt(e.at, 0);
	const p = useSpr(f, 8);
	if (frame < f) return null;
	const col = e.color === 'red' ? '#FF4D4D' : c.accent;
	return (
		<div style={{position: 'absolute', left: 0, width: 1080, top: e.y ?? 700, display: 'flex', justifyContent: 'center'}}>
			<div style={{transform: `rotate(${(e.rot ?? -9) + Math.sin(frame / 16) * 0.6}deg) scale(${interpolate(p, [0, 1], [2.6, 1])})`, opacity: Math.min(1, p * 2), border: `14px solid ${col}`, borderRadius: 26, padding: '6px 44px', background: 'rgba(7,7,13,0.75)', textAlign: 'center'}}>
				<div style={{fontFamily: TITLE, fontSize: e.size ?? 150, color: col, lineHeight: 1.05}}>{e.text}</div>
				{e.sub ? <div style={{fontFamily: BODY, fontWeight: 900, fontSize: 38, color: '#FFFFFF', letterSpacing: 2}}>{e.sub}</div> : null}
			</div>
		</div>
	);
};

/** impact flash with shockwave rings (also shakes the scene, see MotionView) */
const Flash: React.FC<{e: Show}> = ({e}) => {
	const frame = useCurrentFrame();
	const c = useColors();
	const f = useAt(e.at, 0);
	if (frame < f) return null;
	const t = frame - f;
	return (
		<>
			<AbsoluteFill style={{background: '#FFFFFF', opacity: interpolate(t, [0, 9], [0.85, 0], clamp)}} />
			<svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
				{[0, 6].map((d, i) => (
					<circle key={i} cx={e.x ?? 540} cy={e.y ?? 820} r={interpolate(t - d, [0, 22], [0, 950], clamp)} fill="none" stroke={c.accent} strokeWidth={26 - i * 10} opacity={interpolate(t - d, [0, 22], [0.9, 0], clamp)} />
				))}
			</svg>
		</>
	);
};

/** breaking-news ticker */
const Ticker: React.FC<{e: Show}> = ({e}) => {
	const frame = useCurrentFrame();
	const c = useColors();
	const f = useAt(e.at, 0);
	const p = useSpr(f, 14);
	if (frame < f) return null;
	const text = `${e.text}   •   `.repeat(6);
	return (
		<div style={{position: 'absolute', left: -60, top: e.y ?? 1110, width: 1200, height: 110, transform: `translateX(${interpolate(p, [0, 1], [-1080, 0])}px) rotate(-3deg)`, overflow: 'hidden', background: c.accent, borderTop: `6px solid ${INK}`, borderBottom: `6px solid ${INK}`}}>
			<div style={{position: 'absolute', left: 60, top: 0, height: 98, width: 260, background: INK, color: c.accent, fontFamily: TITLE, fontSize: 64, display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2}}>{e.label ?? 'LIVE'}</div>
			<div style={{position: 'absolute', left: 340 - ((frame - f) * 9) % 1400, top: 10, whiteSpace: 'nowrap', fontFamily: TITLE, fontSize: 70, color: INK}}>{text}</div>
		</div>
	);
};

/** stack of cards flipping in one by one (tips, reasons, steps) */
const Cards: React.FC<{e: Show}> = ({e}) => {
	const frame = useCurrentFrame();
	const c = useColors();
	const {scene, lead} = useScene();
	const items = e.items as {item?: string; text: string; at?: string}[];
	return (
		<>
			{items.map((it, i) => {
				const f = cueFrame(scene, lead, it.at, i * 10);
				if (frame < f) return null;
				const p = spring({frame: frame - f, fps: 30, config: {damping: 11, stiffness: 180, mass: 0.6}});
				return (
					<div
						key={i}
						style={{
							position: 'absolute',
							left: 120,
							width: 840,
							top: (e.y ?? 470) + i * 210,
							height: 180,
							borderRadius: 34,
							background: i % 2 ? 'rgba(255,255,255,0.1)' : `${c.accent}26`,
							border: `5px solid ${c.accent}`,
							display: 'flex',
							alignItems: 'center',
							gap: 26,
							padding: '0 34px',
							transform: `perspective(900px) rotateX(${interpolate(p, [0, 1], [90, 0])}deg)`,
							transformOrigin: 'top center',
							opacity: Math.min(1, p * 1.5),
						}}
					>
						<div style={{fontFamily: TITLE, fontSize: 90, color: c.accent, ...stroke(8), width: 70}}>{i + 1}</div>
						{it.item ? <div style={{width: 130, height: 130, flexShrink: 0, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center'}}><IconSvg name={it.item} size={130} scale={1.3} /></div> : null}
						<div style={{fontFamily: BODY, fontWeight: 900, fontSize: 52, color: '#FFFFFF', lineHeight: 1.05}}>{it.text}</div>
					</div>
				);
			})}
		</>
	);
};

/** progress bar that fills (e.g. 57 % less fat lost) */
const Meter: React.FC<{e: Show}> = ({e}) => {
	const frame = useCurrentFrame();
	const c = useColors();
	const f = useAt(e.at, 0);
	if (frame < f) return null;
	const p = interpolate(frame, [f, f + (e.dur ?? 26)], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
	const y = e.y ?? 900;
	return (
		<div style={{position: 'absolute', left: 110, width: 860, top: y}}>
			<div style={{fontFamily: BODY, fontWeight: 900, fontSize: 44, color: '#FFFFFF', marginBottom: 14, ...stroke(6)}}>{e.label}</div>
			<div style={{height: 90, borderRadius: 45, background: 'rgba(255,255,255,0.12)', border: '5px solid rgba(255,255,255,0.3)', overflow: 'hidden'}}>
				<div style={{height: '100%', width: `${e.pct * p}%`, borderRadius: 45, background: e.color === 'red' ? '#FF4D4D' : c.accent, boxShadow: `0 0 30px ${c.accent}`, display: 'flex', alignItems: 'center', justifyContent: 'flex-end', paddingRight: 26, fontFamily: TITLE, fontSize: 60, color: INK}}>
					{p > 0.3 ? e.text : ''}
				</div>
			</div>
		</div>
	);
};

/** the mascot pops in from a corner for a moment, reacts and leaves */
const Peek: React.FC<{e: Show}> = ({e}) => {
	const frame = useCurrentFrame();
	const f = useAt(e.at, 0);
	const out = e.out ? useAt(e.out) : Infinity; // eslint-disable-line react-hooks/rules-of-hooks
	const pin = useSpr(f, 12);
	const pout = useSpr(out === Infinity ? 99999 : out, 14);
	if (frame < f) return null;
	const side = e.side ?? 'left';
	const shown = pin * (1 - pout);
	const dx = side === 'left' ? interpolate(shown, [0, 1], [-420, 0]) : side === 'right' ? interpolate(shown, [0, 1], [420, 0]) : 0;
	const dy = side === 'bottom' ? interpolate(shown, [0, 1], [600, 0]) : 0;
	const x = e.x ?? (side === 'left' ? 190 : side === 'right' ? 860 : 540);
	return (
		<div style={{position: 'absolute', inset: 0, transform: `translate(${dx}px, ${dy}px) rotate(${side === 'left' ? 8 : side === 'right' ? -8 : 0}deg)`, transformOrigin: `${x}px 1300px`}}>
			<Mascot x={x} y={e.y ?? 1290} scale={e.s ?? 0.62} poses={e.poses ?? [{pose: e.pose ?? 'point'}]} faces={e.faces ?? [{face: e.face ?? 'surprised'}]} item={e.item} enter={false} flip={side === 'right'} />
		</div>
	);
};

/** a single icon, gently floating */
const Icon: React.FC<{e: Show}> = ({e}) => {
	const frame = useCurrentFrame();
	const f = useAt(e.at, 0);
	const p = useSpr(f, 11);
	if (frame < f) return null;
	const size = 180 * (e.s ?? 1);
	return (
		<div style={{position: 'absolute', left: (e.x ?? 540) - size / 2, top: (e.y ?? 800) - size / 2 + Math.sin(frame / 13 + (e.x ?? 0)) * 10, transform: `scale(${p}) rotate(${e.rot ?? 0}deg)`}}>
			<IconSvg name={e.item} size={size} scale={1.1} level={e.level ?? 1} />
		</div>
	);
};

/**
 * a study you can SEE: participants appear, split into groups (or, in a crossover, the same people
 * go through both phases), a bar fills with each result and the better group celebrates.
 * `figures` must match the real sample when it is small; for big samples add `each` ("1 = 100 personas").
 */
const Trial: React.FC<{e: Show}> = ({e}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const c = useColors();
	const {channel} = useScene();
	const f = useAt(e.at, 0);
	const fs = useAt(e.splitAt, f + 18);
	const fr = useAt(e.resultAt, fs + 18);
	if (frame < f) return null;
	const n = e.figures ?? 24;
	const top = e.y ?? 450;
	const sides = [e.left, e.right] as Show[];
	const max = e.max ?? Math.max(sides[0].v, sides[1].v);
	const split = spring({frame: frame - fs, fps, config: {damping: 15, stiffness: 90, mass: 0.8}});
	const res = interpolate(frame, [fr, fr + 24], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
	const done = res >= 1;
	const gridPos = (i: number, count: number, cols: number, cx: number, gap: number) => {
		const rows = Math.ceil(count / cols);
		const inRow = Math.floor(i / cols) === rows - 1 && count % cols ? count % cols : cols;
		return {x: cx + ((i % cols) - (inRow - 1) / 2) * gap, y: top + 70 + Math.floor(i / cols) * (gap * 1.25) + (rows < 4 ? 50 : 0)};
	};
	const startCols = Math.min(8, Math.ceil(Math.sqrt(n * 1.6)));
	const figs: {i: number; side: number; k: number; count: number}[] = [];
	if (e.crossover) {
		for (let i = 0; i < n; i++) for (const side of [0, 1]) figs.push({i, side, k: i, count: n});
	} else {
		// leftN (03/12/2026): real size of the left group when the groups are unequal (e.g. 11 vs 7)
		const a = Math.min(n, Math.max(0, e.leftN ?? Math.ceil(n / 2)));
		for (let i = 0; i < n; i++) figs.push({i, side: i < a ? 0 : 1, k: i < a ? i : i - a, count: i < a ? a : n - a});
	}
	const sideCols = (count: number) => Math.min(4, Math.max(2, Math.ceil(Math.sqrt(count))));
	const sideColor = (i: number) => (done && sides[i].win ? c.accent : done ? c.dim : i ? '#FFFFFF' : c.accent);
	return (
		<>
			<svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
				{figs.map(({i, side, k, count}) => {
					const from = gridPos(i, n, startCols, 540, 96);
					const cols = sideCols(count);
					const to = gridPos(k, count, cols, side ? 800 : 280, Math.min(92, 330 / cols));
					const app = spring({frame: frame - f - i * Math.min(1.2, 24 / n), fps, config: {damping: 11, stiffness: 190, mass: 0.5}});
					const hop = done && sides[side].win ? Math.abs(Math.sin((frame - fr - 24 + i * 3) / 4)) * 16 : 0;
					const x = from.x + (to.x - from.x) * split;
					const y = from.y + (to.y - from.y) * split - hop;
					const col = frame >= fs ? sideColor(side) : '#FFFFFF';
					const o = done && !sides[side].win ? 0.5 : 1;
					return (
						<g key={`${i}-${side}`} transform={`translate(${x} ${y}) scale(${app * (n <= 12 ? 1.2 : n <= 24 ? 1.05 : 0.8)})`} opacity={o}>
							<circle cy={-24} r={15} fill={col} stroke={INK} strokeWidth={4} />
							<path d="M -19 30 L -19 2 Q -19 -8 -8 -8 L 8 -8 Q 19 -8 19 2 L 19 30 Z" fill={col} stroke={INK} strokeWidth={4} />
						</g>
					);
				})}
			</svg>
			{e.label ? (
				<div style={{position: 'absolute', left: 60, width: 960, top: top - 62, textAlign: 'center', fontFamily: BODY, fontWeight: 900, fontSize: 42, letterSpacing: 2, color: c.accent2, ...stroke(6)}}>
					{e.label}
					{e.each ? <span style={{fontSize: 30, color: '#FFFFFF'}}> · {e.each}</span> : null}
				</div>
			) : null}
			{sides.map((sd, i) => {
				if (frame < fs) return null;
				const cx = i ? 800 : 280;
				const w = 410 * (sd.v / max) * res;
				const v = sd.v * res;
				return (
					<div key={i} style={{position: 'absolute', left: cx - 215, width: 430, top: top + 410, opacity: Math.min(1, split * 2), textAlign: 'center'}}>
						<div style={{fontFamily: TITLE, fontSize: 64, lineHeight: 1, color: '#FFFFFF', ...stroke(7)}}>{sd.label}</div>
						<div style={{marginTop: 14, height: 54, borderRadius: 27, background: 'rgba(255,255,255,0.12)', border: '4px solid rgba(255,255,255,0.35)', overflow: 'hidden'}}>
							<div style={{height: '100%', width: w, borderRadius: 27, background: sideColor(i), boxShadow: sd.win ? `0 0 26px ${c.accent}` : undefined}} />
						</div>
						{frame >= fr ? (
							<div style={{fontFamily: TITLE, fontSize: 104, lineHeight: 1.1, color: sd.win ? c.accent : '#FFFFFF', ...stroke(10)}}>
								{e.prefix ?? ''}
								{fmt(v, e.dec ?? 0, channel.lang)}
								{e.suffix ?? ''}
							</div>
						) : null}
					</div>
				);
			})}
		</>
	);
};

// ============================================================ fitness / physiology elements (02/12/2026)

const RED = '#FF4D4D';
const GREEN = '#3DDC84';
const smooth = (t: number) => 0.5 - 0.5 * Math.cos(t * Math.PI * 2);

/**
 * a muscle you can see working. mode "contract": the belly shortens and thickens in reps (`reps`, `period`
 * frames each) with a nerve impulse before every rep, and a sarcomere strip below shows the filaments sliding.
 * mode "grow": hypertrophy, fibres thicken over `dur` frames while amino acids fly in.
 * fields: mode, label, sub, y, at, reps, period, dur, sarcomere (false hides the strip)
 */
const Muscle: React.FC<{e: Show}> = ({e}) => {
	const frame = useCurrentFrame();
	const c = useColors();
	const f = useAt(e.at, 0);
	const appear = useSpr(f, 13);
	if (frame < f) return null;
	const t = frame - f;
	const cy = e.y ?? 760;
	const grow = e.mode === 'grow';
	const period = e.period ?? 40;
	const reps = e.reps ?? 99;
	const rep = Math.floor(Math.max(0, t - 10) / period);
	const ph = t < 10 || rep >= reps ? 0 : ((t - 10) % period) / period;
	const k = grow ? 0 : smooth(ph); // 0 relaxed .. 1 contracted
	const g = grow ? interpolate(t, [8, e.dur ?? 70], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)}) : 0;
	const L = 1 - 0.2 * k; // shorter
	const T = (1 + 0.32 * k) * (1 + 0.38 * g); // thicker
	const W = 370 * L * appear;
	const H = 104 * T * appear;
	const rows = 7;
	const hot = grow ? g : k;
	const fill = `rgb(${210 + 45 * hot}, ${64 + 30 * hot}, ${95 + 25 * hot})`;
	const env = (yy: number) => Math.sqrt(Math.max(0, 1 - Math.pow(Math.min(1, Math.abs(yy)), 1 / 0.7)));
	// nerve impulse travelling to the muscle just before each rep
	const imp = !grow && t >= 10 && rep < reps ? Math.max(0, 1 - ((t - 10) % period) / 10) : 0;
	const nerveP = !grow && t >= 10 && rep < reps ? ((t - 10) % period) / 10 : 2;
	const nx = (q: number) => 540 + 160 - q * 160;
	const ny = (q: number) => cy - 300 + q * (300 - H * 0.6);
	return (
		<>
			<svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
				<defs>
					<radialGradient id="mGlow" cx="0.5" cy="0.5" r="0.5">
						<stop offset="0" stopColor={c.accent} stopOpacity={0.35 * hot + 0.08} />
						<stop offset="1" stopColor={c.accent} stopOpacity="0" />
					</radialGradient>
					<linearGradient id="mShade" x1="0" y1="0" x2="0" y2="1">
						<stop offset="0" stopColor="#FFFFFF" stopOpacity="0.35" />
						<stop offset="0.35" stopColor="#FFFFFF" stopOpacity="0" />
						<stop offset="0.7" stopColor="#000000" stopOpacity="0" />
						<stop offset="1" stopColor="#000000" stopOpacity="0.35" />
					</linearGradient>
				</defs>
				<ellipse cx={540} cy={cy} rx={W + 200} ry={H + 160} fill="url(#mGlow)" />
				{/* bones and tendons */}
				{[-1, 1].map((s) => (
					<g key={s}>
						<rect x={s > 0 ? 540 + 440 : 540 - 440 - 70} y={cy - 26} width={70} height={52} rx={26} fill="#F1E9D8" stroke={INK} strokeWidth={6} />
						<path d={`M ${540 + s * (W - 10)} ${cy - 18} L ${540 + s * 446} ${cy - 10} L ${540 + s * 446} ${cy + 10} L ${540 + s * (W - 10)} ${cy + 18} Z`} fill="#F7F1E4" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
						{!grow && k > 0.05 ? <path d={`M ${540 + s * (W + 90)} ${cy - H - 30} l ${-s * 40} 0 m ${s * 14} -14 l ${-s * 14} 14 l ${s * 14} 14`} stroke={c.accent} strokeWidth={8} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={k} /> : null}
					</g>
				))}
				{/* belly outline */}
				<path d={`M ${540 - W} ${cy} Q ${540 - W * 0.55} ${cy - H * 1.35} 540 ${cy - H * 1.32} Q ${540 + W * 0.55} ${cy - H * 1.35} ${540 + W} ${cy} Q ${540 + W * 0.55} ${cy + H * 1.35} 540 ${cy + H * 1.32} Q ${540 - W * 0.55} ${cy + H * 1.35} ${540 - W} ${cy} Z`} fill="#7E1E33" stroke={INK} strokeWidth={9} />
				{/* fibre bundles with striations whose spacing shrinks as the sarcomeres shorten */}
				{Array.from({length: rows}).map((_, i) => {
					const yy = ((i - (rows - 1) / 2) / ((rows - 1) / 2)) * 0.86;
					const half = env(yy) * W * 0.96;
					const y = cy + yy * H * 1.18;
					const hh = ((H * 2.4) / rows) * 0.78;
					if (half < 30) return null;
					const gap = 22 * L;
					return (
						<g key={i}>
							<rect x={540 - half} y={y - hh / 2} width={half * 2} height={hh} rx={hh / 2} fill={fill} stroke="#5E0A1C" strokeWidth={4} />
							{Array.from({length: Math.floor((half * 2 - hh) / gap)}).map((__, j) => (
								<line key={j} x1={540 - half + hh / 2 + j * gap} x2={540 - half + hh / 2 + j * gap} y1={y - hh * 0.32} y2={y + hh * 0.32} stroke="#5E0A1C" strokeWidth={3} opacity={0.55} />
							))}
							<rect x={540 - half + hh * 0.4} y={y - hh * 0.36} width={Math.max(0, half * 2 - hh * 0.8)} height={hh * 0.18} rx={hh * 0.09} fill="#FFFFFF" opacity={0.25} />
						</g>
					);
				})}
				<path d={`M ${540 - W} ${cy} Q ${540 - W * 0.55} ${cy - H * 1.35} 540 ${cy - H * 1.32} Q ${540 + W * 0.55} ${cy - H * 1.35} ${540 + W} ${cy} Q ${540 + W * 0.55} ${cy + H * 1.35} 540 ${cy + H * 1.32} Q ${540 - W * 0.55} ${cy + H * 1.35} ${540 - W} ${cy} Z`} fill="url(#mShade)" />
				{/* nerve + impulse */}
				{!grow ? (
					<>
						<path d={`M ${nx(0)} ${ny(0)} Q ${nx(0.5) + 60} ${ny(0.5)} ${nx(1)} ${ny(1)}`} stroke="#FFE27A" strokeWidth={7} fill="none" opacity={0.55} strokeLinecap="round" />
						{nerveP <= 1 ? <circle cx={nx(nerveP) + 60 * Math.sin(nerveP * Math.PI) * 0.5} cy={ny(nerveP)} r={16} fill="#FFFFFF" stroke="#FFE27A" strokeWidth={8} style={{filter: 'drop-shadow(0 0 14px #FFE27A)'}} /> : null}
						{imp > 0 ? <ellipse cx={540} cy={cy} rx={W * (1.05 + (1 - imp) * 0.3)} ry={H * (1.4 + (1 - imp) * 0.4)} fill="none" stroke="#FFE27A" strokeWidth={6} opacity={imp * 0.8} /> : null}
					</>
				) : (
					Array.from({length: 10}).map((_, i) => {
						const lt = ((t + i * 9) % 46) / 46;
						const a = rnd(i + 3) * Math.PI * 2;
						const d = 520 * (1 - lt);
						return (
							<g key={i} transform={`translate(${540 + Math.cos(a) * d} ${cy + Math.sin(a) * d * 0.8}) scale(${0.6 * (1 - lt * 0.6)})`} opacity={Math.min(1, lt * 4) * (1 - lt)}>
								<Item name="aa" accent={c.accent} accent2={c.accent2} />
							</g>
						);
					})
				)}
				{/* sarcomere strip: actin (thin) slides over myosin (thick) */}
				{e.sarcomere !== false && !grow ? (
					<g transform={`translate(540 ${cy + H * 1.32 + 170})`} opacity={appear}>
						<rect x={-390} y={-70} width={780} height={140} rx={30} fill="rgba(0,0,0,0.35)" stroke="rgba(255,255,255,0.25)" strokeWidth={4} />
						{[-1, 1].map((s) => {
							const z = s * (300 - 80 * k);
							return (
								<g key={s}>
									<line x1={z} x2={z} y1={-56} y2={56} stroke="#FFFFFF" strokeWidth={10} strokeLinecap="round" />
									{[-36, -12, 12, 36].map((yy) => (
										<line key={yy} x1={z} x2={z - s * 230} y1={yy} y2={yy} stroke="#FF9AAE" strokeWidth={6} strokeLinecap="round" />
									))}
								</g>
							);
						})}
						{[-24, 0, 24].map((yy) => (
							<rect key={yy} x={-150} y={yy - 8} width={300} height={16} rx={8} fill={c.accent} stroke={INK} strokeWidth={3} />
						))}
					</g>
				) : null}
			</svg>
			{e.label ? (
				<div style={{position: 'absolute', left: 60, width: 960, top: cy - H * 1.32 - 150, textAlign: 'center', fontFamily: TITLE, fontSize: 84, color: '#FFFFFF', ...stroke(9), opacity: appear}}>
					{e.label}
					{e.sub ? <div style={{fontFamily: BODY, fontWeight: 900, fontSize: 36, color: c.accent2, ...stroke(5)}}>{e.sub}</div> : null}
				</div>
			) : null}
		</>
	);
};

/**
 * blood vessel with red cells streaming past; nutrients (`item`: aa, glucose...) travel in the blood and,
 * from `absorbAt`, leave through the wall into the muscle cells below, which fill up and glow.
 * fields: item, label, cell, y, at, absorbAt
 */
const Flow: React.FC<{e: Show}> = ({e}) => {
	const frame = useCurrentFrame();
	const c = useColors();
	const f = useAt(e.at, 0);
	const fa = useAt(e.absorbAt, f + 30);
	const appear = useSpr(f, 13);
	if (frame < f) return null;
	const t = frame - f;
	const vy = e.y ?? 600;
	const VH = 230;
	const cellY = vy + VH / 2 + 250;
	const cells = [270, 540, 810];
	const beat = Math.max(0, Math.sin((frame / 26) * Math.PI * 2)) ** 6; // heartbeat pulse
	const fill = interpolate(frame, [fa, fa + 70], [0.1, 0.9], {...clamp, easing: Easing.out(Easing.cubic)});
	return (
		<>
			<svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
				<defs>
					<linearGradient id="vWall" x1="0" y1="0" x2="0" y2="1">
						<stop offset="0" stopColor="#FF8FA3" />
						<stop offset="0.5" stopColor="#E2506C" />
						<stop offset="1" stopColor="#A32542" />
					</linearGradient>
					<linearGradient id="vLumen" x1="0" y1="0" x2="0" y2="1">
						<stop offset="0" stopColor="#4A0716" />
						<stop offset="0.5" stopColor="#7A1028" />
						<stop offset="1" stopColor="#3A0410" />
					</linearGradient>
				</defs>
				<g transform={`translate(0 ${vy}) scale(1 ${(1 + beat * 0.04) * appear})`}>
					<rect x={-40} y={-VH / 2 - 26} width={1160} height={VH + 52} fill="url(#vWall)" stroke={INK} strokeWidth={8} />
					<rect x={-40} y={-VH / 2} width={1160} height={VH} fill="url(#vLumen)" />
					{/* pores in the bottom wall */}
					{cells.map((x) => (
						<rect key={x} x={x - 26} y={VH / 2 - 2} width={52} height={30} rx={10} fill="#3A0410" opacity={frame >= fa ? 1 : 0.4} />
					))}
					{/* red cells: biconcave discs at different depths (back ones smaller and darker) */}
					{Array.from({length: 16}).map((_, i) => {
						const depth = rnd(i + 11);
						const sp = 4 + depth * 6;
						const x = ((rnd(i) * 1300 + t * sp) % 1300) - 110;
						const y = (rnd(i + 5) - 0.5) * (VH - 70) + Math.sin(frame / 10 + i) * 6;
						const r = 26 + depth * 22;
						return (
							<g key={i} transform={`translate(${x} ${y}) rotate(${Math.sin(frame / 15 + i) * 30})`} opacity={0.55 + depth * 0.45}>
								<ellipse rx={r} ry={r * 0.62} fill="#E2324F" stroke="#5E0A1C" strokeWidth={4} />
								<ellipse rx={r * 0.5} ry={r * 0.28} fill="#B3203F" />
							</g>
						);
					})}
				</g>
				{/* nutrients flowing in the blood */}
				{Array.from({length: 9}).map((_, i) => {
					const x = ((rnd(i + 50) * 1300 + t * 5.5) % 1300) - 110;
					const y = vy + (rnd(i + 60) - 0.5) * (VH - 90);
					return (
						<g key={i} transform={`translate(${x} ${y}) rotate(${frame * 2 + i * 40}) scale(${0.55 * appear})`}>
							<Item name={e.item ?? 'aa'} accent={c.accent} accent2={c.accent2} />
						</g>
					);
				})}
				{/* muscle cells */}
				{cells.map((x, i) => {
					const glow = frame >= fa ? 0.4 + 0.3 * Math.sin(frame / 7 + i) : 0;
					return (
						<g key={x} transform={`translate(${x} ${cellY}) scale(${appear * (1 + 0.015 * Math.sin(frame / 9 + i))})`}>
							<rect x={-115} y={-110} width={230} height={220} rx={60} fill="#7E1E33" stroke={INK} strokeWidth={7} style={{filter: glow ? `drop-shadow(0 0 ${24 * glow}px ${c.accent})` : undefined}} />
							<clipPath id={`cellc${i}`}>
								<rect x={-104} y={-99} width={208} height={198} rx={52} />
							</clipPath>
							<g clipPath={`url(#cellc${i})`}>
								<rect x={-110} y={99 - 198 * fill} width={220} height={220} fill={c.accent} opacity={0.75} />
								<path d={`M -110 ${99 - 198 * fill} q 27 ${-8 + Math.sin(frame / 5 + i) * 6} 55 0 t 55 0 t 55 0 t 55 0`} fill={c.accent} opacity={0.75} />
							</g>
							{Array.from({length: 4}).map((__, j) => (
								<line key={j} x1={-80 + j * 54} x2={-80 + j * 54} y1={-80} y2={80} stroke="#5E0A1C" strokeWidth={4} opacity={0.4} />
							))}
							<ellipse cx={-40} cy={-60} rx={34} ry={14} fill="#FFFFFF" opacity={0.2} />
						</g>
					);
				})}
				{/* absorption: particles leave the vessel through the pores and dive into the cells */}
				{frame >= fa
					? Array.from({length: 12}).map((_, j) => {
							const life = (((frame - fa) - j * 6) % 48) / 48;
							if (frame - fa < j * 6) return null;
							const cx = cells[j % 3];
							const p0 = [cx - 150, vy];
							const p1 = [cx + 10, vy + VH / 2];
							const p2 = [cx + (rnd(j) - 0.5) * 80, cellY];
							const q = life;
							const x = (1 - q) ** 2 * p0[0] + 2 * (1 - q) * q * p1[0] + q * q * p2[0];
							const y = (1 - q) ** 2 * p0[1] + 2 * (1 - q) * q * p1[1] + q * q * p2[1];
							return (
								<g key={j} transform={`translate(${x} ${y}) scale(${0.55 * (1 - q * 0.5)})`} opacity={Math.min(1, (1 - q) * 4)}>
									<Item name={e.item ?? 'aa'} accent={c.accent} accent2={c.accent2} />
								</g>
							);
						})
					: null}
				{frame >= fa
					? cells.map((x) => <path key={x} d={`M ${x} ${vy + VH / 2 + 40} l 0 70 m -18 -20 l 18 20 l 18 -20`} stroke={c.accent} strokeWidth={8} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={0.5 + 0.5 * Math.sin(frame / 4)} />)
					: null}
			</svg>
			{e.label ? (
				<div style={{position: 'absolute', left: 60, width: 960, top: vy - VH / 2 - 120, textAlign: 'center', fontFamily: BODY, fontWeight: 900, fontSize: 44, letterSpacing: 3, color: '#FFFFFF', ...stroke(6), opacity: appear}}>
					{e.label}
				</div>
			) : null}
			{e.cell && frame >= fa ? (
				<div style={{position: 'absolute', left: 60, width: 960, top: cellY + 130, textAlign: 'center', fontFamily: TITLE, fontSize: 76, color: c.accent, ...stroke(8), opacity: interpolate(frame, [fa + 10, fa + 20], [0, 1], clamp)}}>{e.cell}</div>
			) : null}
		</>
	);
};

/** side-view squatter, ankle at (ax, ground); s = depth 0..1. fault: "back" (rounded spine) | "knees" (knees far past toes, heels up) */
const Squatter: React.FC<{ax: number; ground: number; s: number; fault?: string; col: string; bar: string}> = ({ax, ground, s, fault, col, bar}) => {
	const sin = (d: number) => Math.sin(rad2(d));
	const cos = (d: number) => Math.cos(rad2(d));
	const heel = fault === 'knees' ? 16 * s : 0;
	const ankle = [ax, ground - 18 - heel];
	const shinA = fault === 'knees' ? 12 + 48 * s : 10 + 26 * s;
	const knee = [ankle[0] + 118 * sin(shinA), ankle[1] - 118 * cos(shinA)];
	const phi = 90 - 82 * s; // thigh angle from horizontal
	const hip = [knee[0] - 124 * cos(phi), knee[1] - 124 * sin(phi)];
	const lean = (fault === 'back' ? 24 + 42 * s : 14 + 30 * s);
	const sh = [hip[0] + 150 * sin(lean), hip[1] - 150 * cos(lean)];
	const head = [sh[0] + 46 * sin(lean + (fault === 'back' ? 30 : 0)), sh[1] - 46 * cos(lean + (fault === 'back' ? 30 : 0))];
	// rounded back: the spine bows outwards (up and back)
	const mid = [(hip[0] + sh[0]) / 2, (hip[1] + sh[1]) / 2];
	const bow = fault === 'back' ? 34 + 30 * s : 0;
	const ctrl = [mid[0] - bow * cos(lean), mid[1] - bow * sin(lean)];
	const limb = (a: number[], b: number[], w: number) => (
		<>
			<line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={INK} strokeWidth={w + 10} strokeLinecap="round" />
			<line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={col} strokeWidth={w} strokeLinecap="round" />
		</>
	);
	return (
		<g>
			<ellipse cx={ax + 10} cy={ground} rx={90} ry={10} fill="rgba(0,0,0,0.35)" />
			{/* bar + plate on the upper back, behind the body so the head stays visible */}
			<circle cx={sh[0] - 14} cy={sh[1] + 10} r={40} fill={bar} stroke={INK} strokeWidth={6} />
			<circle cx={sh[0] - 14} cy={sh[1] + 10} r={11} fill="#C9CEDF" stroke={INK} strokeWidth={4} />
			{/* foot */}
			<line x1={ankle[0] - 22} y1={ground - 12 - heel * 0.2} x2={ankle[0] + 46} y2={ground - 8} stroke={INK} strokeWidth={24} strokeLinecap="round" />
			<line x1={ankle[0] - 22} y1={ground - 12 - heel * 0.2} x2={ankle[0] + 46} y2={ground - 8} stroke={col} strokeWidth={14} strokeLinecap="round" />
			{limb(ankle, knee, 26)}
			{limb(knee, hip, 32)}
			<path d={`M ${hip[0]} ${hip[1]} Q ${ctrl[0]} ${ctrl[1]} ${sh[0]} ${sh[1]}`} stroke={INK} strokeWidth={46} fill="none" strokeLinecap="round" />
			<path d={`M ${hip[0]} ${hip[1]} Q ${ctrl[0]} ${ctrl[1]} ${sh[0]} ${sh[1]}`} stroke={col} strokeWidth={36} fill="none" strokeLinecap="round" />
			<circle cx={head[0]} cy={head[1]} r={30} fill={col} stroke={INK} strokeWidth={6} />
			{/* bar on the upper back */}
			{/* arm holding the bar */}
			{limb([sh[0] + 4, sh[1] + 10], [sh[0] + 40 * cos(lean), sh[1] + 40 * sin(lean) + 30], 16)}
			{/* joint dots */}
			{[knee, hip].map(([x, y], i) => (
				<circle key={i} cx={x} cy={y} r={9} fill="#FFFFFF" stroke={INK} strokeWidth={3} />
			))}
			<SquatMarks ankle={ankle} knee={knee} hip={hip} sh={sh} ctrl={ctrl} fault={fault} ground={ground} />
		</g>
	);
};

const rad2 = (a: number) => (a * Math.PI) / 180;

const SquatMarks: React.FC<{ankle: number[]; knee: number[]; hip: number[]; sh: number[]; ctrl: number[]; fault?: string; ground: number}> = ({ankle, knee, hip, sh, ctrl, fault, ground}) => {
	const frame = useCurrentFrame();
	const blinkO = 0.55 + 0.45 * Math.sin(frame / 3);
	if (!fault)
		return (
			<g>
				{/* neutral spine guide + knees over the foot */}
				<line x1={hip[0] - (sh[0] - hip[0]) * 0.15} y1={hip[1] - (sh[1] - hip[1]) * 0.15} x2={sh[0] + (sh[0] - hip[0]) * 0.15} y2={sh[1] + (sh[1] - hip[1]) * 0.15} stroke={GREEN} strokeWidth={6} strokeDasharray="14 10" transform="translate(-34 -18)" />
				<line x1={ankle[0] + 50} y1={ground - 4} x2={ankle[0] + 50} y2={knee[1] - 40} stroke={GREEN} strokeWidth={5} strokeDasharray="10 10" opacity={0.8} />
			</g>
		);
	if (fault === 'back')
		return (
			<g opacity={blinkO}>
				<path d={`M ${hip[0] - 30} ${hip[1] - 10} Q ${ctrl[0] - 40} ${ctrl[1] - 30} ${sh[0] - 30} ${sh[1] - 24}`} stroke={RED} strokeWidth={9} fill="none" strokeLinecap="round" />
				<circle cx={ctrl[0] - 64} cy={ctrl[1] - 52} r={26} fill={RED} stroke={INK} strokeWidth={4} />
				<text x={ctrl[0] - 64} y={ctrl[1] - 40} textAnchor="middle" fontFamily="Arial Black, Arial" fontWeight={900} fontSize={34} fill="#FFFFFF">!</text>
			</g>
		);
	return (
		<g opacity={blinkO}>
			<line x1={ankle[0] + 50} y1={ground - 4} x2={ankle[0] + 50} y2={knee[1] - 40} stroke={RED} strokeWidth={5} strokeDasharray="10 10" />
			<path d={`M ${ankle[0] + 50} ${knee[1] - 10} L ${knee[0] + 26} ${knee[1] - 10}`} stroke={RED} strokeWidth={8} strokeLinecap="round" />
			<circle cx={knee[0] + 36} cy={knee[1] - 44} r={24} fill={RED} stroke={INK} strokeWidth={4} />
			<text x={knee[0] + 36} y={knee[1] - 33} textAnchor="middle" fontFamily="Arial Black, Arial" fontWeight={900} fontSize={32} fill="#FFFFFF">!</text>
		</g>
	);
};

/**
 * technique: wrong vs right, two panels that squat in loop with clean visual cues
 * (red: rounded back / knees and heels; green: neutral spine guide, knee over the foot).
 * fields: left {label, fault: back|knees}, right {label}, at, rightAt, y, period
 */
const Form: React.FC<{e: Show}> = ({e}) => {
	const frame = useCurrentFrame();
	const c = useColors();
	const fl = useAt(e.at, 0);
	const fr = useAt(e.rightAt ?? e.at, fl + 12);
	const pl = useSpr(fl, 12);
	const pr = useSpr(fr, 12);
	const top = e.y ?? 420;
	const period = e.period ?? 50;
	const panel = (i: number, side: Show, p: number, from: number) => {
		if (frame < from) return null;
		const ok = i === 1;
		const col = ok ? GREEN : RED;
		const s = smooth(((frame - from) % period) / period);
		const x0 = i ? 552 : 48;
		return (
			<div key={i} style={{position: 'absolute', left: x0, top, width: 480, height: 760, transform: `translateY(${interpolate(p, [0, 1], [500, 0])}px) rotate(${(i ? 2 : -2) * (1 - p)}deg)`, opacity: Math.min(1, p * 1.5)}}>
				<div style={{position: 'absolute', inset: 0, borderRadius: 36, background: 'rgba(255,255,255,0.07)', border: `7px solid ${col}`, boxShadow: `0 0 ${30 + 10 * Math.sin(frame / 8)}px ${col}66, inset 0 0 40px rgba(0,0,0,0.35)`}} />
				<svg viewBox="0 0 480 760" width={480} height={760} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
					<line x1={30} x2={450} y1={640} y2={640} stroke="rgba(255,255,255,0.35)" strokeWidth={6} />
					<Squatter ax={210} ground={640} s={s} fault={ok ? undefined : side.fault ?? 'back'} col="#F4F6FB" bar={c.accent} />
				</svg>
				<div style={{position: 'absolute', top: 24, left: 0, width: 480, textAlign: 'center', fontFamily: TITLE, fontSize: 72, color: col, ...stroke(8)}}>{side.label}</div>
				<div style={{position: 'absolute', bottom: -60, left: 180, width: 120, height: 120, transform: `scale(${pr >= 0 ? 1 + 0.05 * Math.sin(frame / 6) : 1})`}}>
					<svg width={120} height={120} viewBox="-60 -60 120 120">
						<circle r={52} fill={col} stroke={INK} strokeWidth={7} />
						{ok ? <path d="M -24 2 L -7 19 L 26 -17" fill="none" stroke="#FFFFFF" strokeWidth={13} strokeLinecap="round" strokeLinejoin="round" /> : <path d="M -21 -21 L 21 21 M 21 -21 L -21 21" stroke="#FFFFFF" strokeWidth={13} strokeLinecap="round" />}
					</svg>
				</div>
			</div>
		);
	};
	return (
		<>
			{panel(0, e.left ?? {label: 'MAL'}, pl, fl)}
			{panel(1, e.right ?? {label: 'BIEN'}, pr, fr)}
		</>
	);
};

const EL: Record<string, React.FC<{e: Show}>> = {flow3d: Flow3D, scale3d: Scale3D, layers3d: Layers3D, gauge3d: Gauge3D, story3d: Story3D, gta3d: Gta3D, muscle3d: Muscle3D, bars3d: Bars3D, spin3d: Spin3D, map3d: Map3D, muscle: Muscle, flow: Flow, form: Form, trial: Trial, title: Title, count: Count, rain: Rain, burst: Burst, ring: Ring, versus: Versus, chart: Chart, timeline: Timeline, stamp: Stamp, flash: Flash, ticker: Ticker, cards: Cards, meter: Meter, peek: Peek, icon: Icon};

export const MotionView: React.FC<{s: Show}> = ({s}) => {
	const frame = useCurrentFrame();
	const {scene, lead, channel} = useScene();
	const cam = s.cam ?? {};
	const p = interpolate(frame, [0, scene.dur], [0, 1], {...clamp, easing: Easing.inOut(Easing.sin)});
	const z = (cam.z0 ?? 1.0) + ((cam.z1 ?? 1.06) - (cam.z0 ?? 1.0)) * p;
	let shake = 0;
	for (const fl of ((s.els ?? []) as Show[]).filter((e) => e.k === 'flash' || e.k === 'stamp' || e.shake)) {
		const f = cueFrame(scene, lead, fl.at, 0);
		if (frame >= f && frame < f + 14) shake = Math.sin((frame - f) * 2.4) * (14 - (frame - f)) * 1.8;
	}
	const els = (s.els ?? []) as Show[];
	const depth = s.depth ?? channel.mascot === 'gym';
	return (
		<AbsoluteFill style={{overflow: 'hidden'}}>
			{s.photo ? <PhotoBg src={s.photo} y={s.photoY} /> : <MotionBg kind={s.bg ?? 'beams'} />}
			{depth && !s.photo ? <DepthLayers z={z} /> : null}
			<AbsoluteFill style={{transform: `translate(${shake}px, ${shake * 0.5}px) scale(${z})`}}>
				{els.filter((e) => e.k !== 'peek').map((e, i) => {
					const C = EL[e.k];
					return C ? <C key={i} e={e} /> : null;
				})}
			</AbsoluteFill>
			{els.filter((e) => e.k === 'peek').map((e, i) => (
				<Peek key={`p${i}`} e={e} />
			))}
			{depth && !s.photo ? <NearLayer /> : null}
		</AbsoluteFill>
	);
};
