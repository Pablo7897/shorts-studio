import React from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame} from 'remotion';
import {BODY, clamp, cueFrame, Pop, TITLE, useColors, useScene} from './core';
import {ENVS} from './envs';
import {Item} from './items';
import {Mascot} from './mascot';
import {GymRoom} from './scenery';
import {Colors, Show} from './types';

/*
 * "shot": a story shot. A full illustrated environment, characters that live in it,
 * objects and signs that carry the data, and a camera that moves (zoom, pan, close-ups).
 *
 * show = {
 *   type: "shot", env: "kitchen" | "blood" | "site" | "bedroom" | "lab" | "gym",
 *   cam: [{at, x, y, zoom}],                     // focus point of the world + zoom
 *   actors: [{kind, x, y, scale, poses, faces, item, itemBoth, flip, rotate, talk, move:[{at,x,y}]}],
 *   props:  [{name, x, y, scale, rotate, at, move:[{at,x,y}], bob}],
 *   signs:  [{text, sub, style: road|board|warning|note|tag|big, x, y, at, rotate, size}],
 *   bubble: {x, y, at, text | icons:[...]},
 *   fiber:  {x, y, w, at, from, to}             // a muscle fibre being built
 * }
 */

const FOCUS_Y = 840;

type Key = {at?: string | number; x?: number; y?: number; zoom?: number; dur?: number};

const useTrack = (keys: Key[] | undefined, base: {x: number; y: number; zoom?: number}) => {
	const frame = useCurrentFrame();
	const {scene, lead} = useScene();
	const st = {x: base.x, y: base.y, zoom: base.zoom ?? 1};
	let moving = false;
	if (!keys || !keys.length) return {...st, moving};
	const ks = keys.map((k) => ({...k, f: cueFrame(scene, lead, k.at, 0)})).sort((a, b) => a.f - b.f);
	let prev = {...st};
	for (let i = 0; i < ks.length; i++) {
		const k = ks[i];
		const target = {x: k.x ?? prev.x, y: k.y ?? prev.y, zoom: k.zoom ?? prev.zoom};
		if (i === 0 && k.f === 0 && (k.dur ?? 0) === 0) {
			prev = target;
			continue;
		}
		const dur = k.dur ?? 22;
		if (frame < k.f) break;
		const p = interpolate(frame, [k.f, k.f + dur], [0, 1], {...clamp, easing: Easing.bezier(0.45, 0, 0.2, 1)});
		if (p > 0 && p < 1) moving = true;
		prev = {x: prev.x + (target.x - prev.x) * p, y: prev.y + (target.y - prev.y) * p, zoom: prev.zoom + (target.zoom - prev.zoom) * p};
	}
	return {...prev, moving};
};

const Actor: React.FC<{a: Show}> = ({a}) => {
	const t = useTrack(a.move, {x: a.x ?? 540, y: a.y ?? 1250});
	return (
		<Mascot
			x={t.x}
			y={t.y}
			scale={a.scale ?? 1}
			kind={a.kind}
			poses={a.poses ?? (a.pose ? [{pose: a.pose}] : undefined)}
			faces={a.faces ?? (a.face ? [{face: a.face}] : undefined)}
			item={a.item}
			itemBoth={a.itemBoth}
			itemScale={a.itemScale ?? 1}
			itemLevel={a.itemLevel ?? 1}
			flip={a.flip}
			rotate={a.rotate ?? 0}
			talk={a.talk ?? !a.kind}
			enter={a.enter ?? false}
			walk={a.walk ?? t.moving}
			delay={a.delay ?? 0}
		/>
	);
};

const PropView: React.FC<{p: Show}> = ({p}) => {
	const c = useColors();
	const frame = useCurrentFrame();
	const t = useTrack(p.move, {x: p.x ?? 540, y: p.y ?? 900});
	const bob = p.bob ? Math.sin((frame + (p.x ?? 0)) / 9) * p.bob : 0;
	const {scene, lead} = useScene();
	// optional change at a cue: then: {at, name?, level?}
	const swapped = p.then ? frame >= cueFrame(scene, lead, p.then.at, 0) : false;
	const name = swapped && p.then.name ? p.then.name : p.name;
	const level = swapped && p.then.level !== undefined ? p.then.level : p.level ?? 1;
	return (
		<Pop at={p.at} style={{position: 'absolute', left: t.x - 150, top: t.y - 150 + bob, width: 300, height: 300}}>
			<svg width={300} height={300} viewBox="-150 -150 300 300" style={{overflow: 'visible'}}>
				<g transform={`rotate(${p.rotate ?? 0})`}>
					<Item name={name} scale={p.scale ?? 1} accent={c.accent} accent2={c.accent2} level={level} />
				</g>
			</svg>
		</Pop>
	);
};

const Sign: React.FC<{s: Show}> = ({s: s0}) => {
	const c = useColors();
	const frame = useCurrentFrame();
	const {scene, lead} = useScene();
	let s = s0;
	// animated counter: count: {from, to, at, dur, prefix, suffix}
	if (s0.count) {
		const k = s0.count;
		const st = cueFrame(scene, lead, k.at ?? s0.at, 0);
		const v = interpolate(frame, [st, st + (k.dur ?? 45)], [k.from ?? 0, k.to], {...clamp, easing: Easing.out(Easing.cubic)});
		const n = Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, k.sep ?? '.');
		s = {...s0, text: `${k.prefix ?? ''}${n}${k.suffix ?? ''}`};
	}
	const size = s.size ?? 54;
	const style: React.CSSProperties = {fontFamily: BODY, fontWeight: 900, fontSize: size, lineHeight: 1.05, textAlign: 'center', whiteSpace: 'pre-line'};
	let body: React.ReactNode;
	switch (s.style) {
		case 'road':
			body = (
				<div style={{...style, background: '#1E8C4E', color: '#FFFFFF', border: '8px solid #FFFFFF', outline: '6px solid #0B3D22', borderRadius: 22, padding: '18px 34px'}}>
					{s.text}
					{s.sub ? <div style={{fontSize: size * 0.55, marginTop: 6}}>{s.sub}</div> : null}
				</div>
			);
			break;
		case 'board':
			body = (
				<div style={{background: '#14151C', border: '8px solid #3A3D4A', borderRadius: 18, padding: '16px 28px', boxShadow: '0 12px 30px rgba(0,0,0,0.4)'}}>
					{s.sub ? <div style={{...style, fontSize: size * 0.42, color: '#9AA3C7', letterSpacing: 4}}>{s.sub}</div> : null}
					<div style={{...style, fontFamily: 'Consolas, monospace', color: '#FFB238', textShadow: '0 0 18px #FF8A1F'}}>{s.text}</div>
				</div>
			);
			break;
		case 'warning':
			body = (
				<div style={{...style, display: 'flex', alignItems: 'center', gap: 16, background: '#FFD23C', color: '#14151C', border: '7px solid #14151C', borderRadius: 16, padding: '12px 26px'}}>
					<span style={{fontSize: size * 1.1}}>⚠</span>
					<span>
						{s.text}
						{s.sub ? <div style={{fontSize: size * 0.5}}>{s.sub}</div> : null}
					</span>
				</div>
			);
			break;
		case 'neon': {
			const col = s.color === 'accent2' ? c.accent2 : c.accent;
			body = (
				<div style={{background: 'rgba(12,6,28,0.82)', border: `6px solid ${col}`, borderRadius: 22, padding: '14px 30px', boxShadow: `0 0 26px ${col}, inset 0 0 18px ${col}`}}>
					{s.sub ? <div style={{...style, fontSize: size * 0.4, color: '#FFFFFF', letterSpacing: 4, opacity: 0.85}}>{s.sub}</div> : null}
					<div style={{...style, fontFamily: TITLE, fontWeight: 400, color: '#FFFFFF', textShadow: `0 0 12px ${col}, 0 0 28px ${col}`}}>{s.text}</div>
				</div>
			);
			break;
		}
		case 'note':
			body = (
				<div style={{...style, background: '#FFF7D1', color: '#2A1A22', padding: '20px 26px', boxShadow: '0 10px 24px rgba(0,0,0,0.3)', borderRadius: 6}}>
					{s.text}
				</div>
			);
			break;
		case 'big':
			body = (
				<div style={{fontFamily: TITLE, fontSize: size, color: s.color === 'white' ? '#FFFFFF' : c.accent2, WebkitTextStroke: `${Math.round(size / 9)}px #14151C`, paintOrder: 'stroke fill', textShadow: '0 10px 0 rgba(0,0,0,0.35)', lineHeight: 1}}>{s.text}</div>
			);
			break;
		default:
			body = <div style={{...style, background: s.color === 'accent2' ? c.accent2 : c.accent, color: '#14151C', borderRadius: 60, padding: `${size * 0.22}px ${size * 0.6}px`, border: '6px solid #14151C'}}>{s.text}</div>;
	}
	return (
		<Pop at={s.at} style={{position: 'absolute', left: (s.x ?? 540) - 400, top: s.y ?? 300, width: 800, display: 'flex', justifyContent: 'center'}}>
			<div style={{transform: `rotate(${s.rotate ?? 0}deg)`}}>{body}</div>
		</Pop>
	);
};

const Bubble: React.FC<{b: Show}> = ({b}) => {
	const c = useColors();
	const icons = (b.icons ?? []) as string[];
	return (
		<Pop at={b.at} style={{position: 'absolute', left: b.x - 200, top: b.y - 140, width: 400, height: 280}}>
			<svg width={400} height={280} viewBox="0 0 400 280" style={{position: 'absolute', overflow: 'visible'}}>
				<ellipse cx={200} cy={120} rx={185} ry={110} fill="#FFFFFF" stroke="#14151C" strokeWidth={8} />
				<circle cx={b.tail === 'right' ? 330 : 70} cy={250} r={22} fill="#FFFFFF" stroke="#14151C" strokeWidth={7} />
				<circle cx={b.tail === 'right' ? 360 : 40} cy={290} r={12} fill="#FFFFFF" stroke="#14151C" strokeWidth={6} />
			</svg>
			<div style={{position: 'absolute', left: 30, top: 30, width: 340, height: 180, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10}}>
				{b.text ? <div style={{fontFamily: BODY, fontWeight: 900, fontSize: b.size ?? 52, color: '#14151C', textAlign: 'center', lineHeight: 1.05}}>{b.text}</div> : null}
				{icons.map((ic, i) => (
					<svg key={i} width={110} height={130} viewBox="-60 -70 120 140" style={{overflow: 'visible'}}>
						<Item name={ic} scale={0.9} accent={c.accent} accent2={c.accent2} />
					</svg>
				))}
			</div>
		</Pop>
	);
};

const Fiber: React.FC<{f: Show}> = ({f}) => {
	const frame = useCurrentFrame();
	const {scene, lead} = useScene();
	const start = cueFrame(scene, lead, f.at, 0);
	const p = interpolate(frame, [start, start + (f.dur ?? 60)], [f.from ?? 0.15, f.to ?? 1], {...clamp, easing: Easing.out(Easing.cubic)});
	const w = (f.w ?? 700) * p;
	const h = f.h ?? 150;
	return (
		<svg style={{position: 'absolute', left: f.x, top: f.y, overflow: 'visible'}} width={f.w ?? 700} height={h}>
			<rect x={-8} y={-8} width={Math.max(h, w) + 16} height={h + 16} rx={h / 2 + 8} fill="#FFE27A" opacity={0.9} />
			<rect x={0} y={0} width={Math.max(h, w)} height={h} rx={h / 2} fill="#FF7A8E" stroke="#5E0A1C" strokeWidth={9} />
			{Array.from({length: Math.floor(w / 40)}).map((_, k) => (
				<line key={k} x1={30 + k * 40} x2={30 + k * 40} y1={14} y2={h - 14} stroke="#D2405F" strokeWidth={6} />
			))}
			<rect x={10} y={14} width={Math.max(0, w - 20)} height={26} rx={13} fill="#FFFFFF" opacity={0.3} />
			{/* glowing "new" edge */}
			<rect x={Math.max(h, w) - 30} y={4} width={30} height={h - 8} rx={14} fill="#FFE27A" opacity={0.5 + 0.5 * Math.sin(frame / 4)} />
		</svg>
	);
};

const GymEnv: React.FC<{c: Colors}> = ({c}) => (
	<div style={{filter: 'brightness(1.7) saturate(1.4)'}}>
		<GymRoom c={c} />
	</div>
);

/**
 * Gym standard (02/12/2026): in gym channels the classic `gym`, `kitchen` and `lab` are drawn with the
 * layered versions. `"classic": true` in the shot keeps the old one (e.g. the kitchen table for sitting).
 */
export const GYM_UPGRADE: Record<string, string> = {gym: 'gym-weights', kitchen: 'gym-kitchen', lab: 'gym-lab'};

/** The world, filmed by the camera; vw = viewport width (1080, or 540 in a split) */
export const World: React.FC<{s: Show; vw?: number}> = ({s, vw = 1080}) => {
	const c = useColors();
	const cam = useTrack(s.cam, {x: vw === 1080 ? 540 : 540, y: FOCUS_Y, zoom: 1});
	const frame = useCurrentFrame();
	const {channel} = useScene();
	const envName = channel.mascot === 'gym' && !s.classic ? GYM_UPGRADE[s.env] ?? s.env : s.env;
	const env = ENVS[envName];
	const Back = envName === 'gym' ? GymEnv : env?.back;
	const Front = env?.front;
	const Mid = env?.mid;
	// actors drawn in front of the front layer: `over: true`, or standing actors when the front only covers lying ones (bed)
	const isOver = (a: Show) => a.over === true || (env?.frontOnlyLying === true && a.rotate == null && a.over !== false);
	// tiny handheld shake keeps the camera alive
	const hx = Math.sin(frame / 23) * 3;
	const hy = Math.cos(frame / 29) * 3;
	return (
		<AbsoluteFill style={{overflow: 'hidden', width: vw}}>
			<div
				style={{
					position: 'absolute',
					left: 0,
					top: 0,
					width: 1080,
					height: 1920,
					transformOrigin: '0 0',
					transform: `translate(${vw / 2 + hx}px, ${FOCUS_Y + hy}px) scale(${cam.zoom}) translate(${-cam.x}px, ${-cam.y}px)`,
				}}
			>
				{Back ? <Back c={c} /> : null}
				{Mid ? <Mid /> : null}
				{s.fiber ? <Fiber f={s.fiber} /> : null}
				{((s.props ?? []) as Show[]).filter((p) => p.behind).map((p, i) => (
					<PropView key={`b${i}`} p={p} />
				))}
				{((s.actors ?? []) as Show[]).map((a, i) => (!isOver(a) ? <Actor key={i} a={a} /> : null))}
				{Front ? <Front c={c} /> : null}
				{((s.actors ?? []) as Show[]).map((a, i) => (isOver(a) ? <Actor key={`o${i}`} a={a} /> : null))}
				{((s.props ?? []) as Show[]).filter((p) => !p.behind).map((p, i) => (
					<PropView key={i} p={p} />
				))}
				{((s.signs ?? []) as Show[]).filter((g) => !g.screen).map((g, i) => (
					<Sign key={i} s={g} />
				))}
				{s.bubble ? <Bubble b={s.bubble} /> : null}
			</div>
			{/* signs fixed to the screen (not to the world) */}
			{((s.signs ?? []) as Show[]).filter((g) => g.screen).map((g, i) => (
				<Sign key={`s${i}`} s={{...g, x: g.x ?? vw / 2}} />
			))}
		</AbsoluteFill>
	);
};

export const ShotView: React.FC<{s: Show}> = ({s}) => <World s={s} />;

/** Two worlds side by side, e.g. 25 g vs 100 g */
export const SplitView: React.FC<{s: Show}> = ({s}) => {
	const c = useColors();
	const frame = useCurrentFrame();
	const p = interpolate(frame, [0, 10], [0, 1], clamp);
	return (
		<AbsoluteFill>
			{[s.left, s.right].map((side: Show, i: number) => (
				<div key={i} style={{position: 'absolute', left: i * 540, top: 0, width: 540, height: 1920, overflow: 'hidden', transform: `translateY(${(1 - p) * (i ? 1 : -1) * 300}px)`}}>
					<World s={side} vw={540} />
					{side.label ? (
						<div style={{position: 'absolute', top: 250, left: 0, width: 540, textAlign: 'center'}}>
							<span style={{fontFamily: TITLE, fontSize: 96, color: i ? c.accent2 : '#FFFFFF', WebkitTextStroke: '10px #14151C', paintOrder: 'stroke fill'}}>{side.label}</span>
						</div>
					) : null}
				</div>
			))}
			<div style={{position: 'absolute', left: 534, top: 0, width: 12, height: 1920, background: '#FFFFFF', boxShadow: '0 0 20px rgba(0,0,0,0.5)'}} />
			<div style={{position: 'absolute', left: 470, top: 790, width: 140, height: 140, borderRadius: 70, background: c.accent, border: '8px solid #FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: TITLE, fontSize: 64, color: '#FFFFFF', transform: `scale(${p})`}}>
				VS
			</div>
		</AbsoluteFill>
	);
};
