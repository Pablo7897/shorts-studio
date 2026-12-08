import React from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {BODY, clamp, norm, useColors, useScene} from './core';
import {Sub, Word} from './types';

type Tok = {text: string; start: number; end: number};

/** Merge spoken words into display tokens, e.g. "treinta gramos" -> "30 g" */
export const applySubs = (words: Word[], subs: Sub[]): Tok[] => {
	const sorted = [...subs].sort((a, b) => b.words.length - a.words.length);
	const out: Tok[] = [];
	let i = 0;
	while (i < words.length) {
		let hit: Sub | null = null;
		for (const s of sorted) {
			const n = s.words.length;
			if (i + n <= words.length && s.words.every((w, j) => norm(w) === norm(words[i + j].text))) {
				hit = s;
				break;
			}
		}
		if (hit) {
			const n = hit.words.length;
			out.push({text: hit.show, start: words[i].start, end: words[i + n - 1].end});
			i += n;
		} else {
			out.push({text: words[i].text, start: words[i].start, end: words[i].end});
			i++;
		}
	}
	return out;
};

const chunk = (toks: Tok[]): Tok[][] => {
	const res: Tok[][] = [];
	let cur: Tok[] = [];
	for (let i = 0; i < toks.length; i++) {
		const t = toks[i];
		const chars = cur.reduce((a, b) => a + b.text.length + 1, 0) + t.text.length;
		const pause = cur.length ? t.start - cur[cur.length - 1].end : 0;
		if (cur.length && (cur.length >= 3 || chars > 17 || pause > 0.18)) {
			res.push(cur);
			cur = [];
		}
		cur.push(t);
	}
	if (cur.length) res.push(cur);
	return res;
};

/** Big word-by-word captions, centred inside the Shorts safe area */
export const Captions: React.FC<{subs: Sub[]; y?: number}> = ({subs, y = 1300}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const {scene, lead} = useScene();
	const c = useColors();
	const t = (frame - lead) / fps;
	const chunks = chunk(applySubs(scene.words, subs));
	let idx = -1;
	for (let i = 0; i < chunks.length; i++) if (t >= chunks[i][0].start - 0.04) idx = i;
	if (idx < 0) return null;
	const ch = chunks[idx];
	const startF = lead + Math.round(ch[0].start * fps);
	const pop = spring({frame: frame - startF, fps, config: {damping: 14, stiffness: 220, mass: 0.6}});
	return (
		<div
			style={{
				position: 'absolute',
				top: y,
				left: 120,
				width: 840,
				display: 'flex',
				flexWrap: 'wrap',
				justifyContent: 'center',
				gap: '0 52px',
				transform: `scale(${interpolate(pop, [0, 1], [0.8, 1])})`,
			}}
		>
			{ch.map((w, i) => {
				const active = t >= w.start - 0.03 && (i === ch.length - 1 || t < ch[i + 1].start);
				const said = t >= w.start - 0.03;
				const wp = interpolate(t, [w.start - 0.03, w.start + 0.08], [0, 1], clamp);
				return (
					<span
						key={i}
						style={{
							fontFamily: BODY,
							fontWeight: 900,
							fontSize: 76,
							lineHeight: 1.12,
							textTransform: /\d/.test(w.text) ? 'none' : 'uppercase',
							color: active ? c.accent2 : said ? '#FFFFFF' : 'rgba(255,255,255,0.55)',
							WebkitTextStroke: '13px #07070D',
							paintOrder: 'stroke fill',
							display: 'inline-block',
							transform: `scale(${active ? 1 + 0.12 * wp : 1}) rotate(${active ? -2 : 0}deg)`,
							textShadow: '0 8px 0 rgba(0,0,0,0.45)',
						}}
					>
						{w.text}
					</span>
				);
			})}
		</div>
	);
};
