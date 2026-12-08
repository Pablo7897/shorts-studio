import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Colors} from './types';

/*
 * Per-channel backdrops drawn in code (no photos, no third-party art).
 * Kept dark, low-contrast and slightly blurred so the mascot and text stay in front.
 */

const FLOOR = 1150; // the mascot's feet stand around y=1210

export const GymRoom: React.FC<{c: Colors}> = ({c}) => {
	const frame = useCurrentFrame();
	const line = 'rgba(255,255,255,0.10)';
	const fill = 'rgba(255,255,255,0.05)';
	const plate = (x: number, y: number, r: number, k: string) => (
		<g key={k}>
			<circle cx={x} cy={y} r={r} fill="rgba(255,255,255,0.06)" stroke={line} strokeWidth={4} />
			<circle cx={x} cy={y} r={r * 0.25} fill="none" stroke={line} strokeWidth={4} />
		</g>
	);
	return (
		<svg viewBox="0 0 1080 1920" width={1080} height={1920}>
			<defs>
				<linearGradient id="wall" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor={c.bg1} />
					<stop offset="0.55" stopColor={c.bg2} />
					<stop offset="0.6" stopColor={c.bg1} />
				</linearGradient>
				<linearGradient id="floor" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor="#15172A" />
					<stop offset="1" stopColor="#07080F" />
				</linearGradient>
				<radialGradient id="lamp" cx="0.5" cy="0" r="1">
					<stop offset="0" stopColor={c.accent2} stopOpacity="0.22" />
					<stop offset="1" stopColor={c.accent2} stopOpacity="0" />
				</radialGradient>
				<linearGradient id="win" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor="#3B4C8F" stopOpacity="0.45" />
					<stop offset="1" stopColor="#1B2350" stopOpacity="0.25" />
				</linearGradient>
			</defs>
			{/* wall */}
			<rect width={1080} height={FLOOR} fill="url(#wall)" />
			{/* brick-ish panel lines */}
			{Array.from({length: 14}).map((_, i) => (
				<line key={i} x1={0} x2={1080} y1={120 + i * 74} y2={120 + i * 74} stroke="rgba(255,255,255,0.025)" strokeWidth={3} />
			))}
			{/* tall windows with night city light */}
			{[150, 460, 770].map((x) => (
				<g key={x}>
					<rect x={x} y={140} width={160} height={420} rx={10} fill="url(#win)" stroke={line} strokeWidth={6} />
					<line x1={x + 80} x2={x + 80} y1={140} y2={560} stroke={line} strokeWidth={5} />
					<line x1={x} x2={x + 160} y1={350} y2={350} stroke={line} strokeWidth={5} />
				</g>
			))}
			{/* big wall stripe with the channel accent */}
			<rect x={0} y={640} width={1080} height={26} fill={c.accent} opacity={0.22} />
			<rect x={0} y={676} width={1080} height={8} fill={c.accent} opacity={0.14} />
			{/* squat rack (left) */}
			<g stroke={line} strokeWidth={10} fill="none" strokeLinecap="round">
				<line x1={40} y1={560} x2={40} y2={FLOOR} />
				<line x1={250} y1={560} x2={250} y2={FLOOR} />
				<line x1={40} y1={560} x2={250} y2={560} />
				<line x1={10} y1={830} x2={290} y2={830} strokeWidth={12} />
			</g>
			{plate(10, 830, 62, 'p1')}
			{plate(290, 830, 62, 'p2')}
			{/* dumbbell rack (right) */}
			<rect x={790} y={980} width={290} height={14} fill={fill} stroke={line} strokeWidth={4} />
			<rect x={790} y={1070} width={290} height={14} fill={fill} stroke={line} strokeWidth={4} />
			{[820, 880, 940, 1000, 1060].map((x, i) => (
				<g key={x}>
					<rect x={x - 20} y={950 - i * 2} width={40} height={30 + i * 2} rx={8} fill="rgba(255,255,255,0.08)" stroke={line} strokeWidth={3} />
					<rect x={x - 22} y={1036 - i * 2} width={44} height={34 + i * 2} rx={8} fill="rgba(255,255,255,0.08)" stroke={line} strokeWidth={3} />
				</g>
			))}
			<line x1={800} y1={1084} x2={800} y2={FLOOR} stroke={line} strokeWidth={8} />
			<line x1={1070} y1={1084} x2={1070} y2={FLOOR} stroke={line} strokeWidth={8} />
			{/* plates leaning on the wall */}
			{plate(360, FLOOR - 70, 70, 'p3')}
			{plate(420, FLOOR - 55, 55, 'p4')}
			{/* wall clock */}
			<circle cx={940} cy={760} r={46} fill="rgba(255,255,255,0.05)" stroke={line} strokeWidth={6} />
			<line x1={940} y1={760} x2={940} y2={730} stroke={line} strokeWidth={6} strokeLinecap="round" />
			<line x1={940} y1={760} x2={940 + 22 * Math.sin(frame / 30)} y2={760 - 22 * Math.cos(frame / 30)} stroke={c.accent} strokeOpacity={0.4} strokeWidth={5} strokeLinecap="round" />
			{/* floor with perspective lines */}
			<rect y={FLOOR} width={1080} height={1920 - FLOOR} fill="url(#floor)" />
			<line x1={0} x2={1080} y1={FLOOR} y2={FLOOR} stroke="rgba(255,255,255,0.14)" strokeWidth={6} />
			{Array.from({length: 13}).map((_, i) => {
				const x = -600 + i * 190;
				return <line key={i} x1={540 + (x - 540) * 0.35} y1={FLOOR} x2={x} y2={1920} stroke="rgba(255,255,255,0.05)" strokeWidth={4} />;
			})}
			{[1240, 1360, 1530, 1760].map((y) => (
				<line key={y} x1={0} x2={1080} y1={y} y2={y} stroke="rgba(255,255,255,0.04)" strokeWidth={4} />
			))}
			{/* ceiling lamps and light cones */}
			{[200, 880].map((x) => (
				<g key={x}>
					<path d={`M ${x - 40} 40 L ${x + 40} 40 L ${x + 420} ${FLOOR + 200} L ${x - 420} ${FLOOR + 200} Z`} fill="url(#lamp)" />
					<rect x={x - 50} y={22} width={100} height={22} rx={8} fill="rgba(255,255,255,0.18)" />
				</g>
			))}
		</svg>
	);
};

const L = 'rgba(255,255,255,0.18)';
const F = 'rgba(255,255,255,0.05)';

const Floor: React.FC<{color?: string; checker?: boolean}> = ({color = '#141627', checker}) => (
	<g>
		<rect y={FLOOR} width={1080} height={1920 - FLOOR} fill={color} />
		<line x1={0} x2={1080} y1={FLOOR} y2={FLOOR} stroke="rgba(255,255,255,0.14)" strokeWidth={6} />
		{Array.from({length: 13}).map((_, i) => {
			const x = -600 + i * 190;
			return <line key={i} x1={540 + (x - 540) * 0.35} y1={FLOOR} x2={x} y2={1920} stroke={checker ? 'rgba(255,255,255,0.09)' : 'rgba(255,255,255,0.05)'} strokeWidth={4} />;
		})}
		{[1240, 1360, 1530, 1760].map((y) => (
			<line key={y} x1={0} x2={1080} y1={y} y2={y} stroke={checker ? 'rgba(255,255,255,0.09)' : 'rgba(255,255,255,0.04)'} strokeWidth={4} />
		))}
		<rect y={FLOOR} width={1080} height={1920 - FLOOR} fill="url(#floorShade)" />
	</g>
);

const Defs: React.FC<{c: Colors}> = ({c}) => (
	<defs>
		<linearGradient id="floorShade" x1="0" y1="0" x2="0" y2="1">
			<stop offset="0" stopColor="#000" stopOpacity="0" />
			<stop offset="1" stopColor="#000" stopOpacity="0.6" />
		</linearGradient>
		<radialGradient id="glowA" cx="0.5" cy="0.5" r="0.5">
			<stop offset="0" stopColor={c.accent} stopOpacity="0.35" />
			<stop offset="1" stopColor={c.accent} stopOpacity="0" />
		</radialGradient>
		<radialGradient id="glowB" cx="0.5" cy="0.5" r="0.5">
			<stop offset="0" stopColor={c.accent2} stopOpacity="0.3" />
			<stop offset="1" stopColor={c.accent2} stopOpacity="0" />
		</radialGradient>
		<radialGradient id="glowC" cx="0.5" cy="0.5" r="0.5">
			<stop offset="0" stopColor="#46D7FF" stopOpacity="0.35" />
			<stop offset="1" stopColor="#46D7FF" stopOpacity="0" />
		</radialGradient>
	</defs>
);

// ---------- kitchen: food, meals, nutrition
const Kitchen: React.FC<{c: Colors}> = ({c}) => (
	<svg viewBox="0 0 1080 1920" width={1080} height={1920}>
		<Defs c={c} />
		<rect width={1080} height={FLOOR} fill="#1E1C36" />
		{/* wall tiles */}
		{Array.from({length: 9}).map((_, r) =>
			Array.from({length: 9}).map((__, k) => (
				<rect key={`${r}-${k}`} x={k * 124 - 20} y={600 + r * 62} width={118} height={56} fill="rgba(255,255,255,0.06)" />
			))
		)}
		{/* upper cabinets */}
		{[0, 1, 2].map((i) => (
			<g key={i}>
				<rect x={30 + i * 230} y={150} width={220} height={330} rx={10} fill="rgba(255,255,255,0.09)" stroke={L} strokeWidth={5} />
				<rect x={30 + i * 230 + 98} y={380} width={24} height={60} rx={8} fill={L} />
			</g>
		))}
		{/* fridge */}
		<rect x={760} y={280} width={300} height={FLOOR - 280} rx={18} fill="rgba(255,255,255,0.08)" stroke={L} strokeWidth={6} />
		<line x1={760} x2={1060} y1={620} y2={620} stroke={L} strokeWidth={6} />
		<rect x={790} y={420} width={16} height={120} rx={8} fill={L} />
		<rect x={790} y={660} width={16} height={160} rx={8} fill={L} />
		{/* magnets */}
		<circle cx={960} cy={380} r={18} fill={c.accent} opacity={0.4} />
		<rect x={900} y={700} width={90} height={110} fill="rgba(255,255,255,0.12)" transform="rotate(5 945 755)" />
		{/* counter + base cabinets */}
		<rect x={0} y={900} width={760} height={40} fill="rgba(255,255,255,0.12)" stroke={L} strokeWidth={4} />
		<rect x={0} y={940} width={760} height={FLOOR - 940} fill="rgba(255,255,255,0.04)" />
		{[0, 1, 2].map((i) => (
			<rect key={i} x={20 + i * 250} y={970} width={230} height={150} rx={8} fill="none" stroke={L} strokeWidth={4} />
		))}
		{/* things on the counter */}
		<path d="M 70 900 L 70 800 Q 70 780 90 780 L 150 780 Q 170 780 170 800 L 170 900 Z" fill="rgba(255,255,255,0.08)" stroke={L} strokeWidth={4} />
		<ellipse cx={330} cy={895} rx={110} ry={20} fill="rgba(255,255,255,0.08)" stroke={L} strokeWidth={4} />
		<circle cx={300} cy={872} r={26} fill={c.accent} opacity={0.35} />
		<circle cx={350} cy={868} r={24} fill="#3DDC84" opacity={0.3} />
		<circle cx={380} cy={878} r={20} fill={c.accent2} opacity={0.35} />
		<rect x={560} y={760} width={60} height={140} rx={14} fill={c.accent2} opacity={0.3} stroke={L} strokeWidth={4} />
		{/* hanging pan + lamp glow */}
		<line x1={600} y1={500} x2={600} y2={560} stroke={L} strokeWidth={5} />
		<circle cx={600} cy={600} r={44} fill="rgba(255,255,255,0.07)" stroke={L} strokeWidth={5} />
		<ellipse cx={400} cy={200} rx={500} ry={420} fill="url(#glowB)" />
		<Floor checker color="#1A1B2E" />
	</svg>
);

// ---------- lab: studies, science, data
const Lab: React.FC<{c: Colors}> = ({c}) => {
	const frame = useCurrentFrame();
	const flask = (x: number, y: number, s: number, col: string, k: string) => (
		<g key={k} transform={`translate(${x} ${y}) scale(${s})`}>
			<path d="M -14 -70 L 14 -70 L 14 -30 L 50 40 Q 56 56 40 56 L -40 56 Q -56 56 -50 40 L -14 -30 Z" fill="rgba(255,255,255,0.06)" stroke={L} strokeWidth={5} strokeLinejoin="round" />
			<path d="M -36 12 L 36 12 L 50 40 Q 56 56 40 56 L -40 56 Q -56 56 -50 40 Z" fill={col} opacity={0.45} />
			<circle cx={-8 + Math.sin(frame / 7 + x) * 6} cy={30 - ((frame * 1.5 + x) % 40)} r={5} fill="rgba(255,255,255,0.4)" />
		</g>
	);
	return (
		<svg viewBox="0 0 1080 1920" width={1080} height={1920}>
			<Defs c={c} />
			<rect width={1080} height={FLOOR} fill="#132238" />
			{/* whiteboard with scribbles */}
			<rect x={60} y={160} width={620} height={380} rx={12} fill="rgba(255,255,255,0.07)" stroke={L} strokeWidth={6} />
			<polyline points="110,480 200,430 290,450 380,360 470,380 560,260 630,230" fill="none" stroke={c.accent} strokeOpacity={0.45} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />
			{[0, 1, 2].map((i) => (
				<line key={i} x1={110} x2={330 - i * 60} y1={220 + i * 40} y2={220 + i * 40} stroke="rgba(255,255,255,0.18)" strokeWidth={8} strokeLinecap="round" />
			))}
			{/* DNA-like helix */}
			{Array.from({length: 10}).map((_, i) => {
				const y = 200 + i * 34;
				const w = Math.sin(i * 0.8 + frame / 15) * 40;
				return (
					<g key={i}>
						<line x1={560 - w} x2={560 + w} y1={y} y2={y} stroke="rgba(255,255,255,0.12)" strokeWidth={4} />
						<circle cx={560 - w} cy={y} r={7} fill="#46D7FF" opacity={0.45} />
						<circle cx={560 + w} cy={y} r={7} fill={c.accent2} opacity={0.45} />
					</g>
				);
			})}
			{/* shelves with flasks */}
			<rect x={740} y={330} width={330} height={12} fill={L} />
			<rect x={740} y={560} width={330} height={12} fill={L} />
			{flask(800, 270, 0.7, '#46D7FF', 'f1')}
			{flask(900, 270, 0.55, c.accent, 'f2')}
			{flask(990, 270, 0.65, '#3DDC84', 'f3')}
			{[790, 830, 870, 910].map((x, i) => (
				<g key={x}>
					<rect x={x} y={470} width={22} height={90} rx={10} fill="rgba(255,255,255,0.06)" stroke={L} strokeWidth={4} />
					<rect x={x + 3} y={510 - i * 8} width={16} height={46 + i * 8} rx={7} fill={[c.accent, '#46D7FF', c.accent2, '#3DDC84'][i]} opacity={0.4} />
				</g>
			))}
			{/* bench with monitor and microscope */}
			<rect x={0} y={930} width={1080} height={34} fill="rgba(255,255,255,0.12)" stroke={L} strokeWidth={4} />
			<rect x={0} y={964} width={1080} height={FLOOR - 964} fill="rgba(255,255,255,0.03)" />
			<rect x={700} y={700} width={320} height={210} rx={14} fill="#0B1220" stroke={L} strokeWidth={6} />
			{Array.from({length: 7}).map((_, i) => (
				<rect key={i} x={730 + i * 40} y={880 - (20 + ((i * 37 + Math.floor(frame / 8) * 13) % 120))} width={26} height={20 + ((i * 37 + Math.floor(frame / 8) * 13) % 120)} fill="#46D7FF" opacity={0.35} />
			))}
			<rect x={850} y={910} width={20} height={20} fill={L} />
			<path d="M 120 930 L 220 930 L 200 900 L 170 900 L 170 820 L 230 760 L 210 740 L 150 800 L 150 900 L 140 900 Z" fill="rgba(255,255,255,0.08)" stroke={L} strokeWidth={5} strokeLinejoin="round" />
			<ellipse cx={540} cy={400} rx={520} ry={500} fill="url(#glowC)" opacity={0.6} />
			<Floor color="#0F1626" />
		</svg>
	);
};

// ---------- inside the muscle: fibres and amino acids drifting in
const Muscle: React.FC<{c: Colors}> = ({c}) => {
	const frame = useCurrentFrame();
	return (
		<svg viewBox="0 0 1080 1920" width={1080} height={1920}>
			<Defs c={c} />
			<rect width={1080} height={1920} fill="#1A0B16" />
			<g transform="rotate(-18 540 960)">
				{Array.from({length: 11}).map((_, i) => {
					const y = -200 + i * 230;
					const x = -400 + ((i * 137) % 200) + Math.sin(frame / 40 + i) * 10;
					return (
						<g key={i}>
							<rect x={x} y={y} width={2000} height={190} rx={95} fill="#5A1A2E" stroke="#8C2A44" strokeWidth={8} />
							{Array.from({length: 40}).map((__, k) => (
								<line key={k} x1={x + 40 + k * 50} x2={x + 40 + k * 50} y1={y + 18} y2={y + 172} stroke="#7A2440" strokeWidth={6} />
							))}
							<rect x={x} y={y + 20} width={2000} height={34} rx={17} fill="rgba(255,255,255,0.06)" />
						</g>
					);
				})}
			</g>
			{/* amino acids */}
			{Array.from({length: 26}).map((_, i) => {
				const x = (i * 263) % 1080;
				const y = ((i * 419) % 1920) + Math.sin((frame + i * 13) / 18) * 30 - ((frame * (0.8 + (i % 3) * 0.3)) % 1920) + 1920;
				const yy = y % 1920;
				const col = [c.accent2, '#46D7FF', '#3DDC84'][i % 3];
				return (
					<g key={i} opacity={0.75}>
						<circle cx={x} cy={yy} r={11} fill={col} />
						<circle cx={x + 18} cy={yy + 8} r={8} fill={col} />
						<line x1={x} y1={yy} x2={x + 18} y2={yy + 8} stroke={col} strokeWidth={4} />
					</g>
				);
			})}
			<ellipse cx={540} cy={900} rx={700} ry={800} fill="url(#glowA)" opacity={0.5} />
		</svg>
	);
};

export const SCENERIES = ['gym', 'kitchen', 'lab', 'muscle'];
const TINTS: Record<string, string> = {gym: '#7B4DFF', kitchen: '#FF9A3D', lab: '#2EC8FF', muscle: '#FF3D5A'};

export const Scenery: React.FC<{kind?: string; c: Colors}> = ({kind, c}) => {
	const frame = useCurrentFrame();
	// slow camera drift so the background never feels static
	const dx = Math.sin(frame / 90) * 18;
	const dy = Math.cos(frame / 120) * 8;
	const view =
		kind === 'gym' ? <GymRoom c={c} /> : kind === 'kitchen' ? <Kitchen c={c} /> : kind === 'lab' ? <Lab c={c} /> : kind === 'muscle' ? <Muscle c={c} /> : null;
	if (!view) return null;
	const tint = TINTS[kind ?? ''] ?? c.accent;
	return (
		<AbsoluteFill>
			<AbsoluteFill style={{transform: `translate(${dx}px, ${dy}px) scale(1.06)`, filter: 'blur(1.8px) brightness(1.45) saturate(1.35)'}}>{view}</AbsoluteFill>
			{/* each place gets its own colour so the change of scene is obvious at a glance */}
			<AbsoluteFill style={{background: tint, opacity: 0.2, mixBlendMode: 'screen'}} />
			<AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 0%, ${tint}55 0%, transparent 60%)`}} />
		</AbsoluteFill>
	);
};
