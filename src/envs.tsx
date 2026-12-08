import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {Colors} from './types';

/*
 * Illustrated, bright environments for story shots. World = 1080 x 1920, characters stand on y≈1250.
 * Each environment has a back layer (behind characters) and an optional front layer (table, bed, blanket...).
 * All drawn in code: original art, nothing taken from other creators.
 */

const O = '#2A1A22'; // soft outline for scenery

/** frontOnlyLying: the front layer (e.g. a bed and blanket) only covers lying actors (with `rotate`);
 *  standing actors are drawn in front of it, so they never look like they go through the furniture. */
export type Env = {back: React.FC<{c: Colors}>; front?: React.FC<{c: Colors}>; mid?: React.FC; frontOnlyLying?: boolean};

// ---------- kitchen (warm, daytime)
const KitchenBack: React.FC<{c: Colors}> = ({c}) => (
	<svg viewBox="0 0 1080 1920" width={1080} height={1920}>
		<defs>
			<linearGradient id="kWall" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stopColor="#F7C98E" />
				<stop offset="1" stopColor="#E9A566" />
			</linearGradient>
			<linearGradient id="kSky" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stopColor="#7CC8FF" />
				<stop offset="1" stopColor="#D8F0FF" />
			</linearGradient>
		</defs>
		<rect width={1080} height={1920} fill="url(#kWall)" />
		{/* window */}
		<rect x={300} y={170} width={480} height={400} rx={16} fill="url(#kSky)" stroke={O} strokeWidth={10} />
		<circle cx={660} cy={270} r={50} fill="#FFE27A" />
		<ellipse cx={420} cy={300} rx={80} ry={28} fill="#FFFFFF" opacity={0.9} />
		<line x1={540} x2={540} y1={170} y2={570} stroke={O} strokeWidth={10} />
		<line x1={300} x2={780} y1={370} y2={370} stroke={O} strokeWidth={10} />
		<path d="M 270 150 L 360 150 Q 330 400 380 600 L 270 600 Z" fill={c.accent} stroke={O} strokeWidth={6} />
		<path d="M 810 150 L 720 150 Q 750 400 700 600 L 810 600 Z" fill={c.accent} stroke={O} strokeWidth={6} />
		<rect x={250} y={135} width={580} height={22} rx={10} fill="#8A5A3A" stroke={O} strokeWidth={6} />
		{/* upper cabinets */}
		{[0, 1].map((s) => (
			<g key={s}>
				<rect x={s ? 860 : 0} y={150} width={220} height={330} rx={12} fill="#A7663E" stroke={O} strokeWidth={8} />
				<rect x={s ? 870 : 10} y={160} width={95} height={310} rx={8} fill="#B97446" />
				<rect x={s ? 975 : 115} y={160} width={95} height={310} rx={8} fill="#B97446" />
				<circle cx={s ? 955 : 95} cy={380} r={9} fill="#F1D9A8" />
				<circle cx={s ? 985 : 125} cy={380} r={9} fill="#F1D9A8" />
			</g>
		))}
		{/* tiles backsplash */}
		{Array.from({length: 4}).map((_, r) =>
			Array.from({length: 9}).map((__, k) => <rect key={`${r}${k}`} x={k * 122 - 10} y={600 + r * 62} width={116} height={56} rx={6} fill="#FBEBD3" opacity={0.75} />)
		)}
		{/* counter */}
		<rect x={0} y={850} width={1080} height={46} fill="#D9DEE6" stroke={O} strokeWidth={8} />
		<rect x={0} y={896} width={1080} height={300} fill="#B5713F" />
		{[0, 1, 2, 3].map((i) => (
			<g key={i}>
				<rect x={20 + i * 270} y={920} width={240} height={250} rx={10} fill="#C27E4A" stroke={O} strokeWidth={6} />
				<rect x={120 + i * 270} y={950} width={40} height={10} rx={5} fill="#F1D9A8" />
			</g>
		))}
		{/* stuff on counter */}
		<rect x={80} y={740} width={70} height={110} rx={12} fill="#FFFFFF" stroke={O} strokeWidth={6} />
		<rect x={80} y={780} width={70} height={36} fill="#4DA3FF" />
		<path d="M 860 850 Q 860 760 920 760 Q 980 760 980 850 Z" fill="#7BC96F" stroke={O} strokeWidth={6} />
		<rect x={640} y={770} width={60} height={80} rx={10} fill={c.accent2} stroke={O} strokeWidth={6} />
		{/* floor */}
		<rect y={1190} width={1080} height={730} fill="#E9DCC8" />
		{Array.from({length: 7}).map((_, r) =>
			Array.from({length: 7}).map((__, k) => ((r + k) % 2 ? <rect key={`${r}-${k}`} x={k * 160 - 20} y={1190 + r * 110} width={160} height={110} fill="#D4C0A3" /> : null))
		)}
		<rect y={1186} width={1080} height={10} fill={O} opacity={0.5} />
	</svg>
);

const KitchenFront: React.FC<{c: Colors}> = () => (
	<svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
		{/* dining table in the foreground */}
		<rect x={60} y={1150} width={50} height={330} fill="#7A4A2A" stroke={O} strokeWidth={8} />
		<rect x={970} y={1150} width={50} height={330} fill="#7A4A2A" stroke={O} strokeWidth={8} />
		<rect x={20} y={1080} width={1040} height={90} rx={18} fill="#9C6238" stroke={O} strokeWidth={10} />
		<rect x={40} y={1090} width={1000} height={24} rx={12} fill="#BC7C4B" />
		{/* tablecloth hanging down: hides the legs, so characters read as sitting */}
		<path d="M 10 1110 L 1070 1110 L 1060 1330 Q 980 1300 900 1330 Q 820 1300 740 1330 Q 660 1300 580 1330 Q 500 1300 420 1330 Q 340 1300 260 1330 Q 180 1300 100 1330 Q 50 1310 20 1330 Z" fill="#F4F1EA" stroke={O} strokeWidth={8} strokeLinejoin="round" />
		{Array.from({length: 9}).map((_, i) => (
			<rect key={i} x={40 + i * 118} y={1110} width={58} height={200} fill="#FF4D4D" opacity={0.18} />
		))}
	</svg>
);

// ---------- inside a blood vessel: a road for amino acids
const BloodBack: React.FC<{c: Colors}> = ({c}) => {
	const frame = useCurrentFrame();
	const cx = 540;
	const cy = 760;
	const rings = Array.from({length: 9}).map((_, i) => 9 - i);
	return (
		<svg viewBox="0 0 1080 1920" width={1080} height={1920}>
			<rect width={1080} height={1920} fill="#5E0A1C" />
			{rings.map((k) => {
				const t = ((k + (frame / 30) * 0.6) % 9) / 9; // moving towards the camera
				const s = Math.pow(t, 2.2);
				return <ellipse key={k} cx={cx} cy={cy} rx={60 + s * 1400} ry={60 + s * 1500} fill="none" stroke={k % 2 ? '#B3203F' : '#8E1632'} strokeWidth={10 + s * 90} opacity={0.9} />;
			})}
			<ellipse cx={cx} cy={cy} rx={120} ry={130} fill="#3A0612" />
			{/* veins on the wall */}
			{[0, 1, 2, 3, 4, 5].map((i) => {
				const a = (i / 6) * Math.PI * 2 + 0.3;
				return <path key={i} d={`M ${cx + Math.cos(a) * 150} ${cy + Math.sin(a) * 160} Q ${cx + Math.cos(a + 0.2) * 600} ${cy + Math.sin(a + 0.2) * 640} ${cx + Math.cos(a) * 1300} ${cy + Math.sin(a) * 1400}`} stroke="#D2405F" strokeWidth={8} fill="none" opacity={0.5} />;
			})}
			{/* red blood cells flying past */}
			{Array.from({length: 14}).map((_, i) => {
				const t = (((i * 0.37 + (frame / 30) * 0.35) % 1) + 1) % 1;
				const s = Math.pow(t, 2);
				const a = i * 2.4;
				const x = cx + Math.cos(a) * (80 + s * 900);
				const y = cy + Math.sin(a) * (80 + s * 1000);
				const r = 10 + s * 120;
				return (
					<g key={i} opacity={Math.min(1, t * 3)}>
						<ellipse cx={x} cy={y} rx={r} ry={r * 0.8} fill="#E2324F" stroke="#7A0F22" strokeWidth={2 + s * 8} />
						<ellipse cx={x} cy={y} rx={r * 0.5} ry={r * 0.35} fill="#B3203F" />
					</g>
				);
			})}
			<ellipse cx={cx} cy={cy} rx={500} ry={520} fill={c.accent2} opacity={0.05} />
		</svg>
	);
};

// ---------- construction site inside the muscle
const SiteBack: React.FC<{c: Colors}> = () => (
	<svg viewBox="0 0 1080 1920" width={1080} height={1920}>
		<rect width={1080} height={1920} fill="#7E1E33" />
		{/* existing muscle fibres as the walls of the site */}
		{Array.from({length: 6}).map((_, i) => {
			const y = 120 + i * 170;
			return (
				<g key={i}>
					<rect x={-60} y={y} width={1200} height={150} rx={75} fill="#D2405F" stroke="#5E0A1C" strokeWidth={8} />
					{Array.from({length: 24}).map((__, k) => (
						<line key={k} x1={k * 50} x2={k * 50} y1={y + 14} y2={y + 136} stroke="#B3203F" strokeWidth={6} />
					))}
					<rect x={-60} y={y + 16} width={1200} height={26} rx={13} fill="#FFFFFF" opacity={0.18} />
				</g>
			);
		})}
		{/* crane */}
		<g stroke={O} strokeWidth={8} fill="#FFC93C">
			<rect x={80} y={300} width={50} height={950} />
			<rect x={80} y={280} width={700} height={40} />
			<rect x={60} y={1230} width={90} height={30} />
		</g>
		{Array.from({length: 18}).map((_, i) => (
			<line key={i} x1={80} x2={130} y1={320 + i * 52} y2={346 + i * 52} stroke={O} strokeWidth={5} />
		))}
		<line x1={640} y1={320} x2={640} y2={520} stroke={O} strokeWidth={6} />
		<rect x={600} y={520} width={80} height={50} rx={8} fill="#E2324F" stroke={O} strokeWidth={6} />
		{/* ground */}
		<rect y={1250} width={1080} height={670} fill="#5E1426" />
		<rect y={1250} width={1080} height={16} fill="#3A0612" />
		{/* traffic cones */}
		{[220, 900].map((x) => (
			<g key={x}>
				<path d={`M ${x - 34} 1270 L ${x} 1150 L ${x + 34} 1270 Z`} fill="#FF8A1F" stroke={O} strokeWidth={6} strokeLinejoin="round" />
				<rect x={x - 22} y={1200} width={44} height={14} fill="#FFFFFF" />
				<rect x={x - 46} y={1262} width={92} height={14} rx={6} fill="#FF8A1F" stroke={O} strokeWidth={6} />
			</g>
		))}
	</svg>
);

// ---------- bedroom at night
const BedroomBack: React.FC<{c: Colors}> = ({c}) => {
	const frame = useCurrentFrame();
	return (
		<svg viewBox="0 0 1080 1920" width={1080} height={1920}>
			<defs>
				<linearGradient id="bWall" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor="#3B3C8F" />
					<stop offset="1" stopColor="#2A2A6A" />
				</linearGradient>
				<radialGradient id="lampG" cx="0.5" cy="0.5" r="0.5">
					<stop offset="0" stopColor="#FFD27A" stopOpacity="0.55" />
					<stop offset="1" stopColor="#FFD27A" stopOpacity="0" />
				</radialGradient>
			</defs>
			<rect width={1080} height={1920} fill="url(#bWall)" />
			{/* window with moon */}
			<rect x={560} y={180} width={400} height={420} rx={16} fill="#121540" stroke={O} strokeWidth={10} />
			{Array.from({length: 12}).map((_, i) => (
				<circle key={i} cx={590 + ((i * 97) % 360)} cy={210 + ((i * 53) % 360)} r={3 + (i % 3)} fill="#FFFFFF" opacity={0.5 + 0.5 * Math.sin(frame / 10 + i)} />
			))}
			<circle cx={840} cy={300} r={58} fill="#FFF3C4" />
			<circle cx={865} cy={285} r={52} fill="#121540" />
			<line x1={760} x2={760} y1={180} y2={600} stroke={O} strokeWidth={10} />
			{/* poster */}
			<rect x={120} y={260} width={260} height={330} rx={10} fill={c.accent} stroke={O} strokeWidth={8} transform="rotate(-3 250 425)" />
			<g transform="translate(250 425) rotate(-3)">
				<rect x={-80} y={-8} width={160} height={16} rx={6} fill="#FFFFFF" />
				<rect x={-100} y={-40} width={26} height={80} rx={8} fill="#FFFFFF" />
				<rect x={74} y={-40} width={26} height={80} rx={8} fill="#FFFFFF" />
			</g>
			{/* night stand + lamp */}
			<ellipse cx={940} cy={880} rx={260} ry={260} fill="url(#lampG)" />
			<rect x={860} y={960} width={190} height={240} rx={12} fill="#6B4A8A" stroke={O} strokeWidth={8} />
			<path d="M 900 960 L 920 880 L 990 880 L 1010 960 Z" fill="#FFD27A" stroke={O} strokeWidth={6} />
			{/* floor */}
			<rect y={1200} width={1080} height={720} fill="#4A3566" />
			{Array.from({length: 6}).map((_, i) => (
				<line key={i} x1={0} x2={1080} y1={1260 + i * 110} y2={1260 + i * 110} stroke="#3A2852" strokeWidth={6} />
			))}
		</svg>
	);
};

const BedroomFront: React.FC<{c: Colors}> = ({c}) => (
	<svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
		{/* blanket covering the sleeper, then bed frame */}
		<path d="M 330 845 Q 620 770 900 860 L 920 1150 L 300 1150 Z" fill={c.accent} stroke={O} strokeWidth={10} strokeLinejoin="round" />
		<path d="M 360 900 Q 620 840 880 910" stroke="#FFFFFF" strokeOpacity={0.35} strokeWidth={10} fill="none" />
		<rect x={60} y={1140} width={900} height={90} rx={16} fill="#8A5A3A" stroke={O} strokeWidth={10} />
		<rect x={60} y={860} width={50} height={380} rx={14} fill="#8A5A3A" stroke={O} strokeWidth={10} />
		<rect x={910} y={960} width={50} height={280} rx={14} fill="#8A5A3A" stroke={O} strokeWidth={10} />
	</svg>
);

const BedroomPillow: React.FC = () => (
	<svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
		<rect x={100} y={940} width={860} height={210} rx={30} fill="#F3EEFF" stroke={O} strokeWidth={10} />
		<ellipse cx={240} cy={930} rx={130} ry={60} fill="#FFFFFF" stroke={O} strokeWidth={8} />
	</svg>
);

// ---------- bright lab
const LabBack: React.FC<{c: Colors}> = ({c}) => {
	const frame = useCurrentFrame();
	const flask = (x: number, y: number, col: string, k: string) => (
		<g key={k} transform={`translate(${x} ${y})`}>
			<path d="M -14 -70 L 14 -70 L 14 -30 L 50 40 Q 56 56 40 56 L -40 56 Q -56 56 -50 40 L -14 -30 Z" fill="#FFFFFF" fillOpacity={0.7} stroke={O} strokeWidth={6} strokeLinejoin="round" />
			<path d="M -36 12 L 36 12 L 50 40 Q 56 56 40 56 L -40 56 Q -56 56 -50 40 Z" fill={col} />
			<circle cx={-8 + Math.sin(frame / 7 + x) * 6} cy={30 - ((frame * 1.5 + x) % 40)} r={5} fill="#FFFFFF" />
		</g>
	);
	return (
		<svg viewBox="0 0 1080 1920" width={1080} height={1920}>
			<defs>
				<linearGradient id="lWall" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor="#CFEAFF" />
					<stop offset="1" stopColor="#9FCDF2" />
				</linearGradient>
			</defs>
			<rect width={1080} height={1920} fill="url(#lWall)" />
			<rect x={60} y={170} width={560} height={380} rx={14} fill="#FFFFFF" stroke={O} strokeWidth={10} />
			<polyline points="110,490 200,440 290,460 380,370 470,390 560,260" fill="none" stroke={c.accent} strokeWidth={10} strokeLinecap="round" strokeLinejoin="round" />
			{[0, 1, 2].map((i) => (
				<line key={i} x1={110} x2={330 - i * 60} y1={230 + i * 40} y2={230 + i * 40} stroke="#9AA3C7" strokeWidth={10} strokeLinecap="round" />
			))}
			<rect x={700} y={330} width={360} height={14} fill={O} />
			<rect x={700} y={560} width={360} height={14} fill={O} />
			{flask(760, 270, '#46D7FF', 'a')}
			{flask(870, 270, c.accent, 'b')}
			{flask(980, 270, '#3DDC84', 'c')}
			{[760, 810, 860, 910, 960].map((x, i) => (
				<g key={x}>
					<rect x={x} y={460} width={26} height={100} rx={12} fill="#FFFFFF" fillOpacity={0.7} stroke={O} strokeWidth={5} />
					<rect x={x + 4} y={500 - i * 6} width={18} height={56 + i * 6} rx={8} fill={[c.accent, '#46D7FF', c.accent2, '#3DDC84', '#B07CFF'][i]} />
				</g>
			))}
			{/* bench */}
			<rect x={0} y={900} width={1080} height={44} fill="#E7ECF3" stroke={O} strokeWidth={8} />
			<rect x={0} y={944} width={1080} height={260} fill="#6E8AB8" />
			<rect x={700} y={680} width={300} height={210} rx={14} fill="#1B2440" stroke={O} strokeWidth={8} />
			{Array.from({length: 6}).map((_, i) => (
				<rect key={i} x={730 + i * 44} y={860 - (20 + ((i * 37 + Math.floor(frame / 8) * 13) % 130))} width={30} height={20 + ((i * 37 + Math.floor(frame / 8) * 13) % 130)} fill="#46D7FF" />
			))}
			<rect y={1200} width={1080} height={720} fill="#DDE3EC" />
			{Array.from({length: 8}).map((_, i) => (
				<line key={i} x1={i * 160} x2={i * 160 - 200} y1={1200} y2={1920} stroke="#C5CDD9" strokeWidth={6} />
			))}
		</svg>
	);
};

// ---------- original neon city (no real game art): skyline, neon signs, palms, wet street
const Palm: React.FC<{x: number; y: number; s?: number; flip?: boolean; dark?: string}> = ({x, y, s = 1, flip, dark = '#1A0E2E'}) => {
	const frame = useCurrentFrame();
	const sway = Math.sin(frame / 20 + x) * 3;
	return (
		<g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
			<path d="M 0 0 Q 30 -260 -10 -520" stroke={dark} strokeWidth={34} fill="none" strokeLinecap="round" />
			<g transform={`translate(-10 -520) rotate(${sway})`}>
				{[-160, -120, -70, -20, 30, 80, 130].map((a, i) => (
					<path key={i} d="M 0 0 Q 90 -60 210 10 Q 110 -20 0 0 Z" fill={dark} transform={`rotate(${a})`} />
				))}
				<circle cx={0} cy={0} r={22} fill={dark} />
			</g>
		</g>
	);
};

const Skyline: React.FC<{c: Colors; base: number; lit?: boolean}> = ({c, base, lit = true}) => {
	const frame = useCurrentFrame();
	const blds = [
		[0, 420, 170], [160, 560, 150], [300, 380, 200], [490, 640, 170], [650, 470, 150], [790, 590, 160], [940, 430, 160],
	];
	return (
		<g>
			{blds.map(([x, h, w], i) => (
				<g key={i}>
					<rect x={x} y={base - h} width={w} height={h} fill={i % 2 ? '#24123F' : '#2E1850'} />
					{lit
						? Array.from({length: Math.floor(h / 70)}).map((_, r) =>
								Array.from({length: Math.floor(w / 50)}).map((__, k) => {
									const on = (i * 7 + r * 3 + k * 5 + Math.floor(frame / 40)) % 5 !== 0;
									return on ? <rect key={`${r}-${k}`} x={x + 16 + k * 50} y={base - h + 24 + r * 70} width={24} height={34} fill={(r + k + i) % 4 ? '#FFD27A' : c.accent2} opacity={0.75} /> : null;
								}),
							)
						: null}
				</g>
			))}
		</g>
	);
};

const neon = (text: string, x: number, y: number, size: number, col: string, on = true, rot = 0) => (
	<text
		x={x}
		y={y}
		textAnchor="middle"
		fontFamily="Arial Black, Arial"
		fontWeight={900}
		fontSize={size}
		fill={on ? '#FFFFFF' : '#5A4A6A'}
		stroke={col}
		strokeWidth={on ? 6 : 3}
		paintOrder="stroke"
		transform={rot ? `rotate(${rot} ${x} ${y})` : undefined}
		style={{filter: on ? `drop-shadow(0 0 14px ${col}) drop-shadow(0 0 30px ${col})` : undefined}}
	>
		{text}
	</text>
);

const CityBack: React.FC<{c: Colors}> = ({c}) => {
	const frame = useCurrentFrame();
	const flick = Math.floor(frame / 3) % 23 !== 0;
	return (
		<svg viewBox="0 0 1080 1920" width={1080} height={1920}>
			<defs>
				<linearGradient id="cSky" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor="#140A30" />
					<stop offset="0.5" stopColor="#4A1A6E" />
					<stop offset="0.8" stopColor="#C2367E" />
					<stop offset="1" stopColor="#FF7A6B" />
				</linearGradient>
				<linearGradient id="cRoad" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor="#2A1E48" />
					<stop offset="1" stopColor="#120C24" />
				</linearGradient>
			</defs>
			<rect width={1080} height={1200} fill="url(#cSky)" />
			{Array.from({length: 26}).map((_, i) => (
				<circle key={i} cx={(i * 211) % 1080} cy={40 + ((i * 97) % 380)} r={2 + (i % 3)} fill="#FFFFFF" opacity={0.4 + 0.4 * Math.sin(frame / 9 + i)} />
			))}
			<circle cx={780} cy={330} r={90} fill="#FFE3F1" opacity={0.9} />
			<Skyline c={c} base={1150} />
			{/* neon signs (original names) */}
			<rect x={300} y={780} width={200} height={90} rx={12} fill="#1A0E2E" opacity={0.8} />
			{neon('MOTEL', 400, 845, 58, c.accent, flick)}
			<rect x={800} y={600} width={150} height={80} rx={12} fill="#1A0E2E" opacity={0.8} />
			{neon('24H', 875, 662, 56, c.accent2)}
			{/* sidewalk + street */}
			<rect y={1150} width={1080} height={110} fill="#3A2A5E" />
			<rect y={1150} width={1080} height={10} fill={c.accent} opacity={0.6} />
			<rect y={1260} width={1080} height={660} fill="url(#cRoad)" />
			{Array.from({length: 6}).map((_, i) => (
				<rect key={i} x={((i * 220 - frame * 6) % 1320) - 120} y={1560} width={120} height={16} rx={8} fill="#FFD23C" opacity={0.85} />
			))}
			{/* neon reflections on the wet road */}
			<rect x={330} y={1300} width={140} height={260} fill={c.accent} opacity={0.12} />
			<rect x={820} y={1300} width={110} height={260} fill={c.accent2} opacity={0.12} />
			<Palm x={70} y={1200} s={1.1} />
			<Palm x={1010} y={1210} s={0.95} flip />
		</svg>
	);
};

// ---------- game studio at night: desks, glowing monitors, city through the window
const StudioBack: React.FC<{c: Colors}> = ({c}) => {
	const frame = useCurrentFrame();
	const monitor = (x: number, y: number, k: number) => (
		<g key={k} transform={`translate(${x} ${y})`}>
			<rect x={-130} y={-180} width={260} height={170} rx={12} fill="#0E1226" stroke="#05060C" strokeWidth={8} />
			<rect x={-116} y={-166} width={232} height={142} rx={6} fill={k % 2 ? '#1D2B5A' : '#2A1650'} />
			{Array.from({length: 5}).map((_, i) => (
				<rect key={i} x={-100 + ((i * 47 + frame * 2 + k * 30) % 200)} y={-150 + i * 26} width={50 + ((i * 31) % 60)} height={14} rx={6} fill={i % 2 ? c.accent : c.accent2} opacity={0.85} />
			))}
			<rect x={-14} y={-10} width={28} height={40} fill="#05060C" />
			<rect x={-60} y={28} width={120} height={14} rx={6} fill="#05060C" />
		</g>
	);
	return (
		<svg viewBox="0 0 1080 1920" width={1080} height={1920}>
			<defs>
				<linearGradient id="sWall" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor="#23285A" />
					<stop offset="1" stopColor="#171A3E" />
				</linearGradient>
				<linearGradient id="sWin" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor="#1A0B36" />
					<stop offset="1" stopColor="#B13A86" />
				</linearGradient>
				<radialGradient id="sGlow" cx="0.5" cy="0.5" r="0.5">
					<stop offset="0" stopColor={c.accent2} stopOpacity="0.35" />
					<stop offset="1" stopColor={c.accent2} stopOpacity="0" />
				</radialGradient>
			</defs>
			<rect width={1080} height={1920} fill="url(#sWall)" />
			{/* big window to the city */}
			<rect x={60} y={150} width={960} height={560} rx={14} fill="url(#sWin)" stroke="#0B0B18" strokeWidth={12} />
			<svg x={66} y={156} width={948} height={548} viewBox="0 400 1080 620" preserveAspectRatio="xMidYMid slice">
				<Skyline c={c} base={1020} />
			</svg>
			{[380, 700].map((x) => (
				<rect key={x} x={x} y={150} width={12} height={560} fill="#0B0B18" />
			))}
			{/* posters */}
			<rect x={70} y={760} width={150} height={190} rx={8} fill={c.accent} stroke="#0B0B18" strokeWidth={8} transform="rotate(-4 145 855)" />
			<rect x={870} y={760} width={150} height={190} rx={8} fill={c.accent2} stroke="#0B0B18" strokeWidth={8} transform="rotate(3 945 855)" />
			<path d="M 130 820 L 170 850 L 130 880 Z" fill="#FFFFFF" transform="rotate(-4 145 855)" />
			{/* desk with monitors */}
			<ellipse cx={540} cy={1000} rx={520} ry={200} fill="url(#sGlow)" />
			{monitor(250, 1060, 0)}
			{monitor(830, 1060, 1)}
			<rect x={0} y={1090} width={1080} height={40} fill="#3A3F6E" stroke="#0B0B18" strokeWidth={8} />
			<rect y={1130} width={1080} height={80} fill="#262A52" />
			<rect y={1200} width={1080} height={720} fill="#14172F" />
			{Array.from({length: 7}).map((_, i) => (
				<line key={i} x1={i * 180} x2={i * 180 - 260} y1={1200} y2={1920} stroke="#1E2242" strokeWidth={6} />
			))}
		</svg>
	);
};

// ---------- sunset beach: striped sun, sea, palms, lifeguard hut
const BeachBack: React.FC<{c: Colors}> = ({c}) => {
	const frame = useCurrentFrame();
	return (
		<svg viewBox="0 0 1080 1920" width={1080} height={1920}>
			<defs>
				<linearGradient id="bSky" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor="#2A0F55" />
					<stop offset="0.45" stopColor="#B0307E" />
					<stop offset="0.8" stopColor="#FF7A55" />
					<stop offset="1" stopColor="#FFC15A" />
				</linearGradient>
				<linearGradient id="bSun" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor="#FFE66B" />
					<stop offset="1" stopColor="#FF4F8B" />
				</linearGradient>
			</defs>
			<rect width={1080} height={1000} fill="url(#bSky)" />
			<g>
				<circle cx={540} cy={760} r={260} fill="url(#bSun)" />
				{[0, 1, 2, 3, 4].map((i) => (
					<rect key={i} x={260} y={700 + i * 46 + i * i * 2} width={560} height={8 + i * 4} fill="#C2367E" />
				))}
			</g>
			{/* sea */}
			<rect y={960} width={1080} height={230} fill="#2C2F8A" />
			{Array.from({length: 9}).map((_, i) => (
				<rect key={i} x={((i * 150 + frame * (1 + (i % 3))) % 1240) - 120} y={985 + (i % 4) * 50} width={90 + (i % 3) * 40} height={8} rx={4} fill={i % 2 ? '#FFC15A' : c.accent2} opacity={0.7} />
			))}
			{/* sand */}
			<path d="M 0 1170 Q 540 1130 1080 1170 L 1080 1920 L 0 1920 Z" fill="#F4C27A" />
			<path d="M 0 1300 Q 540 1270 1080 1300 L 1080 1920 L 0 1920 Z" fill="#EAB36A" />
			{/* lifeguard hut */}
			<g transform="translate(860 1180)">
				<rect x={-10} y={-160} width={14} height={160} fill="#5A3A22" />
				<rect x={110} y={-160} width={14} height={160} fill="#5A3A22" />
				<rect x={-30} y={-290} width={180} height={130} rx={8} fill={c.accent2} stroke="#2A1A22" strokeWidth={8} />
				<path d="M -50 -290 L 57 -360 L 170 -290 Z" fill={c.accent} stroke="#2A1A22" strokeWidth={8} strokeLinejoin="round" />
				<rect x={20} y={-260} width={80} height={60} fill="#2A1A22" />
			</g>
			<Palm x={110} y={1260} s={1.15} dark="#2A1240" />
			<Palm x={300} y={1220} s={0.7} dark="#3A1850" />
		</svg>
	);
};

// ---------- outside the gym, early morning: facade with a flickering neon sign, glass door, sidewalk
const GymDoorBack: React.FC<{c: Colors}> = ({c}) => {
	const frame = useCurrentFrame();
	const flick = frame % 97 < 4 || (frame + 30) % 151 < 3 ? 0.35 : 1;
	const cloud = (x0: number, y: number, s: number, k: number) => {
		const x = ((x0 + frame * (0.4 + k * 0.15)) % 1400) - 200;
		return (
			<g key={k} transform={`translate(${x} ${y}) scale(${s})`} opacity={0.9}>
				<ellipse cx={0} cy={0} rx={90} ry={38} fill="#FFFFFF" />
				<ellipse cx={-60} cy={10} rx={60} ry={28} fill="#FFFFFF" />
				<ellipse cx={60} cy={8} rx={70} ry={30} fill="#FFFFFF" />
			</g>
		);
	};
	return (
		<svg viewBox="0 0 1080 1920" width={1080} height={1920}>
			<defs>
				<linearGradient id="gdSky" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor="#7FC8FF" />
					<stop offset="1" stopColor="#FFD9A8" />
				</linearGradient>
				<linearGradient id="gdGlass" x1="0" y1="0" x2="1" y2="1">
					<stop offset="0" stopColor="#9FD8FF" />
					<stop offset="0.5" stopColor="#3E6FA8" />
					<stop offset="1" stopColor="#24406E" />
				</linearGradient>
			</defs>
			<rect width={1080} height={1920} fill="url(#gdSky)" />
			<circle cx={880} cy={260} r={90} fill="#FFE38A" />
			{cloud(100, 220, 1, 0)}
			{cloud(700, 360, 0.7, 1)}
			{/* building */}
			<rect x={40} y={420} width={1000} height={800} fill="#3B3F5C" stroke="#14152A" strokeWidth={10} />
			{Array.from({length: 10}).map((_, i) => (
				<line key={i} x1={40} x2={1040} y1={470 + i * 75} y2={470 + i * 75} stroke="#33364F" strokeWidth={6} />
			))}
			{/* neon sign */}
			<rect x={250} y={470} width={580} height={170} rx={24} fill="#14152A" stroke={c.accent} strokeWidth={8} opacity={0.95} />
			<text x={540} y={600} textAnchor="middle" fontFamily="Impact, Anton, sans-serif" fontSize={130} fill={c.accent} opacity={flick} style={{filter: `drop-shadow(0 0 18px ${c.accent})`}}>
				GYM
			</text>
			{/* windows with silhouettes of machines */}
			{[110, 790].map((x, k) => (
				<g key={x}>
					<rect x={x} y={700} width={180} height={300} rx={8} fill="url(#gdGlass)" stroke="#14152A" strokeWidth={8} />
					<rect x={x + 30} y={890} width={120} height={14} rx={6} fill="#14152A" opacity={0.6} />
					<circle cx={x + 40} cy={897} r={30} fill="none" stroke="#14152A" strokeWidth={10} opacity={0.6} />
					<circle cx={x + 140} cy={897} r={30} fill="none" stroke="#14152A" strokeWidth={10} opacity={0.6} />
					<line x1={x} x2={x + 180} y1={700 + ((frame * 3 + k * 90) % 300)} y2={700 + ((frame * 3 + k * 90) % 300) - 60} stroke="#FFFFFF" strokeWidth={10} opacity={0.25} />
				</g>
			))}
			{/* glass door */}
			<rect x={390} y={720} width={300} height={500} rx={6} fill="url(#gdGlass)" stroke="#14152A" strokeWidth={10} />
			<line x1={540} x2={540} y1={720} y2={1220} stroke="#14152A" strokeWidth={8} />
			<rect x={505} y={930} width={14} height={90} rx={6} fill="#D9DDF0" />
			<rect x={561} y={930} width={14} height={90} rx={6} fill="#D9DDF0" />
			<rect x={430} y={760} width={220} height={60} rx={10} fill="#FFFFFF" />
			<text x={540} y={802} textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight={900} fontSize={34} fill="#14152A">
				06:00 – 23:00
			</text>
			{/* sidewalk */}
			<rect y={1200} width={1080} height={720} fill="#B9B4C9" />
			{Array.from({length: 7}).map((_, i) => (
				<line key={i} x1={i * 180} x2={i * 180 - 240} y1={1200} y2={1920} stroke="#A29DB4" strokeWidth={6} />
			))}
			<rect y={1196} width={1080} height={14} fill="#8E89A3" />
			{/* plants */}
			{[80, 1000].map((x) => (
				<g key={x}>
					<rect x={x - 50} y={1110} width={100} height={100} rx={10} fill="#6B4A3A" stroke="#14152A" strokeWidth={8} />
					<circle cx={x} cy={1080} r={70} fill="#3FAE6A" stroke="#14152A" strokeWidth={8} />
				</g>
			))}
		</svg>
	);
};

// ---------- sunny park with an outdoor workout area: trees, pull-up bars, bench, birds
const ParkBack: React.FC<{c: Colors}> = ({c}) => {
	const frame = useCurrentFrame();
	const bird = (x0: number, y0: number, k: number) => {
		const x = ((x0 + frame * 2.2) % 1300) - 100;
		const y = y0 + Math.sin(frame / 9 + k) * 12;
		const w = Math.sin(frame / 3 + k) * 14;
		return <path key={k} d={`M ${x - 26} ${y - w} Q ${x - 12} ${y - 14} ${x} ${y} Q ${x + 12} ${y - 14} ${x + 26} ${y - w}`} stroke="#2A2340" strokeWidth={6} fill="none" strokeLinecap="round" />;
	};
	const tree = (x: number, s: number, k: number) => {
		const sway = Math.sin(frame / 25 + k) * 4;
		return (
			<g key={k} transform={`translate(${x} 1200) scale(${s})`}>
				<rect x={-26} y={-320} width={52} height={320} rx={14} fill="#7A5236" stroke="#1E1830" strokeWidth={8} />
				<g transform={`rotate(${sway} 0 -320)`}>
					<circle cx={0} cy={-420} r={150} fill="#3FAE6A" stroke="#1E1830" strokeWidth={8} />
					<circle cx={-110} cy={-350} r={100} fill="#4CC27A" stroke="#1E1830" strokeWidth={8} />
					<circle cx={110} cy={-350} r={100} fill="#36A060" stroke="#1E1830" strokeWidth={8} />
				</g>
			</g>
		);
	};
	return (
		<svg viewBox="0 0 1080 1920" width={1080} height={1920}>
			<defs>
				<linearGradient id="pkSky" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor="#5DB8FF" />
					<stop offset="1" stopColor="#CDEBFF" />
				</linearGradient>
			</defs>
			<rect width={1080} height={1920} fill="url(#pkSky)" />
			<circle cx={200} cy={300} r={100} fill="#FFE070" />
			<circle cx={200} cy={300} r={130 + Math.sin(frame / 10) * 8} fill="#FFE070" opacity={0.25} />
			{bird(300, 420, 0)}
			{bird(700, 360, 1)}
			{bird(1000, 470, 2)}
			{/* far hills */}
			<path d="M 0 900 Q 270 760 540 880 T 1080 860 L 1080 1210 L 0 1210 Z" fill="#8ED39A" />
			{tree(120, 0.9, 0)}
			{tree(960, 1.0, 1)}
			{/* pull-up bars */}
			<g stroke="#1E1830" strokeWidth={8}>
				<rect x={360} y={760} width={22} height={440} fill={c.accent2} />
				<rect x={700} y={760} width={22} height={440} fill={c.accent2} />
				<rect x={360} y={750} width={362} height={22} rx={10} fill="#D9DDF0" />
			</g>
			{/* grass and path */}
			<rect y={1200} width={1080} height={720} fill="#5CC26E" />
			<path d="M 300 1920 Q 460 1500 520 1200 L 620 1200 Q 640 1500 820 1920 Z" fill="#E8D3A2" />
			{Array.from({length: 22}).map((_, i) => {
				const x = (i * 149) % 1080;
				const y = 1260 + ((i * 97) % 600);
				return <path key={i} d={`M ${x} ${y} l 8 -26 l 8 26`} stroke="#3E9E52" strokeWidth={6} fill="none" strokeLinecap="round" />;
			})}
			{/* bench */}
			<g stroke="#1E1830" strokeWidth={8}>
				<rect x={820} y={1120} width={200} height={26} rx={8} fill="#B77A4A" />
				<rect x={835} y={1146} width={18} height={60} fill="#555A78" />
				<rect x={985} y={1146} width={18} height={60} fill="#555A78" />
			</g>
		</svg>
	);
};

// ---------- tropical keys, sunny morning: turquoise sea, small islands, long bridge, wooden fishing dock (27/11/2026)
const DockBack: React.FC<{c: Colors}> = ({c}) => {
	const frame = useCurrentFrame();
	const gull = (k: number) => {
		const x = ((k * 420 + frame * (1.6 + k * 0.4)) % 1400) - 160;
		const y = 330 + k * 90 + Math.sin((frame + k * 20) / 9) * 12;
		const w = Math.sin((frame + k * 7) / 4) * 10;
		return <path key={k} d={`M ${x - 26} ${y - w} Q ${x - 12} ${y - 14} ${x} ${y} Q ${x + 12} ${y - 14} ${x + 26} ${y - w}`} fill="none" stroke={O} strokeWidth={5} strokeLinecap="round" />;
	};
	return (
		<svg viewBox="0 0 1080 1920" width={1080} height={1920}>
			<defs>
				<linearGradient id="dkSky" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor="#3FA9F5" />
					<stop offset="0.7" stopColor="#9EE0FF" />
					<stop offset="1" stopColor="#FFE7B0" />
				</linearGradient>
				<linearGradient id="dkSea" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor="#1FB6C9" />
					<stop offset="1" stopColor="#0E7FA6" />
				</linearGradient>
			</defs>
			<rect width={1080} height={900} fill="url(#dkSky)" />
			<circle cx={860} cy={250} r={95} fill="#FFE66B" />
			<circle cx={860} cy={250} r={130} fill="#FFE66B" opacity={0.25} />
			{[0, 1, 2].map(gull)}
			{/* sea and little islands on the horizon */}
			<rect y={860} width={1080} height={420} fill="url(#dkSea)" />
			<ellipse cx={160} cy={870} rx={150} ry={26} fill="#3E9A5A" />
			<ellipse cx={720} cy={872} rx={110} ry={20} fill="#4AAE66" />
			{/* long low bridge crossing the sea (generic) */}
			<rect x={0} y={815} width={1080} height={16} fill="#E9E2D0" stroke={O} strokeWidth={4} />
			{Array.from({length: 13}).map((_, i) => (
				<rect key={i} x={30 + i * 85} y={831} width={12} height={36} fill="#CFC6B0" stroke={O} strokeWidth={3} />
			))}
			{/* moving glints on the water */}
			{Array.from({length: 10}).map((_, i) => (
				<rect key={i} x={((i * 130 + frame * (0.8 + (i % 3) * 0.5)) % 1240) - 120} y={920 + (i % 5) * 60} width={70 + (i % 3) * 30} height={7} rx={4} fill="#FFFFFF" opacity={0.55} />
			))}
			{/* bait shack on the right */}
			<g transform="translate(830 1180)">
				<rect x={-10} y={-250} width={220} height={250} fill={c.accent2} stroke={O} strokeWidth={8} />
				<path d="M -40 -250 L 100 -330 L 240 -250 Z" fill="#E85A4F" stroke={O} strokeWidth={8} strokeLinejoin="round" />
				<rect x={30} y={-200} width={90} height={70} fill="#2A1A22" />
				<rect x={15} y={-120} width={150} height={40} rx={6} fill="#FFFFFF" stroke={O} strokeWidth={5} />
				<path d="M 40 -100 L 140 -100" stroke="#1FB6C9" strokeWidth={10} strokeLinecap="round" />
			</g>
			{/* wooden dock (characters stand on y≈1250) */}
			<rect y={1180} width={1080} height={120} fill="#B9814E" stroke={O} strokeWidth={6} />
			{Array.from({length: 12}).map((_, i) => (
				<rect key={i} x={i * 95} y={1180} width={6} height={120} fill="#8C5A32" />
			))}
			{Array.from({length: 7}).map((_, i) => (
				<rect key={i} x={40 + i * 170} y={1300} width={26} height={130} fill="#7A4A28" stroke={O} strokeWidth={4} />
			))}
			<rect y={1300} width={1080} height={620} fill="#0E7FA6" opacity={0.9} />
			{Array.from({length: 8}).map((_, i) => (
				<rect key={i} x={((i * 160 + frame * 1.2) % 1240) - 120} y={1460 + (i % 4) * 90} width={110} height={8} rx={4} fill="#FFFFFF" opacity={0.35} />
			))}
			<Palm x={90} y={1190} s={0.95} dark="#1E5A3A" />
		</svg>
	);
};

// ---------- gas station at dusk: canopy, pumps, convenience store, price sign (02/12/2026, original)
const GasBack: React.FC<{c: Colors}> = ({c}) => {
	const frame = useCurrentFrame();
	const pulse = 0.75 + Math.sin(frame / 7) * 0.25;
	const pump = (x: number, col: string) => (
		<g transform={`translate(${x} 1250)`} key={x}>
			<rect x={-55} y={-230} width={110} height={230} rx={10} fill={col} stroke={O} strokeWidth={7} />
			<rect x={-35} y={-205} width={70} height={55} rx={6} fill="#CFF7E8" stroke={O} strokeWidth={5} />
			<rect x={-35} y={-130} width={70} height={14} fill="#FFFFFF" opacity={0.7} />
			<path d="M 55 -170 q 40 10 36 70 l 0 60" fill="none" stroke={O} strokeWidth={9} strokeLinecap="round" />
		</g>
	);
	return (
		<svg viewBox="0 0 1080 1920" width={1080} height={1920}>
			<defs>
				<linearGradient id="gsSky" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor="#2B2A6B" />
					<stop offset="0.6" stopColor="#D1568B" />
					<stop offset="1" stopColor="#FFB26B" />
				</linearGradient>
			</defs>
			<rect width={1080} height={1250} fill="url(#gsSky)" />
			<circle cx={220} cy={760} r={90} fill="#FFD27A" opacity={0.9} />
			{/* far hills and palms */}
			<path d="M 0 930 Q 300 800 600 910 T 1080 880 L 1080 1100 L 0 1100 Z" fill="#3B2F6E" />
			<Palm x={960} y={1120} s={0.9} dark="#1E3A4A" />
			{/* store */}
			<g transform="translate(600 1180)">
				<rect x={0} y={-330} width={420} height={330} fill="#F4EFE2" stroke={O} strokeWidth={8} />
				<rect x={30} y={-270} width={250} height={150} fill="#7FD6E8" stroke={O} strokeWidth={6} />
				<rect x={310} y={-270} width={80} height={270} fill="#7FD6E8" stroke={O} strokeWidth={6} />
				<rect x={0} y={-350} width={420} height={44} fill={c.accent2} stroke={O} strokeWidth={8} />
				<text x={210} y={-318} textAnchor="middle" fontSize={34} fontWeight={900} fill="#FFFFFF" fontFamily="sans-serif">24 H</text>
			</g>
			{/* canopy */}
			<rect x={30} y={720} width={520} height={46} fill="#FFFFFF" stroke={O} strokeWidth={8} />
			<rect x={30} y={766} width={520} height={16} fill={c.accent} stroke={O} strokeWidth={5} />
			<rect x={90} y={782} width={26} height={420} fill="#D9DDF0" stroke={O} strokeWidth={6} />
			<rect x={470} y={782} width={26} height={420} fill="#D9DDF0" stroke={O} strokeWidth={6} />
			{/* price sign */}
			<g transform="translate(900 640)">
				<rect x={-12} y={0} width={24} height={500} fill="#555A78" stroke={O} strokeWidth={6} />
				<rect x={-90} y={-170} width={180} height={190} rx={14} fill="#1E1830" stroke={O} strokeWidth={8} />
				<text x={0} y={-100} textAnchor="middle" fontSize={44} fontWeight={900} fill="#FFE066" opacity={pulse} fontFamily="sans-serif">GAS</text>
				<text x={0} y={-30} textAnchor="middle" fontSize={56} fontWeight={900} fill="#7CF29B" opacity={pulse} fontFamily="sans-serif">3.99</text>
			</g>
			{pump(230, c.accent)}
			{pump(390, c.accent2)}
			{/* asphalt */}
			<rect y={1250} width={1080} height={670} fill="#3A3A52" />
			<rect y={1250} width={1080} height={14} fill="#FFFFFF" opacity={0.5} />
			{Array.from({length: 6}).map((_, i) => (
				<rect key={i} x={40 + i * 190} y={1560} width={110} height={12} rx={6} fill="#FFE066" opacity={0.8} />
			))}
		</svg>
	);
};

// ---------- car showroom (03/12/2026): sunny street, glass showroom with a blue sports coupe inside,
// flags, glass reflections that sweep, palm and sidewalk. Original art (generic coupe, no real brand).
const Coupe: React.FC<{x: number; y: number; s?: number; col?: string}> = ({x, y, s = 1, col = '#2F7BFF'}) => (
	<g transform={`translate(${x} ${y}) scale(${s})`}>
		<ellipse cx={0} cy={6} rx={250} ry={18} fill="#000" opacity={0.18} />
		<path d="M -240 -20 Q -238 -70 -190 -82 L -90 -96 Q -40 -150 40 -152 Q 110 -150 160 -100 L 215 -88 Q 248 -78 246 -30 L 244 -10 L -240 -10 Z" fill={col} stroke={O} strokeWidth={8} strokeLinejoin="round" />
		<path d="M -70 -98 Q -30 -140 35 -140 Q 95 -138 135 -100 Z" fill="#BFEAF5" stroke={O} strokeWidth={6} strokeLinejoin="round" />
		<path d="M 30 -140 L 22 -98" stroke={O} strokeWidth={6} />
		<path d="M -230 -50 L 236 -50" stroke="#FFFFFF" strokeWidth={10} opacity={0.85} />
		<rect x={208} y={-70} width={30} height={14} rx={5} fill="#FFF3B0" stroke={O} strokeWidth={4} />
		<rect x={-238} y={-66} width={22} height={14} rx={5} fill="#FF5A5A" stroke={O} strokeWidth={4} />
		{[-150, 150].map((wx) => (
			<g key={wx}>
				<circle cx={wx} cy={-10} r={44} fill="#26232F" stroke={O} strokeWidth={7} />
				<circle cx={wx} cy={-10} r={20} fill="#C9CEDF" stroke={O} strokeWidth={4} />
			</g>
		))}
	</g>
);

const ShowroomBack: React.FC<{c: Colors}> = ({c}) => {
	const frame = useCurrentFrame();
	const sweep = ((frame * 6) % 1400) - 300;
	const wave = Math.sin(frame / 6) * 8;
	return (
		<svg viewBox="0 0 1080 1920" width={1080} height={1920}>
			<defs>
				<linearGradient id="srSky" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor="#5CC8FF" />
					<stop offset="1" stopColor="#CFF1FF" />
				</linearGradient>
				<clipPath id="srGlass">
					<rect x={90} y={720} width={900} height={500} />
				</clipPath>
			</defs>
			<rect width={1080} height={1250} fill="url(#srSky)" />
			<circle cx={880} cy={260} r={80} fill="#FFE27A" opacity={0.95} />
			<Palm x={60} y={1150} s={1.0} dark="#1E5A4A" />
			{/* building */}
			<rect x={60} y={560} width={960} height={690} fill="#F4EFE2" stroke={O} strokeWidth={8} />
			<rect x={60} y={560} width={960} height={110} fill={c.accent} stroke={O} strokeWidth={8} />
			<text x={540} y={636} textAnchor="middle" fontSize={64} fontWeight={900} fill="#FFFFFF" fontFamily="sans-serif" letterSpacing={6}>AUTOS</text>
			{/* showroom glass with interior */}
			<rect x={90} y={720} width={900} height={500} fill="#E6F6FA" stroke={O} strokeWidth={7} />
			<rect x={90} y={1130} width={900} height={90} fill="#D9DDF0" />
			{[0, 1, 2, 3, 4, 5].map((i) => (
				<rect key={i} x={110 + i * 150} y={1140} width={130} height={70} fill="#FFFFFF" opacity={0.35} />
			))}
			<Coupe x={540} y={1150} s={1.05} />
			<g clipPath="url(#srGlass)">
				<path d={`M ${sweep} 720 l 120 0 l -240 500 l -120 0 Z`} fill="#FFFFFF" opacity={0.35} />
				<path d={`M ${sweep + 200} 720 l 40 0 l -240 500 l -40 0 Z`} fill="#FFFFFF" opacity={0.3} />
			</g>
			<rect x={530} y={720} width={14} height={500} fill="#C9CEDF" stroke={O} strokeWidth={4} />
			<rect x={90} y={720} width={900} height={500} fill="none" stroke={O} strokeWidth={9} />
			{/* flags */}
			{[180, 900].map((fx, i) => (
				<g key={fx}>
					<rect x={fx - 6} y={760} width={12} height={490} fill="#9AA0B8" stroke={O} strokeWidth={4} transform={`translate(${fx > 500 ? 70 : -120} 0)`} />
					<path d={`M ${fx + (fx > 500 ? 76 : -114)} 770 q 50 ${wave} 100 0 l 0 70 q -50 ${-wave} -100 0 Z`} fill={i ? c.accent2 : c.accent} stroke={O} strokeWidth={5} />
				</g>
			))}
			{/* sidewalk + street */}
			<rect y={1250} width={1080} height={120} fill="#CFC8B8" />
			<rect y={1250} width={1080} height={12} fill="#FFFFFF" opacity={0.5} />
			<rect y={1370} width={1080} height={550} fill="#3A3A52" />
			{Array.from({length: 6}).map((_, i) => (
				<rect key={i} x={40 + i * 190} y={1640} width={110} height={12} rx={6} fill="#FFE066" opacity={0.8} />
			))}
		</svg>
	);
};

// =====================================================================================================
// Gym upgrade (02/12/2026): three layered environments (back = far wall, mid = furniture behind the
// actors, front = blurred foreground props in the bottom corners + light haze), one light source each.
// Keep actors between x 200 and 880 (make.py checks it) so the corner foreground never covers them.
// =====================================================================================================

const seeded = (i: number) => {
	const v = Math.sin(i * 91.7 + 13.3) * 47453.13;
	return v - Math.floor(v);
};

/** blurred, slightly darker foreground layer */
const Foreground: React.FC<{blur?: number; children: React.ReactNode}> = ({blur = 7, children}) => (
	<div style={{position: 'absolute', inset: 0, filter: `blur(${blur}px)`}}>
		<svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
			{children}
		</svg>
	</div>
);

const Hex: React.FC<{x: number; y: number; s: number; col: string; ring: string}> = ({x, y, s, col, ring}) => (
	<g transform={`translate(${x} ${y}) scale(${s})`}>
		<rect x={-34} y={-6} width={68} height={12} rx={5} fill="#C9CEDF" stroke={O} strokeWidth={4} />
		{[-1, 1].map((k) => (
			<g key={k}>
				<path d={`M ${k * 30} -26 L ${k * 48} -26 L ${k * 56} 0 L ${k * 48} 26 L ${k * 30} 26 L ${k * 22} 0 Z`} fill={col} stroke={O} strokeWidth={5} strokeLinejoin="round" />
				<path d={`M ${k * 32} -20 L ${k * 46} -20`} stroke="#FFFFFF" strokeWidth={4} opacity={0.25} strokeLinecap="round" />
				<rect x={k > 0 ? 22 : -26} y={-26} width={4} height={52} fill={ring} />
			</g>
		))}
	</g>
);

// ---------- free-weights zone: pendant lamps, mirror wall with reflections, dumbbell rack, plate tree, rubber floor
const GymWeightsBack: React.FC<{c: Colors}> = ({c}) => {
	const frame = useCurrentFrame();
	const lamps = [190, 540, 890];
	const gloss = ((frame * 1.3) % 1700) - 400;
	const bumper = ['#E8453C', '#3C7BE8', '#F2C230', '#2FA866'];
	return (
		<svg viewBox="0 0 1080 1920" width={1080} height={1920}>
			<defs>
				<linearGradient id="gwWall" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor="#2A2F4A" />
					<stop offset="1" stopColor="#3D4466" />
				</linearGradient>
				<linearGradient id="gwMirror" x1="0" y1="0" x2="0.3" y2="1">
					<stop offset="0" stopColor="#9DB9D9" />
					<stop offset="0.6" stopColor="#5D7CA3" />
					<stop offset="1" stopColor="#3E5578" />
				</linearGradient>
				<linearGradient id="gwCone" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor="#FFF1C9" stopOpacity="0.45" />
					<stop offset="1" stopColor="#FFF1C9" stopOpacity="0" />
				</linearGradient>
				<radialGradient id="gwGlow" cx="0.5" cy="0.5" r="0.5">
					<stop offset="0" stopColor="#FFE7A8" stopOpacity="0.9" />
					<stop offset="1" stopColor="#FFE7A8" stopOpacity="0" />
				</radialGradient>
				<linearGradient id="gwFloor" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor="#2E313E" />
					<stop offset="1" stopColor="#1B1D26" />
				</linearGradient>
				<clipPath id="gwMirrorClip">
					<rect x={80} y={330} width={920} height={780} rx={8} />
				</clipPath>
			</defs>
			<rect width={1080} height={1920} fill="url(#gwWall)" />
			{/* ceiling + acoustic panels */}
			<rect width={1080} height={150} fill="#1A1D30" />
			{Array.from({length: 9}).map((_, i) => (
				<rect key={i} x={i * 122} y={0} width={110} height={140} fill="#22263C" />
			))}
			<rect x={0} y={150} width={1080} height={14} fill={c.accent} opacity={0.7} />
			<rect x={0} y={250} width={1080} height={8} fill={c.accent} opacity={0.25} />
			{/* mirror wall with a reflected room inside */}
			<rect x={70} y={320} width={940} height={800} rx={12} fill="#14162A" />
			<rect x={80} y={330} width={920} height={780} rx={8} fill="url(#gwMirror)" />
			<g clipPath="url(#gwMirrorClip)">
				<rect x={80} y={930} width={920} height={180} fill="#2C3550" opacity={0.65} />
				{Array.from({length: 8}).map((_, i) => (
					<line key={i} x1={540} y1={900} x2={80 + i * 135} y2={1110} stroke="#22293F" strokeWidth={4} opacity={0.6} />
				))}
				{lamps.map((x) => (
					<g key={x} opacity={0.5}>
						<circle cx={1080 - x} cy={420} r={50} fill="url(#gwGlow)" />
						<rect x={1080 - x - 30} y={380} width={60} height={30} rx={8} fill="#1A1D30" />
					</g>
				))}
				{/* reflected rack silhouette (mirrored) */}
				<g opacity={0.35} transform="translate(1080 0) scale(-1 1)">
					<rect x={560} y={880} width={460} height={12} fill="#1A1D30" />
					{Array.from({length: 6}).map((_, i) => (
						<rect key={i} x={590 + i * 72} y={850} width={54} height={30} rx={8} fill="#1A1D30" />
					))}
				</g>
				{/* moving glossy streaks */}
				<path d={`M ${gloss} 330 L ${gloss + 120} 330 L ${gloss - 280} 1110 L ${gloss - 400} 1110 Z`} fill="#FFFFFF" opacity={0.12} />
				<path d={`M ${gloss + 190} 330 L ${gloss + 230} 330 L ${gloss - 170} 1110 L ${gloss - 210} 1110 Z`} fill="#FFFFFF" opacity={0.1} />
			</g>
			{[330, 650].map((x) => (
				<rect key={x} x={x + 80} y={330} width={6} height={780} fill="#14162A" opacity={0.6} />
			))}
			{/* pendant lamps and light cones (one warm light source) */}
			{lamps.map((x, i) => {
				const pulse = 0.85 + 0.15 * Math.sin(frame / 30 + i);
				return (
					<g key={x}>
						<path d={`M ${x - 40} 236 L ${x + 40} 236 L ${x + 260} 1250 L ${x - 260} 1250 Z`} fill="url(#gwCone)" opacity={0.55 * pulse} />
						<line x1={x} x2={x} y1={150} y2={200} stroke="#0E0F1A" strokeWidth={6} />
						<path d={`M ${x - 50} 238 L ${x - 30} 200 L ${x + 30} 200 L ${x + 50} 238 Z`} fill="#11131F" stroke={O} strokeWidth={5} />
						<ellipse cx={x} cy={240} rx={44} ry={10} fill="#FFF1C9" />
						<circle cx={x} cy={250} r={90} fill="url(#gwGlow)" opacity={0.5 * pulse} />
					</g>
				);
			})}
			{/* plate tree (left) */}
			<g>
				<rect x={150} y={880} width={22} height={330} fill="#555A78" stroke={O} strokeWidth={6} />
				<rect x={100} y={1196} width={122} height={20} rx={6} fill="#3A3F5C" stroke={O} strokeWidth={6} />
				{[
					[110, 960, 70, 0],
					[212, 960, 70, 1],
					[110, 1100, 92, 2],
					[212, 1100, 92, 3],
				].map(([x, y, r, i]) => (
					<g key={i}>
						<circle cx={x} cy={y} r={r} fill={bumper[i]} stroke={O} strokeWidth={7} />
						<circle cx={x} cy={y} r={r * 0.72} fill="none" stroke="#000000" strokeOpacity={0.22} strokeWidth={6} />
						<circle cx={x} cy={y} r={r * 0.22} fill="#C9CEDF" stroke={O} strokeWidth={5} />
						<path d={`M ${x - r * 0.6} ${y - r * 0.55} A ${r * 0.82} ${r * 0.82} 0 0 1 ${x + r * 0.2} ${y - r * 0.8}`} stroke="#FFFFFF" strokeOpacity={0.35} strokeWidth={8} fill="none" strokeLinecap="round" />
					</g>
				))}
			</g>
			{/* two-tier dumbbell rack (right) */}
			<g>
				<path d="M 560 1010 L 1050 1010 L 1050 1030 L 560 1030 Z" fill="#4A506E" stroke={O} strokeWidth={6} />
				<path d="M 540 1120 L 1060 1120 L 1060 1140 L 540 1140 Z" fill="#4A506E" stroke={O} strokeWidth={6} />
				{[575, 1035].map((x) => (
					<rect key={x} x={x - 10} y={1010} width={20} height={200} fill="#3A3F5C" stroke={O} strokeWidth={6} />
				))}
				{Array.from({length: 5}).map((_, i) => (
					<Hex key={`u${i}`} x={630 + i * 96} y={988 - i} s={0.62 + i * 0.05} col="#262A3D" ring={c.accent} />
				))}
				{Array.from({length: 4}).map((_, i) => (
					<Hex key={`l${i}`} x={640 + i * 118} y={1094 - i * 2} s={0.82 + i * 0.07} col="#262A3D" ring={i % 2 ? '#E8453C' : c.accent} />
				))}
			</g>
			{/* rubber floor: perspective seams + speckle texture + lamp reflections */}
			<rect y={1200} width={1080} height={720} fill="url(#gwFloor)" />
			{Array.from({length: 11}).map((_, i) => (
				<line key={i} x1={540 + (i - 5) * 70} y1={1200} x2={540 + (i - 5) * 330} y2={1920} stroke="#15161E" strokeWidth={5} />
			))}
			{[1270, 1370, 1510, 1700].map((y) => (
				<line key={y} x1={0} x2={1080} y1={y} y2={y} stroke="#15161E" strokeWidth={5} />
			))}
			{Array.from({length: 220}).map((_, i) => (
				<circle key={i} cx={seeded(i) * 1080} cy={1205 + seeded(i + 500) * 715} r={1.5 + seeded(i + 900) * 2.5} fill={i % 9 ? '#43475A' : c.accent} opacity={i % 9 ? 0.6 : 0.35} />
			))}
			{lamps.map((x) => (
				<ellipse key={x} cx={x} cy={1300} rx={180} ry={34} fill="#FFE7A8" opacity={0.08} />
			))}
			<rect y={1196} width={1080} height={10} fill="#0E0F1A" />
		</svg>
	);
};

const GymWeightsFront: React.FC<{c: Colors}> = ({c}) => (
	<>
		<Foreground blur={7}>
			{/* a dumbbell lying in the foreground (bottom-left) and a bumper plate (bottom-right) */}
			<g transform="translate(110 1760) rotate(-12)">
				<Hex x={0} y={0} s={3.1} col="#1E2131" ring={c.accent} />
			</g>
			<circle cx={1010} cy={1720} r={190} fill="#E8453C" stroke={O} strokeWidth={14} />
			<circle cx={1010} cy={1720} r={46} fill="#C9CEDF" stroke={O} strokeWidth={10} />
		</Foreground>
		<svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
			<defs>
				<radialGradient id="gwHaze" cx="0.5" cy="0.12" r="0.8">
					<stop offset="0" stopColor="#FFE7A8" stopOpacity="0.12" />
					<stop offset="1" stopColor="#FFE7A8" stopOpacity="0" />
				</radialGradient>
			</defs>
			<rect width={1080} height={1920} fill="url(#gwHaze)" />
		</svg>
	</>
);

// ---------- meal-prep kitchen: natural light from the window, digital scale, tuppers, pan with steam, air fryer
const GymKitchenBack: React.FC<{c: Colors}> = ({c}) => {
	const frame = useCurrentFrame();
	const grams = 148 + Math.round(Math.sin(frame / 18) * 2);
	const secs = Math.max(0, 720 - Math.floor(frame / 30));
	const timer = `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`;
	const tupper = (x: number, y: number, k: number) => (
		<g key={k} transform={`translate(${x} ${y})`}>
			<rect x={-80} y={-52} width={160} height={58} rx={12} fill="#FFFFFF" fillOpacity={0.55} stroke={O} strokeWidth={5} />
			<rect x={-72} y={-44} width={70} height={42} rx={8} fill="#FAF6EC" />
			{Array.from({length: 6}).map((_, i) => (
				<circle key={i} cx={-64 + (i % 3) * 22} cy={-34 + Math.floor(i / 3) * 18} r={6} fill="#EDE4CF" />
			))}
			<rect x={4} y={-44} width={34} height={42} rx={8} fill="#D79A55" />
			<g>
				{[0, 1, 2].map((i) => (
					<circle key={i} cx={52 + (i % 2) * 10} cy={-34 + i * 12} r={9} fill="#3FAE6A" stroke="#2A7A48" strokeWidth={2} />
				))}
			</g>
			<rect x={-84} y={-62} width={168} height={14} rx={6} fill={k % 2 ? c.accent : '#4DA3FF'} stroke={O} strokeWidth={5} />
		</g>
	);
	return (
		<svg viewBox="0 0 1080 1920" width={1080} height={1920}>
			<defs>
				<linearGradient id="gkWall" x1="0" y1="0" x2="1" y2="0.4">
					<stop offset="0" stopColor="#FBF5E9" />
					<stop offset="1" stopColor="#E7DCC8" />
				</linearGradient>
				<linearGradient id="gkSky" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor="#8BD0FF" />
					<stop offset="1" stopColor="#E3F5FF" />
				</linearGradient>
				<linearGradient id="gkBeam" x1="0" y1="0" x2="1" y2="1">
					<stop offset="0" stopColor="#FFF6D8" stopOpacity="0.55" />
					<stop offset="1" stopColor="#FFF6D8" stopOpacity="0" />
				</linearGradient>
				<linearGradient id="gkTop" x1="0" y1="0" x2="1" y2="0">
					<stop offset="0" stopColor="#FFFFFF" />
					<stop offset="1" stopColor="#E9ECF1" />
				</linearGradient>
				<linearGradient id="gkWood" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor="#D9B486" />
					<stop offset="1" stopColor="#B88A5A" />
				</linearGradient>
			</defs>
			<rect width={1080} height={1920} fill="url(#gkWall)" />
			{/* window with tree and sun (light source: left) */}
			<rect x={50} y={170} width={430} height={560} rx={14} fill="url(#gkSky)" stroke={O} strokeWidth={10} />
			<circle cx={150} cy={280} r={54} fill="#FFE27A" />
			<circle cx={150} cy={280} r={80 + Math.sin(frame / 12) * 6} fill="#FFE27A" opacity={0.25} />
			<g transform={`rotate(${Math.sin(frame / 30) * 1.5} 380 700)`}>
				<rect x={366} y={520} width={28} height={210} fill="#7A5236" />
				<circle cx={380} cy={480} r={90} fill="#5CC26E" />
				<circle cx={320} cy={530} r={60} fill="#4CB060" />
			</g>
			<line x1={265} x2={265} y1={170} y2={730} stroke={O} strokeWidth={10} />
			<line x1={50} x2={480} y1={450} y2={450} stroke={O} strokeWidth={10} />
			<rect x={30} y={720} width={470} height={26} rx={8} fill="#FFFFFF" stroke={O} strokeWidth={6} />
			{/* herbs on the windowsill */}
			{[110, 200, 400].map((x, i) => (
				<g key={x}>
					<rect x={x - 26} y={670} width={52} height={52} rx={8} fill={['#E87A4C', '#4DA3FF', c.accent][i]} stroke={O} strokeWidth={5} />
					{[-14, 0, 14].map((dx) => (
						<ellipse key={dx} cx={x + dx} cy={652 + Math.abs(dx) * 0.5 + Math.sin(frame / 14 + dx) * 2} rx={11} ry={22} fill="#3FAE6A" stroke={O} strokeWidth={4} />
					))}
				</g>
			))}
			{/* open shelves with jars */}
			{[330, 500].map((y, r) => (
				<g key={y}>
					<rect x={560} y={y} width={470} height={18} rx={6} fill="#B88A5A" stroke={O} strokeWidth={6} />
					{Array.from({length: 5}).map((_, i) => {
						const h = 80 + ((i + r) % 3) * 22;
						const col = ['#F3E6C4', '#E9C27A', '#C98A4A', '#FFFFFF', '#9CCB6B'][(i + r * 2) % 5];
						return (
							<g key={i}>
								<rect x={585 + i * 90} y={y - h} width={64} height={h} rx={12} fill="#FFFFFF" fillOpacity={0.55} stroke={O} strokeWidth={5} />
								<rect x={591 + i * 90} y={y - h * 0.7} width={52} height={h * 0.7 - 6} rx={8} fill={col} />
								<rect x={589 + i * 90} y={y - h - 14} width={56} height={18} rx={6} fill="#5E7F6E" stroke={O} strokeWidth={4} />
							</g>
						);
					})}
				</g>
			))}
			{/* sun beams across the room */}
			<path d="M 60 180 L 480 180 L 900 1250 L 300 1250 Z" fill="url(#gkBeam)" opacity={0.6 + 0.1 * Math.sin(frame / 40)} />
			{Array.from({length: 18}).map((_, i) => {
				const t = ((frame * (0.3 + seeded(i) * 0.5) + seeded(i + 4) * 600) % 600) / 600;
				return <circle key={i} cx={150 + seeded(i + 8) * 500 + t * 220} cy={260 + seeded(i + 9) * 800 - t * 140} r={2 + seeded(i) * 3} fill="#FFFFFF" opacity={0.55 * Math.sin(t * Math.PI)} />;
			})}
			{/* worktop */}
			<rect x={0} y={860} width={1080} height={40} fill="url(#gkTop)" stroke={O} strokeWidth={8} />
			<path d="M 60 872 Q 300 866 520 880 M 640 868 Q 840 876 1040 866" stroke="#C9CEDF" strokeWidth={3} fill="none" />
			<rect x={0} y={900} width={1080} height={300} fill="#6F9080" />
			{[0, 1, 2, 3].map((i) => (
				<g key={i}>
					<rect x={18 + i * 268} y={920} width={246} height={262} rx={10} fill="#7FA190" stroke={O} strokeWidth={6} />
					<rect x={30 + i * 268} y={932} width={60} height={238} rx={8} fill="#FFFFFF" opacity={0.12} />
					<rect x={100 + i * 268} y={944} width={90} height={10} rx={5} fill="#E9ECF1" stroke={O} strokeWidth={3} />
				</g>
			))}
			{/* digital scale with a chicken breast */}
			<g transform="translate(190 860)">
				<rect x={-110} y={-26} width={220} height={26} rx={8} fill="#E9ECF1" stroke={O} strokeWidth={6} />
				<rect x={-100} y={-34} width={200} height={10} rx={4} fill="#C9CEDF" stroke={O} strokeWidth={4} />
				<rect x={-46} y={-20} width={92} height={16} rx={4} fill="#14151C" />
				<text x={0} y={-7} textAnchor="middle" fontFamily="Consolas, monospace" fontWeight={900} fontSize={15} fill="#7CF29B">{`${grams} g`}</text>
				<ellipse cx={0} cy={-58} rx={70} ry={26} fill="#E9B08A" stroke={O} strokeWidth={6} />
				<path d="M -40 -64 Q 0 -76 40 -62" stroke="#FFFFFF" strokeOpacity={0.45} strokeWidth={6} fill="none" strokeLinecap="round" />
			</g>
			{/* stacked meal-prep tuppers */}
			{tupper(470, 856, 0)}
			{tupper(470, 788, 1)}
			{tupper(470, 720, 2)}
			{/* pan on the hob with steam */}
			<g transform="translate(700 860)">
				<rect x={-100} y={-8} width={200} height={10} rx={4} fill="#1E1F28" />
				<path d="M -84 -40 L 84 -40 L 72 -8 L -72 -8 Z" fill="#2B2F44" stroke={O} strokeWidth={6} strokeLinejoin="round" />
				<rect x={84} y={-38} width={110} height={14} rx={7} fill="#1E1F28" stroke={O} strokeWidth={5} />
				{[-40, 0, 40].map((x, i) => (
					<ellipse key={x} cx={x} cy={-44} rx={22} ry={8} fill="#E3A15C" stroke={O} strokeWidth={3} />
				))}
				{[-40, 0, 40].map((x, i) => {
					const t = ((frame + i * 14) % 42) / 42;
					return <path key={i} d={`M ${x} ${-60 - t * 120} q 16 -20 0 -40 q -16 -20 0 -40`} stroke="#FFFFFF" strokeWidth={8} fill="none" strokeLinecap="round" opacity={0.6 * Math.sin(t * Math.PI)} />;
				})}
			</g>
			{/* air fryer */}
			<g transform="translate(940 860)">
				<path d="M -80 0 L -90 -170 Q -90 -200 -60 -200 L 60 -200 Q 90 -200 90 -170 L 80 0 Z" fill="#1E2028" stroke={O} strokeWidth={7} strokeLinejoin="round" />
				<rect x={-60} y={-185} width={120} height={46} rx={10} fill="#0B0C12" stroke="#3A3F5C" strokeWidth={4} />
				<text x={0} y={-168} textAnchor="middle" fontFamily="Consolas, monospace" fontWeight={900} fontSize={18} fill="#FF9F43">180°</text>
				<text x={0} y={-146} textAnchor="middle" fontFamily="Consolas, monospace" fontWeight={900} fontSize={18} fill="#7CF29B">{timer}</text>
				<rect x={-66} y={-120} width={132} height={96} rx={14} fill="#2B2F44" stroke={O} strokeWidth={5} />
				<rect x={-26} y={-82} width={52} height={14} rx={7} fill="#C9CEDF" stroke={O} strokeWidth={4} />
				<circle cx={60} cy={-12} r={6} fill={frame % 30 < 15 ? '#FF4D4D' : '#5A2020'} />
				<path d="M -60 -190 L -20 -190" stroke="#FFFFFF" strokeOpacity={0.25} strokeWidth={6} strokeLinecap="round" />
			</g>
			{/* wooden floor */}
			<rect y={1190} width={1080} height={730} fill="url(#gkWood)" />
			{Array.from({length: 8}).map((_, r) => (
				<g key={r}>
					<line x1={0} x2={1080} y1={1190 + r * 95} y2={1190 + r * 95} stroke="#9C7048" strokeWidth={4} />
					{Array.from({length: 4}).map((__, k) => (
						<line key={k} x1={((k * 320 + r * 170) % 1080)} x2={((k * 320 + r * 170) % 1080)} y1={1190 + r * 95} y2={1285 + r * 95} stroke="#9C7048" strokeWidth={4} />
					))}
				</g>
			))}
			<path d="M 300 1190 L 900 1190 L 1080 1600 L 560 1600 Z" fill="#FFF6D8" opacity={0.12} />
			<rect y={1186} width={1080} height={10} fill={O} opacity={0.45} />
		</svg>
	);
};

const GymKitchenFront: React.FC<{c: Colors}> = ({c}) => (
	<Foreground blur={7}>
		{/* fruit bowl (bottom-right) and a water bottle (bottom-left) */}
		<path d="M 830 1690 Q 960 1830 1090 1690 Z" fill="#FFFFFF" stroke={O} strokeWidth={12} />
		<circle cx={890} cy={1660} r={52} fill="#E8453C" stroke={O} strokeWidth={10} />
		<circle cx={980} cy={1640} r={56} fill="#7BC96F" stroke={O} strokeWidth={10} />
		<path d="M 1000 1660 Q 1060 1560 1100 1600" stroke="#F2C230" strokeWidth={40} strokeLinecap="round" fill="none" />
		<rect x={40} y={1560} width={110} height={300} rx={36} fill="#4DA3FF" fillOpacity={0.75} stroke={O} strokeWidth={12} />
		<rect x={60} y={1520} width={70} height={50} rx={12} fill={c.accent} stroke={O} strokeWidth={10} />
	</Foreground>
);

// ---------- sports lab / technical whiteboard: diagrams, a curve drawing itself, ECG monitor, force plate
const GymLabBack: React.FC<{c: Colors}> = ({c}) => {
	const frame = useCurrentFrame();
	const draw = Math.min(1, (frame % 150) / 90);
	const ecg = (x0: number, w: number, y: number) => {
		const pts: string[] = [];
		for (let i = 0; i <= 60; i++) {
			const x = x0 + (w * i) / 60;
			const ph = (i + frame * 0.8) % 20;
			const v = ph < 1 ? -4 : ph < 2 ? -28 : ph < 3 ? 22 : ph < 4 ? -6 : ph > 10 && ph < 13 ? -6 : 0;
			pts.push(`${x},${y + v}`);
		}
		return pts.join(' ');
	};
	const marker = {blue: '#2B5BD7', red: '#E0473A', green: '#1F9D5A', ink: '#23243A'};
	return (
		<svg viewBox="0 0 1080 1920" width={1080} height={1920}>
			<defs>
				<linearGradient id="glWall" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor="#F4F8FD" />
					<stop offset="1" stopColor="#D6E2EF" />
				</linearGradient>
				<linearGradient id="glFloor" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor="#C9D3DF" />
					<stop offset="1" stopColor="#AEB9C8" />
				</linearGradient>
				<linearGradient id="glLed" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor="#FFFFFF" stopOpacity="0.9" />
					<stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
				</linearGradient>
			</defs>
			<rect width={1080} height={1920} fill="url(#glWall)" />
			{Array.from({length: 6}).map((_, i) => (
				<line key={i} x1={i * 216} x2={i * 216} y1={0} y2={1200} stroke="#C7D3E1" strokeWidth={3} />
			))}
			{/* LED ceiling strip (light source: top, cool) */}
			<rect x={80} y={60} width={920} height={34} rx={17} fill="#FFFFFF" stroke="#B8C4D4" strokeWidth={4} />
			<path d="M 80 94 L 1000 94 L 1080 520 L 0 520 Z" fill="url(#glLed)" opacity={0.35} />
			{/* whiteboard */}
			<rect x={60} y={160} width={960} height={620} rx={12} fill="#AEB7C4" />
			<rect x={74} y={174} width={932} height={592} rx={6} fill="#FFFFFF" />
			<path d="M 74 174 L 380 174 L 180 766 L 74 766 Z" fill="#EEF3FA" opacity={0.7} />
			<rect x={300} y={772} width={480} height={18} rx={6} fill="#8D97A8" stroke={O} strokeWidth={4} />
			{[marker.blue, marker.red, marker.green].map((col, i) => (
				<rect key={col} x={340 + i * 70} y={760} width={56} height={14} rx={6} fill={col} />
			))}
			{/* diagram 1: axes + a dose-response curve that draws itself */}
			<g stroke={marker.ink} strokeWidth={6} fill="none" strokeLinecap="round">
				<path d="M 130 680 L 130 260 M 118 276 L 130 258 L 142 276" />
				<path d="M 130 680 L 470 680 M 452 668 L 472 680 L 452 692" />
			</g>
			<path d="M 140 660 C 220 640 260 420 330 360 S 430 320 460 318" stroke={marker.blue} strokeWidth={8} fill="none" strokeLinecap="round" strokeDasharray={`${420 * draw} 600`} />
			{[[180, 640], [250, 520], [300, 400], [360, 345], [430, 322]].map(([x, y], i) => (draw > i / 5 ? <circle key={i} cx={x} cy={y} r={9} fill={marker.red} /> : null))}
			<text x={478} y={708} fontFamily="Comic Sans MS, Segoe Print, sans-serif" fontSize={30} fill={marker.ink}>t</text>
			{/* diagram 2: muscle fibre cross-section */}
			<g transform="translate(640 330)">
				<ellipse rx={110} ry={80} fill="none" stroke={marker.red} strokeWidth={7} />
				{Array.from({length: 9}).map((_, i) => (
					<circle key={i} cx={Math.cos(i * 0.7) * (i ? 55 : 0)} cy={Math.sin(i * 0.7) * (i ? 38 : 0)} r={18} fill="#FFD9DF" stroke={marker.red} strokeWidth={4} />
				))}
				<path d="M 120 -10 L 180 -40" stroke={marker.ink} strokeWidth={4} />
			</g>
			{/* diagram 3: sarcomere sketch */}
			<g transform="translate(640 560)" stroke={marker.ink} strokeWidth={5} strokeLinecap="round">
				<line x1={-140} x2={-140} y1={-40} y2={40} />
				<line x1={140} x2={140} y1={-40} y2={40} />
				{[-24, 0, 24].map((y) => (
					<g key={y}>
						<line x1={-140} x2={-30} y1={y - 8} y2={y - 8} stroke={marker.blue} />
						<line x1={140} x2={30} y1={y + 8} y2={y + 8} stroke={marker.blue} />
						<line x1={-70} x2={70} y1={y} y2={y} stroke={marker.red} strokeWidth={9} />
					</g>
				))}
			</g>
			<text x={830} y={300} fontFamily="Comic Sans MS, Segoe Print, sans-serif" fontWeight={700} fontSize={44} fill={marker.green}>VO₂max</text>
			<text x={830} y={380} fontFamily="Comic Sans MS, Segoe Print, sans-serif" fontWeight={700} fontSize={34} fill={marker.ink}>1RM ≈</text>
			<text x={830} y={426} fontFamily="Comic Sans MS, Segoe Print, sans-serif" fontWeight={700} fontSize={30} fill={marker.ink}>w·(1+r/30)</text>
			<text x={820} y={520} fontFamily="Comic Sans MS, Segoe Print, sans-serif" fontWeight={700} fontSize={46} fill={marker.red}>p&lt;0.05</text>
			{/* sticky notes */}
			{[[900, 600, '#FFE27A', 6], [960, 680, c.accent, -5]].map(([x, y, col, r], i) => (
				<rect key={i} x={Number(x) - 50} y={Number(y) - 40} width={100} height={80} fill={String(col)} transform={`rotate(${r} ${x} ${y})`} opacity={0.95} />
			))}
			{/* bench with ECG monitor, lactate analyser and beakers */}
			<rect x={0} y={900} width={1080} height={36} fill="#F1F4F8" stroke={O} strokeWidth={7} />
			<rect x={0} y={936} width={1080} height={264} fill="#7D93B3" />
			{[0, 1, 2].map((i) => (
				<rect key={i} x={30 + i * 350} y={956} width={320} height={226} rx={10} fill="#8CA2C2" stroke={O} strokeWidth={5} />
			))}
			<g transform="translate(830 900)">
				<rect x={-120} y={-190} width={240} height={160} rx={14} fill="#0F1426" stroke={O} strokeWidth={7} />
				<polyline points={ecg(-104, 208, -110)} fill="none" stroke="#3DDC84" strokeWidth={5} strokeLinejoin="round" style={{filter: 'drop-shadow(0 0 6px #3DDC84)'}} />
				<text x={70} y={-150} textAnchor="middle" fontFamily="Consolas, monospace" fontWeight={900} fontSize={26} fill="#FF6B6B">{`♥ ${132 + Math.round(Math.sin(frame / 25) * 3)}`}</text>
				<rect x={-12} y={-30} width={24} height={30} fill="#3A3F5C" />
			</g>
			<g transform="translate(560 900)">
				<rect x={-60} y={-110} width={120} height={110} rx={14} fill="#FFFFFF" stroke={O} strokeWidth={6} />
				<rect x={-44} y={-94} width={88} height={40} rx={6} fill="#14151C" />
				<text x={0} y={-66} textAnchor="middle" fontFamily="Consolas, monospace" fontWeight={900} fontSize={22} fill="#46D7FF">2.1</text>
				<circle cx={0} cy={-28} r={12} fill={c.accent} stroke={O} strokeWidth={4} />
			</g>
			{[180, 260, 340].map((x, i) => (
				<g key={x} transform={`translate(${x} 900)`}>
					<path d="M -26 -100 L 26 -100 L 30 0 L -30 0 Z" fill="#FFFFFF" fillOpacity={0.6} stroke={O} strokeWidth={5} />
					<rect x={-28} y={-50 + i * 10} width={56} height={48 - i * 10} fill={['#46D7FF', c.accent, '#B07CFF'][i]} opacity={0.85} />
					<circle cx={Math.sin(frame / 6 + i) * 8} cy={-20 - ((frame * 1.4 + i * 13) % 40)} r={5} fill="#FFFFFF" />
				</g>
			))}
			{/* epoxy floor with soft reflections */}
			<rect y={1200} width={1080} height={720} fill="url(#glFloor)" />
			{Array.from({length: 9}).map((_, i) => (
				<line key={i} x1={540 + (i - 4) * 110} y1={1200} x2={540 + (i - 4) * 420} y2={1920} stroke="#B3BECC" strokeWidth={4} />
			))}
			<rect x={120} y={1210} width={840} height={60} fill="#FFFFFF" opacity={0.18} />
			{/* force plate under the actors (centre), sensor LEDs pulsing */}
			<path d="M 330 1232 L 750 1232 L 790 1274 L 290 1274 Z" fill="#5D6A80" stroke={O} strokeWidth={6} strokeLinejoin="round" />
			<path d="M 340 1238 L 740 1238 L 770 1266 L 310 1266 Z" fill="#7C8AA3" />
			{[350, 740].map((x, i) => (
				<circle key={x} cx={x + (i ? 20 : -20)} cy={1262} r={6} fill={c.accent} opacity={0.5 + 0.5 * Math.sin(frame / 5 + i)} />
			))}
			<rect y={1196} width={1080} height={8} fill="#8D97A8" />
		</svg>
	);
};

const GymLabFront: React.FC<{c: Colors}> = ({c}) => (
	<Foreground blur={7}>
		{/* a flask (bottom-left) and a lab stool seat (bottom-right) */}
		<path d="M 60 1500 L 140 1500 L 140 1600 L 230 1800 Q 240 1840 200 1840 L 0 1840 Q -40 1840 -30 1800 L 60 1600 Z" fill="#FFFFFF" fillOpacity={0.55} stroke={O} strokeWidth={12} />
		<path d="M 10 1720 L 190 1720 L 230 1800 Q 240 1840 200 1840 L 0 1840 Q -40 1840 -30 1800 Z" fill={c.accent} opacity={0.8} />
		<ellipse cx={1000} cy={1700} rx={170} ry={50} fill="#2B2F44" stroke={O} strokeWidth={12} />
		<rect x={980} y={1740} width={40} height={200} fill="#8D97A8" stroke={O} strokeWidth={10} />
	</Foreground>
);

/* ======================================================================================================
 * GTA upgrade (04/12/2026): 5 ORIGINAL Vice-City-style places with depth (blurred foreground in the bottom
 * corners) and subtle ambient motion. Nothing from Rockstar: no logos, no real brands, generic shapes only.
 * Like the gym layered places, characters must stand between x 200 and 880 (make.py checks it).
 * ==================================================================================================== */

const wave = (frame: number, speed: number, phase = 0) => Math.sin(frame / speed + phase);

// ---------- night penthouse: huge window over the city, glossy floor reflecting it, cove neon
const GtaPenthouseBack: React.FC<{c: Colors}> = ({c}) => {
	const frame = useCurrentFrame();
	const gloss = interpolate(frame % 240, [0, 240], [-500, 1500]);
	const cove = 0.55 + 0.2 * wave(frame, 24);
	return (
		<svg viewBox="0 0 1080 1920" width={1080} height={1920}>
			<defs>
				<linearGradient id="phSky" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor="#0B0724" />
					<stop offset="0.6" stopColor="#2B1258" />
					<stop offset="1" stopColor="#8A2A7A" />
				</linearGradient>
				<linearGradient id="phFloor" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor="#1C1430" />
					<stop offset="1" stopColor="#07060F" />
				</linearGradient>
				<linearGradient id="phGloss" x1="0" y1="0" x2="1" y2="0">
					<stop offset="0" stopColor="#FFFFFF" stopOpacity="0" />
					<stop offset="0.5" stopColor="#FFFFFF" stopOpacity="0.13" />
					<stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
				</linearGradient>
				<radialGradient id="phLamp" cx="0.5" cy="0.5" r="0.5">
					<stop offset="0" stopColor="#FFC27A" stopOpacity="0.55" />
					<stop offset="1" stopColor="#FFC27A" stopOpacity="0" />
				</radialGradient>
				<clipPath id="phWin">
					<rect x={40} y={130} width={1000} height={960} />
				</clipPath>
			</defs>
			<rect width={1080} height={1920} fill="#120E22" />
			{/* window: sky, moon, skyline, mullions, a slow reflection sweeping the glass */}
			<g clipPath="url(#phWin)">
				<rect x={40} y={130} width={1000} height={960} fill="url(#phSky)" />
				{Array.from({length: 22}).map((_, i) => (
					<circle key={i} cx={60 + ((i * 173) % 980)} cy={160 + ((i * 89) % 330)} r={2 + (i % 2)} fill="#FFFFFF" opacity={0.35 + 0.35 * wave(frame, 11, i)} />
				))}
				<circle cx={820} cy={300} r={70} fill="#FFE6F4" opacity={0.85} />
				<svg x={40} y={430} width={1000} height={660} viewBox="0 520 1080 640" preserveAspectRatio="xMidYMax slice">
					<Skyline c={c} base={1160} />
				</svg>
				<rect x={gloss} y={130} width={260} height={960} fill="url(#phGloss)" transform={`skewX(-18)`} />
			</g>
			{[40, 370, 700, 1030].map((x) => (
				<rect key={x} x={x - 6} y={124} width={18} height={972} fill="#0A0814" />
			))}
			<rect x={34} y={124} width={1012} height={14} fill="#0A0814" />
			<rect x={34} y={1084} width={1012} height={18} fill="#0A0814" />
			{/* ceiling cove neon */}
			<rect x={0} y={70} width={1080} height={10} fill={c.accent2} opacity={cove} style={{filter: `drop-shadow(0 0 18px ${c.accent2})`}} />
			{/* low sofa (left) and floor lamp (right), behind the characters */}
			<rect x={60} y={1010} width={330} height={120} rx={26} fill="#2C2246" />
			<rect x={60} y={970} width={330} height={70} rx={26} fill="#3A2E5C" />
			<rect x={78} y={1128} width={14} height={40} fill="#0A0814" />
			<rect x={358} y={1128} width={14} height={40} fill="#0A0814" />
			<ellipse cx={930} cy={900} rx={190} ry={190} fill="url(#phLamp)" opacity={0.85 + 0.1 * wave(frame, 30)} />
			<path d="M 880 860 L 980 860 L 955 800 L 905 800 Z" fill="#FFD9A0" />
			<rect x={927} y={860} width={6} height={300} fill="#0A0814" />
			<ellipse cx={930} cy={1165} rx={46} ry={10} fill="#0A0814" />
			{/* glossy floor with the window reflected */}
			<rect y={1170} width={1080} height={750} fill="url(#phFloor)" />
			<g opacity={0.22} transform="translate(0 2340) scale(1 -1)">
				<rect x={40} y={1080} width={1000} height={80} fill={c.accent2} />
				<svg x={40} y={430} width={1000} height={660} viewBox="0 520 1080 640" preserveAspectRatio="xMidYMax slice">
					<Skyline c={c} base={1160} lit={false} />
				</svg>
			</g>
			{Array.from({length: 6}).map((_, i) => (
				<line key={i} x1={0} x2={1080} y1={1250 + i * i * 22} y2={1250 + i * i * 22} stroke="#FFFFFF" strokeOpacity={0.04} strokeWidth={3} />
			))}
		</svg>
	);
};

const GtaPenthouseFront: React.FC<{c: Colors}> = ({c}) => (
	<Foreground blur={8}>
		{/* glass coffee table edge (bottom-left) and a plant (bottom-right) */}
		<rect x={-80} y={1640} width={360} height={40} rx={12} fill="#9FD8FF" opacity={0.45} />
		<rect x={-80} y={1680} width={360} height={260} fill="#1A1430" />
		<rect x={40} y={1590} width={60} height={60} rx={10} fill={c.accent} opacity={0.9} />
		<path d="M 1000 1920 L 990 1640 Q 900 1560 860 1620 Q 940 1620 985 1700 Q 960 1560 1050 1520 Q 1020 1610 1010 1700 Q 1080 1600 1120 1640 Q 1060 1660 1030 1920 Z" fill="#14402E" />
		<rect x={930} y={1780} width={160} height={160} rx={16} fill="#2A2040" />
	</Foreground>
);

// ---------- investigation room: cork board with clues and red strings, desk lamp, window blinds
const GtaBoardBack: React.FC<{c: Colors}> = ({c}) => {
	const frame = useCurrentFrame();
	const pins: [number, number][] = [
		[230, 330], [520, 270], [820, 360], [300, 640], [640, 600], [860, 760], [420, 880],
	];
	const links: [number, number][] = [[0, 1], [1, 2], [0, 3], [3, 4], [4, 2], [4, 5], [3, 6], [6, 4]];
	const dash = -frame * 2.2;
	const note = (x: number, y: number, r: number, col: string, k: number) => (
		<g key={k} transform={`rotate(${r} ${x} ${y})`}>
			<rect x={x - 80} y={y - 60} width={160} height={120} fill={col} />
			{[0, 1, 2].map((l) => (
				<rect key={l} x={x - 62} y={y - 34 + l * 26} width={110 - l * 22} height={9} rx={4} fill="#2A1A22" opacity={0.45} />
			))}
		</g>
	);
	const photo = (x: number, y: number, r: number, k: number, kind: number) => (
		<g key={k} transform={`rotate(${r} ${x} ${y})`}>
			<rect x={x - 95} y={y - 80} width={190} height={160} fill="#F2EDE2" />
			<rect x={x - 82} y={y - 67} width={164} height={112} fill={kind === 0 ? '#3A5E8A' : kind === 1 ? '#5A3A6E' : '#3E6A4E'} />
			{kind === 0 ? <path d={`M ${x - 60} ${y + 30} L ${x - 10} ${y - 30} L ${x + 40} ${y + 30} Z`} fill="#22324A" /> : null}
			{kind === 1 ? <rect x={x - 50} y={y - 10} width={100} height={36} rx={14} fill="#1E1630" /> : null}
			{kind === 2 ? <circle cx={x} cy={y - 8} r={30} fill="#FFD27A" opacity={0.8} /> : null}
		</g>
	);
	return (
		<svg viewBox="0 0 1080 1920" width={1080} height={1920}>
			<defs>
				<linearGradient id="bdWall" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor="#1E2A33" />
					<stop offset="1" stopColor="#141C22" />
				</linearGradient>
				<radialGradient id="bdLight" cx="0.5" cy="0.2" r="0.7">
					<stop offset="0" stopColor="#FFE3A8" stopOpacity="0.32" />
					<stop offset="1" stopColor="#FFE3A8" stopOpacity="0" />
				</radialGradient>
			</defs>
			<rect width={1080} height={1920} fill="url(#bdWall)" />
			{/* blinds light stripes drifting slowly across the wall */}
			{Array.from({length: 9}).map((_, i) => (
				<rect key={i} x={-200 + i * 150 + wave(frame, 60) * 18} y={0} width={60} height={1180} fill="#9FD8FF" opacity={0.04} transform="skewX(-14)" />
			))}
			{/* cork board */}
			<rect x={110} y={170} width={860} height={860} rx={10} fill="#5A3E2A" />
			<rect x={128} y={188} width={824} height={824} fill="#B48A5E" />
			{Array.from({length: 40}).map((_, i) => (
				<circle key={i} cx={140 + ((i * 197) % 800)} cy={200 + ((i * 131) % 800)} r={3} fill="#8E6A44" opacity={0.6} />
			))}
			{photo(230, 330, -5, 0, 0)}
			{note(520, 270, 4, '#FFE27A', 1)}
			{photo(820, 360, 6, 2, 1)}
			{note(300, 640, -3, '#9FE8C8', 3)}
			{photo(640, 600, 3, 4, 2)}
			{note(860, 760, -6, '#FFB3C8', 5)}
			{note(420, 880, 5, '#FFE27A', 6)}
			{/* red strings with a pulse running along them */}
			{links.map(([a, b], i) => (
				<g key={i}>
					<line x1={pins[a][0]} y1={pins[a][1] - 60} x2={pins[b][0]} y2={pins[b][1] - 60} stroke="#D7263D" strokeWidth={5} />
					<line x1={pins[a][0]} y1={pins[a][1] - 60} x2={pins[b][0]} y2={pins[b][1] - 60} stroke="#FF8A9A" strokeWidth={5} strokeDasharray="18 120" strokeDashoffset={dash + i * 40} opacity={0.8} />
				</g>
			))}
			{pins.map(([x, y], i) => (
				<circle key={i} cx={x} cy={y - 60} r={11} fill={i % 2 ? c.accent : '#D7263D'} stroke="#2A1A22" strokeWidth={3} />
			))}
			{/* hanging lamp light */}
			<rect x={536} y={0} width={8} height={70} fill="#0B0F14" />
			<path d="M 480 70 L 600 70 L 570 30 L 510 30 Z" fill="#2C3A44" />
			<rect width={1080} height={1200} fill="url(#bdLight)" opacity={0.9 + 0.1 * wave(frame, 18)} />
			{/* floor: dark wood */}
			<rect y={1160} width={1080} height={760} fill="#20160F" />
			{Array.from({length: 9}).map((_, i) => (
				<line key={i} x1={i * 135} x2={i * 135 - 300} y1={1160} y2={1920} stroke="#120C08" strokeWidth={5} />
			))}
			<rect y={1150} width={1080} height={16} fill="#0E1418" />
		</svg>
	);
};

const GtaBoardFront: React.FC<{c: Colors}> = () => (
	<Foreground blur={8}>
		{/* desk corner with a lamp (bottom-left), coffee cup and files (bottom-right) */}
		<rect x={-60} y={1650} width={380} height={300} rx={14} fill="#3A2A1E" />
		<path d="M 120 1650 L 150 1520 L 250 1470" stroke="#1A1A1A" strokeWidth={14} fill="none" />
		<path d="M 220 1440 L 320 1500 L 280 1540 Z" fill="#2E8A5E" />
		<rect x={820} y={1700} width={300} height={240} rx={12} fill="#3A2A1E" />
		<rect x={850} y={1640} width={90} height={70} rx={10} fill="#E8E2D6" />
		<rect x={960} y={1660} width={150} height={44} rx={4} fill="#C9A86A" />
	</Foreground>
);

// ---------- sunset marina: sea with moving glints, generic boats, palms, boardwalk
const GtaMarinaBack: React.FC<{c: Colors}> = ({c}) => {
	const frame = useCurrentFrame();
	const bob = (k: number) => wave(frame, 22, k) * 4;
	return (
		<svg viewBox="0 0 1080 1920" width={1080} height={1920}>
			<defs>
				<linearGradient id="mrSky" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor="#2A1260" />
					<stop offset="0.45" stopColor="#B8367E" />
					<stop offset="0.8" stopColor="#FF8A5C" />
					<stop offset="1" stopColor="#FFC26B" />
				</linearGradient>
				<linearGradient id="mrSea" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor="#5A2A78" />
					<stop offset="1" stopColor="#1A1040" />
				</linearGradient>
				<linearGradient id="mrWood" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor="#7A4A32" />
					<stop offset="1" stopColor="#3A2216" />
				</linearGradient>
			</defs>
			<rect width={1080} height={880} fill="url(#mrSky)" />
			<g>
				<circle cx={540} cy={760} r={190} fill="#FFD27A" />
				{[0, 1, 2, 3].map((i) => (
					<rect key={i} x={340} y={700 + i * 34} width={400} height={8 + i * 3} fill="#FF8A5C" />
				))}
			</g>
			<rect y={860} width={1080} height={330} fill="url(#mrSea)" />
			{/* sun path and glints drifting on the water */}
			{Array.from({length: 14}).map((_, i) => {
				const y = 880 + i * 21;
				const w = 260 - i * 12 + wave(frame, 9, i) * 24;
				return <rect key={i} x={540 - w / 2 + wave(frame, 14, i * 2) * 10} y={y} width={w} height={5} rx={3} fill="#FFD27A" opacity={0.5 - i * 0.025} />;
			})}
			{Array.from({length: 18}).map((_, i) => (
				<rect key={`g${i}`} x={(i * 151 + frame * 0.8) % 1100 - 20} y={900 + ((i * 53) % 260)} width={30} height={3} fill="#FFFFFF" opacity={0.15 + 0.15 * wave(frame, 7, i)} />
			))}
			{/* generic boats */}
			<g transform={`translate(190 ${985 + bob(1)})`}>
				<path d="M -110 0 L 110 0 L 80 40 L -80 40 Z" fill="#F2EDE2" />
				<path d="M 0 -170 L 0 0 L 90 -10 Z" fill="#FFFFFF" opacity={0.9} />
				<rect x={-2} y={-180} width={4} height={180} fill="#2A1A22" />
			</g>
			<g transform={`translate(880 ${1000 + bob(2)})`}>
				<path d="M -150 0 L 160 0 L 120 50 L -120 50 Z" fill="#E9F1FF" />
				<rect x={-90} y={-46} width={170} height={46} rx={10} fill="#E9F1FF" />
				<rect x={-70} y={-36} width={120} height={18} rx={6} fill="#2A3E6E" />
			</g>
			{/* boardwalk with lamp posts */}
			<rect y={1170} width={1080} height={750} fill="url(#mrWood)" />
			{Array.from({length: 12}).map((_, i) => (
				<line key={i} x1={0} x2={1080} y1={1180 + i * i * 6} y2={1180 + i * i * 6} stroke="#2A160C" strokeWidth={4} opacity={0.6} />
			))}
			<rect y={1160} width={1080} height={16} fill="#4A2A1A" />
			{[150, 930].map((x, i) => (
				<g key={x}>
					<rect x={x - 6} y={860} width={12} height={310} fill="#1A0E2E" />
					<circle cx={x} cy={850} r={24} fill="#FFE2A8" style={{filter: 'drop-shadow(0 0 18px #FFC26B)'}} opacity={0.9 + 0.1 * wave(frame, 15, i)} />
				</g>
			))}
			<Palm x={40} y={1180} s={1.15} />
			<Palm x={1050} y={1185} s={1.05} flip />
			<rect width={1080} height={1920} fill={c.accent2} opacity={0.04} />
		</svg>
	);
};

const GtaMarinaFront: React.FC<{c: Colors}> = () => (
	<Foreground blur={8}>
		{/* mooring bollard with rope (bottom-left) and a crate (bottom-right) */}
		<rect x={40} y={1620} width={150} height={300} rx={30} fill="#2A2230" />
		<rect x={20} y={1600} width={190} height={50} rx={22} fill="#3A3040" />
		<path d="M 190 1660 Q 330 1720 420 1940" stroke="#D8C08A" strokeWidth={18} fill="none" />
		<rect x={860} y={1660} width={260} height={280} rx={8} fill="#6A4028" />
		<line x1={860} y1={1760} x2={1120} y2={1760} stroke="#3A2216" strokeWidth={8} />
	</Foreground>
);

// ---------- collector garage: LED ceiling lines, generic sports car, pegboard, epoxy floor reflections
const GtaGarageBack: React.FC<{c: Colors}> = ({c}) => {
	const frame = useCurrentFrame();
	const led = 0.75 + 0.25 * wave(frame, 6) * wave(frame, 17);
	const under = 0.45 + 0.25 * wave(frame, 12);
	return (
		<svg viewBox="0 0 1080 1920" width={1080} height={1920}>
			<defs>
				<linearGradient id="grWall" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor="#1A1E2A" />
					<stop offset="1" stopColor="#2A2F3E" />
				</linearGradient>
				<linearGradient id="grFloor" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor="#3A3F52" />
					<stop offset="1" stopColor="#0E1018" />
				</linearGradient>
				<radialGradient id="grUnder" cx="0.5" cy="0.5" r="0.5">
					<stop offset="0" stopColor={c.accent} stopOpacity="0.8" />
					<stop offset="1" stopColor={c.accent} stopOpacity="0" />
				</radialGradient>
			</defs>
			<rect width={1080} height={1920} fill="url(#grWall)" />
			{/* hexagon LED ceiling grid */}
			{Array.from({length: 4}).map((_, r) =>
				Array.from({length: 4}).map((__, k) => {
					const x = 140 + k * 260 + (r % 2) * 130;
					const y = 80 + r * 90;
					return <path key={`${r}-${k}`} d={`M ${x - 60} ${y} L ${x - 30} ${y - 36} L ${x + 30} ${y - 36} L ${x + 60} ${y} L ${x + 30} ${y + 36} L ${x - 30} ${y + 36} Z`} fill="none" stroke="#E9F6FF" strokeWidth={7} opacity={led} style={{filter: 'drop-shadow(0 0 10px #9FD8FF)'}} />;
				}),
			)}
			{/* roll-up door (left) with hazard stripes, pegboard with tools (right) */}
			<rect x={60} y={480} width={420} height={680} fill="#3A4052" />
			{Array.from({length: 17}).map((_, i) => (
				<rect key={i} x={60} y={480 + i * 40} width={420} height={6} fill="#262A38" />
			))}
			<rect x={60} y={1120} width={420} height={40} fill="#F2C230" />
			{Array.from({length: 8}).map((_, i) => (
				<path key={i} d={`M ${60 + i * 56} 1160 L ${88 + i * 56} 1120 L ${112 + i * 56} 1120 L ${84 + i * 56} 1160 Z`} fill="#1A1A1A" />
			))}
			<rect x={560} y={500} width={440} height={420} rx={10} fill="#4A5068" />
			{Array.from({length: 12}).map((_, r) =>
				Array.from({length: 13}).map((__, k) => <circle key={`${r}-${k}`} cx={585 + k * 33} cy={525 + r * 33} r={4} fill="#2A2F3E" />),
			)}
			<rect x={610} y={560} width={18} height={160} rx={8} fill="#C9CEDF" />
			<rect x={680} y={560} width={16} height={190} rx={8} fill="#E8453C" />
			<circle cx={800} cy={620} r={50} fill="none" stroke="#C9CEDF" strokeWidth={12} />
			<rect x={880} y={560} width={70} height={30} rx={6} fill={c.accent2} />
			{/* neon wall strip */}
			<rect x={540} y={980} width={480} height={12} rx={6} fill={c.accent2} opacity={0.9} style={{filter: `drop-shadow(0 0 16px ${c.accent2})`}} />
			{/* car on the platform, with pulsing underglow */}
			<ellipse cx={720} cy={1135} rx={330} ry={46} fill="url(#grUnder)" opacity={under} />
			<Coupe x={720} y={1118} s={1.15} col="#E8E9F2" />
			{/* epoxy floor with LED reflections */}
			<rect y={1160} width={1080} height={760} fill="url(#grFloor)" />
			{Array.from({length: 4}).map((_, k) => (
				<rect key={k} x={110 + k * 260} y={1200} width={70} height={520} fill="#E9F6FF" opacity={0.05 * led} />
			))}
			<ellipse cx={720} cy={1230} rx={360} ry={60} fill={c.accent} opacity={0.12 * under} />
		</svg>
	);
};

const GtaGarageFront: React.FC<{c: Colors}> = ({c}) => (
	<Foreground blur={8}>
		{/* tire stack (bottom-left) and a rolling tool chest (bottom-right) */}
		{[0, 1, 2].map((i) => (
			<ellipse key={i} cx={110} cy={1880 - i * 90} rx={160} ry={58} fill="#15161C" stroke="#2A2C36" strokeWidth={14} />
		))}
		<rect x={850} y={1600} width={260} height={340} rx={14} fill="#C8302E" />
		{[0, 1, 2, 3].map((i) => (
			<rect key={i} x={870} y={1630 + i * 70} width={220} height={12} rx={6} fill="#E9E9EF" opacity={0.7} />
		))}
		<rect x={850} y={1590} width={260} height={16} fill={c.accent} />
	</Foreground>
);

// ---------- night radio / podcast studio: foam panels, ON AIR light, mixer, live waveform, cyan/magenta neon
const GtaStudioBack: React.FC<{c: Colors}> = ({c}) => {
	const frame = useCurrentFrame();
	const onAir = 0.75 + 0.25 * wave(frame, 10);
	const bars = Array.from({length: 26}).map((_, i) => 20 + Math.abs(wave(frame, 3.2, i * 0.7) * wave(frame, 7, i)) * 90);
	return (
		<svg viewBox="0 0 1080 1920" width={1080} height={1920}>
			<defs>
				<linearGradient id="rsWall" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor="#140F26" />
					<stop offset="1" stopColor="#1E1636" />
				</linearGradient>
				<linearGradient id="rsWin" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor="#0B0724" />
					<stop offset="1" stopColor="#5A1A6E" />
				</linearGradient>
			</defs>
			<rect width={1080} height={1920} fill="url(#rsWall)" />
			{/* acoustic foam (left and right columns) */}
			{[0, 1].map((side) =>
				Array.from({length: 8}).map((_, r) =>
					Array.from({length: 2}).map((__, k) => {
						const x = side ? 860 + k * 90 : 40 + k * 90;
						const y = 160 + r * 100;
						return <path key={`${side}-${r}-${k}`} d={`M ${x} ${y} L ${x + 80} ${y} L ${x + 80} ${y + 90} L ${x} ${y + 90} Z M ${x + 10} ${y + 45} L ${x + 40} ${y + 10} L ${x + 70} ${y + 45} L ${x + 40} ${y + 80} Z`} fill={(r + k) % 2 ? '#241C3E' : '#2C2248'} fillRule="evenodd" />;
					}),
				),
			)}
			{/* window to the night city */}
			<rect x={250} y={190} width={580} height={470} rx={12} fill="url(#rsWin)" stroke="#07050F" strokeWidth={12} />
			<svg x={256} y={196} width={568} height={458} viewBox="0 560 1080 600" preserveAspectRatio="xMidYMax slice">
				<Skyline c={c} base={1160} />
			</svg>
			{/* ON AIR light (generic) */}
			<rect x={420} y={80} width={240} height={70} rx={14} fill="#2A0A14" stroke="#07050F" strokeWidth={6} />
			<text x={540} y={130} textAnchor="middle" fontFamily="Arial Black, Arial" fontWeight={900} fontSize={44} fill="#FF4A5A" opacity={onAir} style={{filter: 'drop-shadow(0 0 12px #FF2A3A)'}}>
				ON AIR
			</text>
			{/* neon lines cyan / magenta */}
			<rect x={250} y={700} width={580} height={10} rx={5} fill="#22E5FF" opacity={0.85} style={{filter: 'drop-shadow(0 0 14px #22E5FF)'}} />
			<rect x={250} y={724} width={580} height={10} rx={5} fill="#FF3DBB" opacity={0.85} style={{filter: 'drop-shadow(0 0 14px #FF3DBB)'}} />
			{/* live waveform screen */}
			<rect x={300} y={770} width={480} height={170} rx={14} fill="#0A0818" stroke="#07050F" strokeWidth={8} />
			{bars.map((h, i) => (
				<rect key={i} x={318 + i * 17.6} y={855 - h / 2} width={10} height={h} rx={5} fill={i % 2 ? '#22E5FF' : '#FF3DBB'} opacity={0.9} />
			))}
			{/* desk, mixer and mic on a boom arm (behind the characters) */}
			<rect x={120} y={1030} width={840} height={36} rx={8} fill="#3A2E5C" />
			<rect x={150} y={1066} width={780} height={100} fill="#241C3E" />
			<rect x={360} y={990} width={360} height={44} rx={6} fill="#151022" />
			{Array.from({length: 10}).map((_, i) => (
				<rect key={i} x={378 + i * 34} y={998 + ((i * 7 + Math.floor(frame / 8)) % 4) * 5} width={12} height={14} rx={3} fill={i % 3 ? '#C9CEDF' : c.accent} />
			))}
			<path d="M 860 1030 L 860 900 L 760 820" stroke="#151022" strokeWidth={12} fill="none" />
			<rect x={735} y={770} width={50} height={90} rx={24} fill="#2A2A36" transform="rotate(-30 760 815)" />
			{/* carpet */}
			<rect y={1166} width={1080} height={754} fill="#120D20" />
			<ellipse cx={540} cy={1240} rx={460} ry={60} fill="#FF3DBB" opacity={0.06} />
		</svg>
	);
};

const GtaStudioFront: React.FC<{c: Colors}> = () => (
	<Foreground blur={8}>
		{/* headphones on a stand (bottom-left) and a speaker (bottom-right) */}
		<rect x={120} y={1640} width={16} height={300} fill="#151022" />
		<path d="M 60 1640 Q 128 1520 196 1640" stroke="#2A2A36" strokeWidth={22} fill="none" />
		<rect x={40} y={1630} width={50} height={80} rx={18} fill="#22E5FF" opacity={0.85} />
		<rect x={166} y={1630} width={50} height={80} rx={18} fill="#22E5FF" opacity={0.85} />
		<rect x={860} y={1580} width={240} height={360} rx={18} fill="#1A1428" />
		<circle cx={980} cy={1700} r={70} fill="#0A0818" stroke="#FF3DBB" strokeWidth={6} />
		<circle cx={980} cy={1850} r={40} fill="#0A0818" />
	</Foreground>
);

export const ENVS: Record<string, Env & {mid?: React.FC}> = {
	'gta-penthouse': {back: GtaPenthouseBack, front: GtaPenthouseFront},
	'gta-board': {back: GtaBoardBack, front: GtaBoardFront},
	'gta-marina': {back: GtaMarinaBack, front: GtaMarinaFront},
	'gta-garage': {back: GtaGarageBack, front: GtaGarageFront},
	'gta-studio': {back: GtaStudioBack, front: GtaStudioFront},
	'gym-weights': {back: GymWeightsBack, front: GymWeightsFront},
	'gym-kitchen': {back: GymKitchenBack, front: GymKitchenFront},
	'gym-lab': {back: GymLabBack, front: GymLabFront},
	gas: {back: GasBack},
	showroom: {back: ShowroomBack},
	dock: {back: DockBack},
	gymdoor: {back: GymDoorBack},
	park: {back: ParkBack},
	city: {back: CityBack},
	studio: {back: StudioBack},
	beach: {back: BeachBack},
	kitchen: {back: KitchenBack, front: KitchenFront},
	blood: {back: BloodBack},
	site: {back: SiteBack},
	bedroom: {back: BedroomBack, front: BedroomFront, mid: BedroomPillow, frontOnlyLying: true},
	lab: {back: LabBack},
};
