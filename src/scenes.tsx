import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {BODY, clamp, cueFrame, Headline, Pop, SAFE, Tag, TITLE, useAppear, useColors, useCue, useScene} from './core';
import {Item} from './items';
import {Mascot} from './mascot';
import {ShotView, SplitView} from './world';
import {SagaView} from './anime';
import {MotionView} from './motion';
import {Show} from './types';

/*
 * Scene types usable from guion.json ("show": {"type": ...}).
 * Every element that should appear in sync with the voice takes "at": "palabra" (or "palabra#2").
 */

const poseList = (s: Show) => (s.poses ?? (s.pose ? [{pose: s.pose}] : [{pose: 'idle'}])) as {pose: string; at?: string}[];
const faceList = (s: Show) => (s.faces ?? (s.face ? [{face: s.face}] : [{face: 'happy'}])) as {face: string; at?: string}[];

const Abs: React.FC<{x?: number; y: number; w?: number; center?: boolean; children: React.ReactNode}> = ({x = SAFE.left, y, w, center = true, children}) => (
	<div style={{position: 'absolute', left: x, top: y, width: w ?? SAFE.right - x + 80, textAlign: center ? 'center' : 'left'}}>{children}</div>
);

// ---------- hook: big question + mascot, moving from the very first frame
const Hook: React.FC<{s: Show}> = ({s}) => {
	const frame = useCurrentFrame();
	const c = useColors();
	const shake = frame < 14 ? Math.sin(frame * 2.2) * (14 - frame) * 1.2 : 0;
	return (
		<>
			<div style={{position: 'absolute', inset: 0, transform: `translateX(${shake}px)`}}>
				<Headline main={s.title} y={250} size={112} />
				{s.title2 ? (
					<div style={{position: 'absolute', top: 395, left: 0, width: 1080, textAlign: 'center', fontFamily: TITLE, fontSize: 180, color: c.accent, lineHeight: 1, transform: `scale(${interpolate(frame, [0, 8], [1.6, 1], clamp)}) rotate(-3deg)`, textShadow: '0 10px 0 rgba(0,0,0,0.35)'}}>
						{s.title2}
					</div>
				) : null}
			</div>
			{['?', '?', '?'].map((q, i) => (
				<div
					key={i}
					style={{
						position: 'absolute',
						left: [190, 800, 700][i],
						top: [700, 640, 900][i] + Math.sin((frame + i * 20) / 10) * 14,
						fontFamily: TITLE,
						fontSize: [110, 90, 70][i],
						color: i === 1 ? c.accent2 : c.dim,
						opacity: 0.85,
						transform: `rotate(${[-18, 14, 8][i]}deg) scale(${interpolate(frame, [i * 3, i * 3 + 8], [0, 1], clamp)})`,
					}}
				>
					{q}
				</div>
			))}
			<Mascot x={540} y={1210} scale={0.95} poses={poseList(s)} faces={faceList(s)} item={s.item} itemBoth={s.itemBoth} itemScale={s.itemScale ?? 1} enter={false} />
		</>
	);
};

// ---------- myth: claim card that gets stamped
const Myth: React.FC<{s: Show}> = ({s}) => {
	const c = useColors();
	const frame = useCurrentFrame();
	const stampF = useCue(s.stampAt, 20);
	const p = useAppear(stampF, 9);
	return (
		<>
			<Headline top={s.top} main={s.title ?? 'DICEN QUE...'} y={240} size={96} />
			<Pop from="up" style={{position: 'absolute', left: 120, top: 420, width: 840}}>
				<div style={{background: '#FFFFFF', borderRadius: 34, padding: '44px 46px', transform: 'rotate(-2deg)', boxShadow: '0 20px 50px rgba(0,0,0,0.45)'}}>
					<div style={{fontFamily: BODY, fontWeight: 900, fontSize: 60, color: '#141626', lineHeight: 1.12, textAlign: 'center'}}>{s.claim}</div>
				</div>
			</Pop>
			{frame >= stampF ? (
				<div
					style={{
						position: 'absolute',
						left: 330,
						top: 760,
						transform: `rotate(-12deg) scale(${interpolate(p, [0, 1], [2.4, 1])})`,
						opacity: Math.min(1, p * 2),
						border: `12px solid ${c.accent}`,
						borderRadius: 26,
						padding: '6px 34px',
						fontFamily: TITLE,
						fontSize: 120,
						color: c.accent,
						background: 'rgba(10,12,26,0.75)',
					}}
				>
					{s.stamp}
				</div>
			) : null}
			<Mascot x={290} y={1210} scale={0.72} poses={poseList(s)} faces={faceList(s)} item={s.item} />
		</>
	);
};

// ---------- study: paper card with the reference
const Study: React.FC<{s: Show}> = ({s}) => {
	const c = useColors();
	return (
		<>
			<Headline top={s.top ?? 'ESTUDIO'} main={s.title ?? ''} y={240} size={96} />
			<Pop from="left" style={{position: 'absolute', left: 100, top: 400, width: 620}}>
				<div style={{background: '#FFFFFF', borderRadius: 30, padding: '40px 40px 36px', transform: 'rotate(-3deg)', boxShadow: '0 20px 50px rgba(0,0,0,0.45)'}}>
					<div style={{fontFamily: TITLE, fontSize: 130, color: c.accent, lineHeight: 1}}>{s.year}</div>
					<div style={{fontFamily: BODY, fontWeight: 900, fontSize: 46, color: '#141626', marginTop: 10}}>{s.authors}</div>
					<div style={{fontFamily: BODY, fontWeight: 700, fontSize: 36, color: '#55607F', marginTop: 8}}>{s.journal}</div>
					{[0, 1, 2].map((i) => (
						<div key={i} style={{height: 14, borderRadius: 7, background: '#E3E6F0', marginTop: 18, width: `${[100, 92, 70][i]}%`}} />
					))}
				</div>
			</Pop>
			{s.place ? (
				<Pop at={s.placeAt} style={{position: 'absolute', left: 100, top: 900}}>
					<Tag color={c.accent2}>{s.place}</Tag>
				</Pop>
			) : null}
			<Mascot x={830} y={1210} scale={0.66} poses={poseList(s)} faces={faceList(s)} item={s.item} />
		</>
	);
};

// ---------- groups: several mini characters, one per condition
const Groups: React.FC<{s: Show}> = ({s}) => {
	const items = s.items as {label: string; item?: string; scale?: number; level?: number; at?: string; pose?: string}[];
	const xs = items.length === 3 ? [250, 540, 830] : items.map((_, i) => 200 + (i * 680) / Math.max(1, items.length - 1));
	return (
		<>
			{s.count ? (
				<Pop at={s.count.at} style={{position: 'absolute', top: 240, left: 0, width: 1080, textAlign: 'center'}}>
					<div style={{fontFamily: TITLE, fontSize: 150, color: '#FFFFFF', lineHeight: 1}}>{s.count.n}</div>
					<div style={{fontFamily: BODY, fontWeight: 900, fontSize: 44, color: useColors().accent2, letterSpacing: 3}}>{s.count.label}</div>
				</Pop>
			) : (
				<Headline top={s.top} main={s.title ?? ''} y={240} size={96} />
			)}
			{items.map((it, i) => (
				<Pop key={i} at={it.at} from="up" style={{position: 'absolute', inset: 0}}>
					<Mascot
						x={xs[i]}
						y={1190}
						scale={0.62}
						poses={[{pose: it.pose ?? 'hold'}]}
						faces={[{face: i === items.length - 1 ? 'determined' : 'happy'}]}
						itemBoth={it.item}
						itemScale={it.scale ?? 1}
						itemLevel={it.level ?? 1}
						talk={false}
						enter={false}
						delay={i * 7}
					/>
					<div style={{position: 'absolute', left: xs[i] - 150, width: 300, top: 540, textAlign: 'center'}}>
						<Tag size={56}>{it.label}</Tag>
					</div>
				</Pop>
			))}
		</>
	);
};

// ---------- bars: grouped bar chart (values relative, e.g. 25 g = 100)
const Bars: React.FC<{s: Show}> = ({s}) => {
	const c = useColors();
	const frame = useCurrentFrame();
	const {scene, lead} = useScene();
	const groups = s.groups as {label: string; bars: {label: string; v: number; hi?: boolean; at?: string; text?: string}[]}[];
	const max = s.max ?? Math.max(...groups.flatMap((g) => g.bars.map((b) => b.v)));
	const top = 640;
	const base = 1120;
	const hMax = base - top - 70;
	const gw = (SAFE.right - SAFE.left - 40) / groups.length;
	return (
		<>
			<Headline top={s.top} main={s.title ?? ''} y={230} size={84} />
			<div style={{position: 'absolute', left: SAFE.left + 20, top: base, width: SAFE.right - SAFE.left - 40, height: 6, background: c.dim, borderRadius: 3}} />
			{groups.map((g, gi) => {
				const bw = Math.min(150, (gw - 60) / g.bars.length);
				return (
					<div key={gi}>
						{g.bars.map((b, bi) => {
							const f = b.at ? cueFrame(scene, lead, b.at) : 8 + gi * 10 + bi * 6;
							const p = interpolate(frame, [f, f + 14], [0, 1], {...clamp, easing: (t) => 1 - Math.pow(1 - t, 3)});
							const h = (b.v / max) * hMax * p;
							const x = SAFE.left + 20 + gi * gw + (gw - g.bars.length * bw - (g.bars.length - 1) * 18) / 2 + bi * (bw + 18);
							return (
								<div key={bi}>
									<div style={{position: 'absolute', left: x, top: base - h, width: bw, height: h, background: b.hi ? c.accent : c.dim, borderRadius: '18px 18px 0 0', boxShadow: b.hi ? `0 0 40px ${c.accent}66` : undefined}} />
									<div style={{position: 'absolute', left: x - 40, width: bw + 80, top: base - h - 74, textAlign: 'center', fontFamily: TITLE, fontSize: 60, color: b.hi ? c.accent2 : '#FFFFFF', opacity: p}}>
										{b.text ?? b.v}
									</div>
									<div style={{position: 'absolute', left: x - 30, width: bw + 60, top: base + 16, textAlign: 'center', fontFamily: BODY, fontWeight: 900, fontSize: 34, color: '#FFFFFF', opacity: p > 0 ? 1 : 0.3}}>
										{b.label}
									</div>
								</div>
							);
						})}
						<div style={{position: 'absolute', left: SAFE.left + 20 + gi * gw, width: gw, top: base + 62, textAlign: 'center', fontFamily: BODY, fontWeight: 800, fontSize: 32, color: c.dim}}>{g.label}</div>
					</div>
				);
			})}
			{s.note ? <div style={{position: 'absolute', left: 0, width: 1080, top: 400, textAlign: 'center', fontFamily: BODY, fontWeight: 700, fontSize: 30, color: c.dim}}>{s.note}</div> : null}
			{s.badge ? (
				<Pop at={s.badge.at} style={{position: 'absolute', right: 1080 - SAFE.right + 10, top: 470}}>
					<div style={{display: 'flex', alignItems: 'center', gap: 14, background: '#FFFFFF', borderRadius: 60, padding: '10px 26px 10px 12px', transform: 'rotate(4deg)'}}>
						<svg width={90} height={90} viewBox="-60 -60 120 120">
							<Item name={s.badge.item ?? 'clock'} scale={0.95} accent={c.accent} accent2={c.accent2} />
						</svg>
						<span style={{fontFamily: TITLE, fontSize: 64, color: '#141626'}}>{s.badge.text}</span>
					</div>
				</Pop>
			) : null}
		</>
	);
};

// ---------- talk: the mascot explains, with optional tag and floating items
const Talk: React.FC<{s: Show}> = ({s}) => {
	const c = useColors();
	const frame = useCurrentFrame();
	const floats = (s.floats ?? []) as {name: string; x: number; y: number; at?: string; scale?: number; level?: number}[];
	return (
		<>
			{s.title ? <Headline top={s.top} main={s.title} y={240} size={s.titleSize ?? 104} /> : null}
			{floats.map((f, i) => (
				<Pop key={i} at={f.at} style={{position: 'absolute', left: f.x - 80, top: f.y - 80 + Math.sin((frame + i * 17) / 11) * 10}}>
					<svg width={160} height={160} viewBox="-80 -80 160 160" style={{overflow: 'visible'}}>
						<Item name={f.name} scale={f.scale ?? 1} accent={c.accent} accent2={c.accent2} level={f.level ?? 1} />
					</svg>
				</Pop>
			))}
			<Mascot x={s.x ?? 540} y={1210} scale={s.scale ?? 0.92} poses={poseList(s)} faces={faceList(s)} item={s.item} itemBoth={s.itemBoth} itemScale={s.itemScale ?? 1} itemLevel={s.itemLevel ?? 1} />
			{s.tag ? (
				<Pop at={s.tag.at} style={{position: 'absolute', left: 0, width: 1080, top: s.tag.y ?? 440, textAlign: 'center'}}>
					<Tag color={s.tag.color === 'accent2' ? c.accent2 : c.accent} size={s.tag.size ?? 50}>
						{s.tag.text}
					</Tag>
				</Pop>
			) : null}
		</>
	);
};

// ---------- chips: list of short points (caveats, tips)
const Chips: React.FC<{s: Show}> = ({s}) => {
	const c = useColors();
	const items = s.items as {icon: string; text: string; at?: string}[];
	return (
		<>
			<Headline top={s.top} main={s.title ?? ''} y={240} size={110} color={c.accent2} />
			{items.map((it, i) => (
				<Pop key={i} at={it.at} from="right" style={{position: 'absolute', left: 300, top: 470 + i * 190, width: 620}}>
					<div style={{display: 'flex', alignItems: 'center', gap: 22, background: 'rgba(255,255,255,0.08)', border: `3px solid ${c.accent}55`, borderRadius: 34, padding: '16px 26px'}}>
						<svg width={96} height={96} viewBox="-70 -70 140 140" style={{flexShrink: 0, overflow: 'visible'}}>
							<Item name={it.icon} scale={1} accent={c.accent} accent2={c.accent2} />
						</svg>
						<span style={{fontFamily: BODY, fontWeight: 900, fontSize: 46, color: '#FFFFFF', lineHeight: 1.1}}>{it.text}</span>
					</div>
				</Pop>
			))}
			<Mascot x={170} y={1210} scale={0.62} poses={poseList(s)} faces={faceList(s)} />
		</>
	);
};

// ---------- end: follow call; Short.tsx cross-fades into the hook for a seamless loop
const End: React.FC<{s: Show}> = ({s}) => {
	const {channel} = useScene();
	const c = useColors();
	return (
		<>
			<Pop style={{position: 'absolute', left: 0, width: 1080, top: 300, textAlign: 'center'}}>
				<Tag color={c.accent2} size={70}>
					{s.follow ?? channel.follow}
				</Tag>
			</Pop>
			<Mascot x={540} y={1210} scale={0.95} poses={poseList(s)} faces={faceList(s)} item={s.item} />
		</>
	);
};

export const VIEWS: Record<string, React.FC<{s: Show}>> = {saga: SagaView, motion: MotionView, shot: ShotView, split: SplitView, hook: Hook, myth: Myth, study: Study, groups: Groups, bars: Bars, talk: Talk, chips: Chips, end: End};
