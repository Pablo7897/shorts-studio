import React from 'react';
import {AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {loadFont as loadPirata} from '@remotion/google-fonts/PirataOne';
import {loadFont as loadCinzel} from '@remotion/google-fonts/Cinzel';
import {clamp, cueFrame, useMouth, useScene} from './core';
import {Show} from './types';

/*
 * "saga": the anime-theory scene. 100 % original art: painted backdrops (sea, storm, old map,
 * night, giant-tree island, energy burst), dramatic silhouettes with glowing eyes, own icons,
 * parchment notes, chapter seals, kinetic titles and Pip, the puffin lookout who narrates.
 *
 * show = {
 *   type: "saga", bg: "sea"|"storm"|"map"|"night"|"island"|"burst",
 *   cam: {z0, z1, x0, x1, y0, y1},          // slow push / pan over the whole scene
 *   els: [{k, at, ...}],                    // see EL below
 *   pip: {x, y, s, flip, poses:[{pose, at}], faces:[{face, at}]}
 * }
 * pose: idle | point | shock | think | wave | look | cheer      face: happy | shock | sus | joy | think
 */

export const EPIC = loadPirata().fontFamily;
export const SERIF = loadCinzel('normal', {weights: ['700', '900']}).fontFamily;

const INK = '#07070F';
const GOLD = '#FFC94A';
const PAPER = '#EED9A8';
const BROWN = '#4A2A12';

const rnd = (i: number) => {
	const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
	return x - Math.floor(x);
};

const useAt = (at: string | number | undefined, fallback = 0) => {
	const {scene, lead} = useScene();
	return cueFrame(scene, lead, at, fallback);
};

const useSpring = (from: number, damping = 12) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	return spring({frame: frame - from, fps, config: {damping, stiffness: 160, mass: 0.7}});
};

// ============================================================ backdrops

const Waves: React.FC<{y: number; color: string; amp: number; speed: number; len?: number; opacity?: number}> = ({y, color, amp, speed, len = 180, opacity = 1}) => {
	const frame = useCurrentFrame();
	const off = (frame * speed) % len;
	let d = `M ${-len * 2 + off} ${y}`;
	for (let x = -len * 2; x <= 1080 + len * 2; x += len) d += ` q ${len / 4} ${-amp} ${len / 2} 0 t ${len / 2} 0`;
	d += ` L 1400 1920 L -400 1920 Z`;
	return <path d={d} fill={color} opacity={opacity} />;
};

const Clouds: React.FC<{color: string; y: number; speed: number; opacity?: number}> = ({color, y, speed, opacity = 0.6}) => {
	const frame = useCurrentFrame();
	return (
		<g opacity={opacity}>
			{[0, 1, 2, 3].map((i) => {
				const x = ((i * 380 + frame * speed * (1 + i * 0.2)) % 1600) - 300;
				const yy = y + (i % 2) * 120;
				return (
					<g key={i} transform={`translate(${x} ${yy}) scale(${0.8 + (i % 3) * 0.25})`}>
						<ellipse cx={0} cy={0} rx={150} ry={46} fill={color} />
						<ellipse cx={-60} cy={-28} rx={70} ry={48} fill={color} />
						<ellipse cx={50} cy={-38} rx={90} ry={60} fill={color} />
					</g>
				);
			})}
		</g>
	);
};

const SeaBg: React.FC = () => {
	const frame = useCurrentFrame();
	return (
		<svg viewBox="0 0 1080 1920" width={1080} height={1920}>
			<defs>
				<linearGradient id="seaSky" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor="#0B2E5C" />
					<stop offset="0.5" stopColor="#1F7FB8" />
					<stop offset="0.82" stopColor="#FFB35C" />
					<stop offset="1" stopColor="#FFE29A" />
				</linearGradient>
				<radialGradient id="seaSun">
					<stop offset="0" stopColor="#FFF6D0" />
					<stop offset="0.5" stopColor="#FFD36B" />
					<stop offset="1" stopColor="#FFD36B" stopOpacity="0" />
				</radialGradient>
			</defs>
			<rect width={1080} height={1150} fill="url(#seaSky)" />
			<circle cx={540} cy={1040} r={330 + Math.sin(frame / 20) * 8} fill="url(#seaSun)" />
			<Clouds color="#FFFFFF" y={330} speed={0.5} opacity={0.35} />
			<rect y={1080} width={1080} height={840} fill="#0E3E6E" />
			<Waves y={1110} color="#155A8F" amp={14} speed={1.2} len={160} />
			<Waves y={1230} color="#0F4A7C" amp={22} speed={2} len={220} />
			<Waves y={1420} color="#0A355C" amp={30} speed={2.8} len={280} />
			<Waves y={1650} color="#072642" amp={36} speed={3.6} len={320} />
			{Array.from({length: 14}).map((_, i) => (
				<rect key={i} x={420 + rnd(i) * 240} y={1110 + rnd(i + 9) * 380} width={20 + rnd(i + 3) * 50} height={5} rx={3} fill="#FFF2C4" opacity={0.3 + 0.5 * Math.abs(Math.sin(frame / 9 + i))} />
			))}
		</svg>
	);
};

const StormBg: React.FC = () => {
	const frame = useCurrentFrame();
	const strike = frame % 70 < 4 || (frame % 70 > 7 && frame % 70 < 10);
	return (
		<svg viewBox="0 0 1080 1920" width={1080} height={1920}>
			<defs>
				<linearGradient id="stSky" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor="#0A0618" />
					<stop offset="0.6" stopColor="#2B1A4A" />
					<stop offset="1" stopColor="#3E5A6E" />
				</linearGradient>
			</defs>
			<rect width={1080} height={1920} fill="url(#stSky)" />
			<Clouds color="#120B24" y={260} speed={1.4} opacity={0.95} />
			<Clouds color="#1E1438" y={460} speed={2} opacity={0.8} />
			{strike ? (
				<>
					<rect width={1080} height={1920} fill="#B9C8FF" opacity={0.18} />
					<path d={`M ${700 + (frame % 140 > 70 ? -360 : 0)} 300 l -60 220 l 50 -10 l -80 260 l 40 -8 l -70 240`} stroke="#F0F4FF" strokeWidth={8} fill="none" strokeLinejoin="round" />
				</>
			) : null}
			<rect y={1150} width={1080} height={770} fill="#0B1A2A" />
			<Waves y={1170} color="#13293D" amp={40} speed={3} len={240} />
			<Waves y={1380} color="#0D1F31" amp={55} speed={4.5} len={300} />
			<Waves y={1640} color="#081624" amp={60} speed={5.5} len={340} />
			{Array.from({length: 70}).map((_, i) => {
				const x = (rnd(i) * 1300 + frame * 6) % 1300 - 110;
				const y = (rnd(i + 50) * 1920 + frame * 38) % 1920;
				return <line key={i} x1={x} y1={y} x2={x - 14} y2={y + 46} stroke="#A9B8E8" strokeWidth={3} opacity={0.35} />;
			})}
		</svg>
	);
};

const MapBg: React.FC = () => {
	const frame = useCurrentFrame();
	const coast = (cx: number, cy: number, r: number, seed: number) => {
		let d = '';
		for (let i = 0; i <= 24; i++) {
			const a = (i / 24) * Math.PI * 2;
			const rr = r * (0.75 + 0.35 * rnd(seed + i));
			d += `${i ? 'L' : 'M'} ${cx + Math.cos(a) * rr} ${cy + Math.sin(a) * rr * 0.8} `;
		}
		return d + 'Z';
	};
	return (
		<svg viewBox="0 0 1080 1920" width={1080} height={1920}>
			<defs>
				<radialGradient id="mapV" cx="0.5" cy="0.45" r="0.75">
					<stop offset="0.55" stopColor="#E9CF94" />
					<stop offset="1" stopColor="#7A4A1E" />
				</radialGradient>
			</defs>
			<rect width={1080} height={1920} fill="url(#mapV)" />
			{Array.from({length: 13}).map((_, i) => (
				<line key={`h${i}`} x1={0} x2={1080} y1={i * 160} y2={i * 160} stroke={BROWN} strokeWidth={2} opacity={0.18} />
			))}
			{Array.from({length: 8}).map((_, i) => (
				<line key={`v${i}`} y1={0} y2={1920} x1={i * 160} x2={i * 160} stroke={BROWN} strokeWidth={2} opacity={0.18} />
			))}
			{/* the red line of the world, generic */}
			<path d="M -20 980 C 300 940, 760 1020, 1100 970" stroke="#9E3B22" strokeWidth={26} opacity={0.35} fill="none" />
			{[
				[180, 520, 90, 1],
				[860, 640, 120, 7],
				[300, 1400, 110, 13],
				[820, 1540, 80, 21],
				[560, 760, 50, 31],
			].map(([x, y, r, s], i) => (
				<path key={i} d={coast(x, y, r, s)} fill="#C9A86A" stroke={BROWN} strokeWidth={4} opacity={0.75} />
			))}
			{/* compass rose */}
			<g transform={`translate(860 1260) rotate(${Math.sin(frame / 30) * 6})`} opacity={0.55}>
				<circle r={120} fill="none" stroke={BROWN} strokeWidth={4} />
				<circle r={90} fill="none" stroke={BROWN} strokeWidth={2} strokeDasharray="6 8" />
				<path d="M 0 -140 L 18 0 L 0 140 L -18 0 Z" fill={BROWN} />
				<path d="M -140 0 L 0 18 L 140 0 L 0 -18 Z" fill="#7A4A1E" />
				<text y={-150} textAnchor="middle" fontFamily={SERIF} fontWeight={900} fontSize={34} fill={BROWN}>
					N
				</text>
			</g>
			{/* sea monster doodle */}
			<path d="M 140 1060 q 30 -50 60 0 q 30 -50 60 0 q 30 -50 60 0" stroke={BROWN} strokeWidth={6} fill="none" opacity={0.4} />
		</svg>
	);
};

const NightBg: React.FC = () => {
	const frame = useCurrentFrame();
	return (
		<svg viewBox="0 0 1080 1920" width={1080} height={1920}>
			<defs>
				<linearGradient id="ntSky" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor="#050818" />
					<stop offset="0.7" stopColor="#14214A" />
					<stop offset="1" stopColor="#2C3F7A" />
				</linearGradient>
				<radialGradient id="moon">
					<stop offset="0.6" stopColor="#FFF4D6" />
					<stop offset="1" stopColor="#FFF4D6" stopOpacity="0" />
				</radialGradient>
			</defs>
			<rect width={1080} height={1920} fill="url(#ntSky)" />
			{Array.from({length: 90}).map((_, i) => (
				<circle key={i} cx={rnd(i) * 1080} cy={rnd(i + 99) * 1100} r={1.5 + rnd(i + 7) * 3} fill="#FFFFFF" opacity={0.3 + 0.7 * Math.abs(Math.sin(frame / 14 + i))} />
			))}
			<circle cx={780} cy={520} r={190} fill="url(#moon)" />
			<circle cx={780} cy={520} r={130} fill="#FFF4D6" />
			<circle cx={740} cy={490} r={22} fill="#E8D9B0" />
			<circle cx={820} cy={570} r={14} fill="#E8D9B0" />
			<rect y={1180} width={1080} height={740} fill="#0A1230" />
			<Waves y={1200} color="#101B44" amp={14} speed={1} len={180} />
			<Waves y={1420} color="#0B1436" amp={24} speed={1.8} len={240} />
			{Array.from({length: 10}).map((_, i) => (
				<rect key={i} x={780 - (40 + i * 8) / 2 + Math.sin(frame / 8 + i) * 14} y={1210 + i * 42} width={40 + i * 8} height={6} rx={3} fill="#FFF4D6" opacity={0.35 - i * 0.025} />
			))}
		</svg>
	);
};

const IslandBg: React.FC = () => {
	const frame = useCurrentFrame();
	const sway = Math.sin(frame / 40) * 4;
	return (
		<svg viewBox="0 0 1080 1920" width={1080} height={1920}>
			<defs>
				<linearGradient id="isSky" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor="#1A1240" />
					<stop offset="0.55" stopColor="#7A3E7A" />
					<stop offset="0.85" stopColor="#FF8A5C" />
					<stop offset="1" stopColor="#FFD08A" />
				</linearGradient>
				<linearGradient id="mist" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor="#FFD9C0" stopOpacity="0" />
					<stop offset="1" stopColor="#FFD9C0" stopOpacity="0.55" />
				</linearGradient>
			</defs>
			<rect width={1080} height={1920} fill="url(#isSky)" />
			{/* colossal tree, far away */}
			<g transform={`translate(540 1180) rotate(${sway * 0.1})`} fill="#2A1638">
				<path d="M -70 0 C -60 -300, -40 -600, -30 -900 L 30 -900 C 40 -600, 60 -300, 70 0 Z" />
				<path d="M -30 -700 C -200 -760, -320 -820, -420 -900 L -400 -920 C -280 -860, -150 -800, -20 -760 Z" />
				<path d="M 30 -640 C 220 -700, 330 -780, 420 -880 L 440 -860 C 330 -740, 210 -680, 25 -600 Z" />
				{[[-380, -980, 220], [0, -1060, 300], [360, -960, 230], [-180, -900, 200], [200, -900, 210]].map(([x, y, r], i) => (
					<ellipse key={i} cx={x} cy={y} rx={r} ry={r * 0.62} opacity={0.95} />
				))}
				<path d="M -260 0 C -160 -40, -100 -20, -70 0 Z M 260 0 C 160 -40, 100 -20, 70 0 Z" />
			</g>
			<Clouds color="#FFD9C0" y={700} speed={0.6} opacity={0.25} />
			<rect y={1120} width={1080} height={800} fill="url(#mist)" />
			<path d="M -40 1200 Q 300 1080 600 1180 T 1120 1160 L 1120 1920 L -40 1920 Z" fill="#1E1030" />
			<path d="M -40 1380 Q 400 1280 760 1370 T 1120 1350 L 1120 1920 L -40 1920 Z" fill="#150A24" />
		</svg>
	);
};

const BurstBg: React.FC = () => {
	const frame = useCurrentFrame();
	return (
		<svg viewBox="0 0 1080 1920" width={1080} height={1920}>
			<defs>
				<radialGradient id="bstC" cx="0.5" cy="0.42" r="0.7">
					<stop offset="0" stopColor="#FFFBEA" />
					<stop offset="0.25" stopColor="#FFC94A" />
					<stop offset="0.6" stopColor="#E0482C" />
					<stop offset="1" stopColor="#2A0712" />
				</radialGradient>
			</defs>
			<rect width={1080} height={1920} fill="url(#bstC)" />
			<g transform={`translate(540 800) rotate(${frame * 0.6})`} opacity={0.35}>
				{Array.from({length: 24}).map((_, i) => (
					<path key={i} d="M 0 0 L -60 -1500 L 60 -1500 Z" fill="#FFF3C4" transform={`rotate(${i * 15})`} />
				))}
			</g>
		</svg>
	);
};

const BGS: Record<string, React.FC> = {sea: SeaBg, storm: StormBg, map: MapBg, night: NightBg, island: IslandBg, burst: BurstBg};

/** floating particles that match the backdrop */
const Particles: React.FC<{bg: string}> = ({bg}) => {
	const frame = useCurrentFrame();
	const n = 26;
	const color = bg === 'burst' ? '#FFF3C4' : bg === 'map' ? '#7A4A1E' : bg === 'island' ? '#FFD08A' : '#BFE8FF';
	return (
		<svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
			{Array.from({length: n}).map((_, i) => {
				const up = bg === 'burst' || bg === 'island' ? -1 : -0.4;
				const x = (rnd(i) * 1080 + Math.sin(frame / 25 + i) * 30 + 1080) % 1080;
				const y = (((rnd(i + 30) * 1920 + frame * (1.5 + rnd(i + 2) * 2.5) * up) % 1920) + 1920) % 1920;
				const r = 2 + rnd(i + 5) * 6;
				return <circle key={i} cx={x} cy={y} r={r} fill={color} opacity={0.25 + 0.4 * rnd(i + 11)} />;
			})}
		</svg>
	);
};

// ============================================================ silhouettes

const Glow: React.FC<{id: string; color: string; amount?: number}> = ({id, color, amount = 10}) => (
	<filter id={id} x="-50%" y="-50%" width="200%" height="200%">
		<feGaussianBlur stdDeviation={amount} result="b" />
		<feFlood floodColor={color} result="c" />
		<feComposite in="c" in2="b" operator="in" result="g" />
		<feMerge>
			<feMergeNode in="g" />
			<feMergeNode in="SourceGraphic" />
		</feMerge>
	</filter>
);

const Eyes: React.FC<{x1: number; x2: number; y: number; r: number; color: string; blink: number}> = ({x1, x2, y, r, color, blink}) => (
	<g filter="url(#eyeGlow)">
		<ellipse cx={x1} cy={y} rx={r * 1.4} ry={r * 0.55 * blink} fill={color} transform={`rotate(12 ${x1} ${y})`} />
		<ellipse cx={x2} cy={y} rx={r * 1.4} ry={r * 0.55 * blink} fill={color} transform={`rotate(-12 ${x2} ${y})`} />
	</g>
);

/** Every figure is drawn standing on y = 0, about 1000 units tall at scale 1 */
const Figure: React.FC<{fig: string; eyes?: string; frame: number; rim: string}> = ({fig, eyes, frame, rim}) => {
	const blink = frame % 90 < 4 ? 0.15 : 1;
	const cape = Math.sin(frame / 12) * 18;
	const e = eyes ?? '#FF3B3B';
	switch (fig) {
		case 'hat':
			return (
				<g stroke={INK} strokeWidth={8} strokeLinejoin="round">
					<ellipse cx={0} cy={-34} rx={360} ry={58} fill="#C98F2E" />
					<ellipse cx={0} cy={-44} rx={330} ry={44} fill="#E9B54E" stroke="none" />
					<path d="M -175 -50 C -185 -330, 185 -330, 175 -50 Z" fill="#E9B54E" />
					<path d="M -176 -60 C -110 -96, 110 -96, 176 -60 L 178 -118 C 110 -150, -110 -150, -178 -118 Z" fill="#C8352A" />
					{Array.from({length: 7}).map((_, i) => (
						<path key={i} d={`M ${-150 + i * 50} -150 Q ${-150 + i * 50 + 6} -230 ${-110 + i * 36} -${250 - Math.abs(i - 3) * 12}`} stroke="#B07A24" strokeWidth={5} fill="none" />
					))}
					{Array.from({length: 12}).map((_, i) => (
						<line key={`b${i}`} x1={-330 + i * 60} y1={-44} x2={-310 + i * 60} y2={-20} stroke="#B07A24" strokeWidth={4} />
					))}
				</g>
			);
		case 'giant':
			return (
				<g fill={INK}>
					<path d="M -150 0 L -120 -420 L 120 -420 L 150 0 L 50 0 L 30 -240 L -30 -240 L -50 0 Z" />
					<path d="M -260 -720 C -300 -560, -260 -420, -200 -400 L -150 -420 L -120 -600 Z M 260 -720 C 300 -560, 260 -420, 200 -400 L 150 -420 L 120 -600 Z" />
					<path d="M -230 -760 C -200 -820, 200 -820, 230 -760 L 170 -400 L -170 -400 Z" />
					<circle cx={0} cy={-880} r={110} />
					<path d="M -90 -830 C -60 -700, 60 -700, 90 -830 Z" />
					<path d="M -100 -930 C -200 -980, -230 -1060, -210 -1120 C -180 -1040, -140 -1000, -80 -980 Z M 100 -930 C 200 -980, 230 -1060, 210 -1120 C 180 -1040, 140 -1000, 80 -980 Z" />
					{eyes !== 'none' ? <Eyes x1={-42} x2={42} y={-890} r={16} color={e} blink={blink} /> : null}
				</g>
			);
		case 'captain':
			return (
				<g fill={INK}>
					<path d={`M -70 -620 C -200 -400, -230 -150, ${-260 - cape} 0 L ${260 + cape} 0 C 230 -150, 200 -400, 70 -620 Z`} />
					<path d="M -60 0 L -50 -300 L 50 -300 L 60 0 Z" />
					<circle cx={0} cy={-700} r={80} />
					<path d="M -40 -760 C -90 -780, -110 -720, -100 -660 L -70 -700 Z" />
					{eyes !== 'none' ? <Eyes x1={-28} x2={28} y={-705} r={11} color={e} blink={blink} /> : null}
				</g>
			);
		case 'old':
			return (
				<g fill={INK}>
					<path d="M -150 0 L -120 -520 C -100 -600, 100 -600, 120 -520 L 150 0 Z" />
					<circle cx={0} cy={-660} r={85} />
					<path d="M -70 -640 C -90 -500, -40 -380, 0 -340 C 40 -380, 90 -500, 70 -640 Z" />
					{[-70, -35, 0, 35, 70].map((x, i) => <circle key={i} cx={x} cy={-735 + Math.abs(x) * 0.4} r={34} />)}
					<g transform="rotate(12 170 -300)">
						<rect x={160} y={-960} width={26} height={960} rx={10} />
						<path d="M 186 -930 L 320 -1000 Q 290 -860 320 -720 L 186 -790 Z" />
						<path d="M 160 -930 L 26 -1000 Q 56 -860 26 -720 L 160 -790 Z" />
					</g>
					{eyes !== 'none' ? <Eyes x1={-30} x2={30} y={-670} r={11} color={e} blink={blink} /> : null}
				</g>
			);
		case 'explorer':
			return (
				<g fill={INK}>
					<path d="M -90 0 L -70 -480 L 70 -480 L 90 0 L 30 0 L 20 -240 L -20 -240 L -30 0 Z" />
					<rect x={-150} y={-470} width={90} height={230} rx={30} />
					<circle cx={0} cy={-560} r={72} />
					<ellipse cx={0} cy={-600} rx={170} ry={28} />
					<path d="M -80 -610 C -70 -720, 70 -720, 80 -610 Z" />
					<rect x={110} y={-560} width={14} height={560} rx={6} transform="rotate(8 110 -560)" />
					{eyes !== 'none' ? <Eyes x1={-24} x2={24} y={-565} r={9} color={e} blink={blink} /> : null}
				</g>
			);
		case 'shadow':
			return (
				<g fill={INK}>
					<path d={`M 0 -1100 C -120 -900, -200 -500, ${-320 - cape} 0 L ${320 + cape} 0 C 200 -500, 120 -900, 0 -1100 Z`} />
					{[-60, -30, 0, 30, 60].map((x, i) => (
						<path key={i} d={`M ${x - 14} -1040 L ${x} ${-1150 - (i === 2 ? 60 : 20)} L ${x + 14} -1040 Z`} />
					))}
					{eyes !== 'none' ? <Eyes x1={-34} x2={34} y={-960} r={14} color={e} blink={blink} /> : null}
				</g>
			);
		case 'ape':
			return (
				<g fill={INK}>
					<path d="M -380 0 C -420 -300, -330 -620, -150 -700 C -60 -740, 60 -740, 150 -700 C 330 -620, 420 -300, 380 0 Z" />
					<path d="M -380 -380 C -520 -280, -560 -100, -520 0 L -380 0 Z M 380 -380 C 520 -280, 560 -100, 520 0 L 380 0 Z" />
					<ellipse cx={0} cy={-800} rx={170} ry={150} />
					<ellipse cx={-180} cy={-830} rx={50} ry={60} />
					<ellipse cx={180} cy={-830} rx={50} ry={60} />
					{eyes !== 'none' ? <Eyes x1={-60} x2={60} y={-830} r={22} color={e} blink={blink} /> : null}
				</g>
			);
		case 'duel':
			return (
				<g fill={INK}>
					<g transform="translate(-260 0)">
						<path d="M -110 0 L -90 -420 L 90 -420 L 110 0 Z" />
						<circle cx={0} cy={-520} r={90} />
						<path d="M -70 -580 C -150 -620, -170 -680, -150 -720 L -60 -600 Z M 70 -580 C 150 -620, 170 -680, 150 -720 L 60 -600 Z" />
						<rect x={60} y={-760} width={26} height={480} rx={10} transform="rotate(38 60 -400)" />
						{eyes !== 'none' ? <Eyes x1={-28} x2={28} y={-525} r={10} color={e} blink={blink} /> : null}
					</g>
					<g transform="translate(260 0)">
						<path d="M -110 0 L -90 -420 L 90 -420 L 110 0 Z" />
						<circle cx={0} cy={-520} r={90} />
						<path d="M -70 -580 C -150 -620, -170 -680, -150 -720 L -60 -600 Z M 70 -580 C 150 -620, 170 -680, 150 -720 L 60 -600 Z" />
						<g transform="rotate(-38 -60 -400)">
							<rect x={-86} y={-760} width={26} height={480} rx={10} />
							<path d="M -73 -760 C -180 -790, -200 -680, -170 -620 C -140 -660, -110 -680, -73 -680 Z" />
						</g>
						{eyes !== 'none' ? <Eyes x1={-28} x2={28} y={-525} r={10} color={e} blink={blink} /> : null}
					</g>
					{/* sparks where the weapons meet */}
					{Array.from({length: 8}).map((_, i) => {
						const a = (i / 8) * Math.PI * 2 + frame / 5;
						const l = 30 + 30 * Math.abs(Math.sin(frame / 3 + i));
						return <line key={i} x1={0} y1={-700} x2={Math.cos(a) * l} y2={-700 + Math.sin(a) * l} stroke={GOLD} strokeWidth={6} strokeLinecap="round" />;
					})}
				</g>
			);
		case 'cloud':
			return (
				<g>
					<g fill="#1B1030">
						<ellipse cx={0} cy={-500} rx={420} ry={170} />
						<ellipse cx={-220} cy={-600} rx={220} ry={160} />
						<ellipse cx={180} cy={-640} rx={260} ry={190} />
					</g>
					{eyes !== 'none' ? <Eyes x1={-80} x2={80} y={-560} r={26} color={e} blink={blink} /> : null}
					{Array.from({length: 22}).map((_, i) => {
						const x = -360 + (i * 33) % 720;
						const y = -360 + ((frame * 24 + i * 57) % 420);
						return <line key={i} x1={x} y1={y} x2={x - 10} y2={y + 50} stroke="#8FB6FF" strokeWidth={5} opacity={0.7} />;
					})}
				</g>
			);
		case 'ship':
			return (
				<g fill={INK} transform={`rotate(${Math.sin(frame / 14) * 3})`}>
					<path d="M -300 -100 L 300 -100 L 230 0 L -230 0 Z" />
					<rect x={-12} y={-620} width={24} height={520} />
					<path d="M -10 -600 C -220 -560, -230 -260, -10 -220 Z" fill="#2A2030" stroke={rim} strokeWidth={5} />
					<path d="M 10 -520 C 190 -480, 200 -260, 10 -230 Z" fill="#2A2030" stroke={rim} strokeWidth={5} />
					<path d="M 12 -620 L 120 -600 L 12 -580 Z" fill="#B3261E" />
				</g>
			);
		default:
			return null;
	}
};

// ============================================================ icons

const Icon: React.FC<{name: string; frame: number}> = ({name, frame}) => {
	switch (name) {
		case 'compass':
			return (
				<g>
					<circle r={90} fill="#C08A2E" stroke={INK} strokeWidth={8} />
					<circle r={70} fill="#F6E7C1" stroke={INK} strokeWidth={4} />
					<g transform={`rotate(${Math.sin(frame / 6) * 40 + frame * 2})`}>
						<path d="M 0 -60 L 12 0 L 0 60 L -12 0 Z" fill="#B3261E" />
						<path d="M 0 0 L 12 0 L 0 60 L -12 0 Z" fill="#2B3A55" />
					</g>
					<circle r={8} fill={INK} />
				</g>
			);
		case 'hourglass': {
			const p = (frame % 90) / 90;
			return (
				<g>
					<rect x={-80} y={-110} width={160} height={20} rx={8} fill="#8A5A2B" stroke={INK} strokeWidth={6} />
					<rect x={-80} y={90} width={160} height={20} rx={8} fill="#8A5A2B" stroke={INK} strokeWidth={6} />
					<path d="M -60 -90 L 60 -90 L 8 0 L 60 90 L -60 90 L -8 0 Z" fill="#DDF2FF" fillOpacity={0.35} stroke={INK} strokeWidth={6} />
					<path d={`M ${-50 * (1 - p)} ${-80 + 70 * p} L ${50 * (1 - p)} ${-80 + 70 * p} L 6 -4 L -6 -4 Z`} fill={GOLD} />
					<path d={`M -52 86 L 52 86 L ${50 - 40 * p} ${86 - 60 * p} L ${-50 + 40 * p} ${86 - 60 * p} Z`} fill={GOLD} />
					<line x1={0} y1={0} x2={0} y2={84} stroke={GOLD} strokeWidth={4} strokeDasharray="6 6" strokeDashoffset={-frame * 2} />
				</g>
			);
		}
		case 'fruit':
			return (
				<g>
					<path d="M 0 -84 C 70 -84, 96 -20, 86 30 C 74 90, 30 100, 0 92 C -30 100, -74 90, -86 30 C -96 -20, -70 -84, 0 -84 Z" fill="#7B3FB8" stroke={INK} strokeWidth={8} />
					{[[-30, -20], [30, -10], [0, 40], [-40, 40], [44, 46]].map(([x, y], i) => (
						<path key={i} d={`M ${x} ${y} m -16 0 a 16 16 0 1 1 16 16 a 8 8 0 1 1 -8 -8`} stroke="#D7B5FF" strokeWidth={5} fill="none" />
					))}
					<path d="M 0 -84 C -6 -110, 10 -130, 26 -132" stroke={INK} strokeWidth={8} fill="none" strokeLinecap="round" />
					<path d="M 18 -118 C 50 -140, 80 -120, 76 -100 C 50 -96, 30 -104, 18 -118 Z" fill="#4FB062" stroke={INK} strokeWidth={5} />
				</g>
			);
		case 'scroll':
			return (
				<g>
					<rect x={-80} y={-100} width={160} height={200} fill={PAPER} stroke={INK} strokeWidth={6} />
					<rect x={-95} y={-118} width={190} height={30} rx={15} fill="#C9A86A" stroke={INK} strokeWidth={6} />
					<rect x={-95} y={88} width={190} height={30} rx={15} fill="#C9A86A" stroke={INK} strokeWidth={6} />
					{[0, 1, 2, 3].map((i) => (
						<line key={i} x1={-55} x2={55 - (i % 2) * 30} y1={-55 + i * 36} y2={-55 + i * 36} stroke={BROWN} strokeWidth={8} strokeLinecap="round" />
					))}
				</g>
			);
		case 'calendar': {
			const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
			const m = months[Math.floor(frame / 6) % 12];
			return (
				<g>
					<rect x={-90} y={-100} width={180} height={190} rx={18} fill="#FFFFFF" stroke={INK} strokeWidth={7} />
					<rect x={-90} y={-100} width={180} height={56} rx={18} fill="#B3261E" stroke={INK} strokeWidth={7} />
					<text y={40} textAnchor="middle" fontFamily={SERIF} fontWeight={900} fontSize={64} fill={INK}>
						{m}
					</text>
					<circle cx={-45} cy={-104} r={10} fill={INK} />
					<circle cx={45} cy={-104} r={10} fill={INK} />
				</g>
			);
		}
		case 'skull':
			return (
				<g>
					<g stroke={INK} strokeWidth={8} strokeLinecap="round">
						<line x1={-90} y1={-60} x2={90} y2={90} stroke="#F2EAD8" strokeWidth={22} />
						<line x1={90} y1={-60} x2={-90} y2={90} stroke="#F2EAD8" strokeWidth={22} />
					</g>
					<path d="M 0 -90 C 60 -90, 80 -40, 70 0 C 64 30, 40 30, 40 50 L -40 50 C -40 30, -64 30, -70 0 C -80 -40, -60 -90, 0 -90 Z" fill="#F2EAD8" stroke={INK} strokeWidth={7} />
					<circle cx={-28} cy={-20} r={16} fill={INK} />
					<circle cx={28} cy={-20} r={16} fill={INK} />
				</g>
			);
		case 'question':
			return (
				<text y={60} textAnchor="middle" fontFamily={EPIC} fontSize={220} fill={GOLD} stroke={INK} strokeWidth={8} paintOrder="stroke">
					?
				</text>
			);
		case 'fist':
			return (
				<g>
					<rect x={-80} y={-60} width={160} height={120} rx={40} fill="#FFE7B0" stroke={INK} strokeWidth={8} />
					{[0, 1, 2, 3].map((i) => (
						<line key={i} x1={-80 + i * 40 + 20} y1={-60} x2={-80 + i * 40 + 20} y2={-10} stroke={INK} strokeWidth={5} />
					))}
					<rect x={-30} y={60} width={60} height={70} fill="#FFE7B0" stroke={INK} strokeWidth={8} />
				</g>
			);
		default:
			return null;
	}
};

// ============================================================ Pip, the puffin lookout (original mascot)

const PIP_POSES: Record<string, {l: number; r: number}> = {
	idle: {l: 12, r: -12},
	point: {l: 16, r: -112},
	shock: {l: 145, r: -145},
	think: {l: 12, r: 150},
	wave: {l: 12, r: -150},
	look: {l: 12, r: 128},
	cheer: {l: 125, r: -125},
};

const Pip: React.FC<{p: Show}> = ({p}) => {
	const frame = useCurrentFrame();
	const {scene, lead} = useScene();
	const mouth = useMouth();
	const enterS = useSpring(0, 11);
	const enter = p.enter === false ? 1 : enterS;
	const pick = <T extends {at?: string}>(list: T[] | undefined) => {
		let cur = list?.[0];
		for (const it of list ?? []) if (it.at === undefined || frame >= cueFrame(scene, lead, it.at)) cur = it;
		return cur;
	};
	const pose = pick(p.poses as {pose: string; at?: string}[])?.pose ?? p.pose ?? 'idle';
	const face = pick(p.faces as {face: string; at?: string}[])?.face ?? p.face ?? 'happy';
	const target = PIP_POSES[pose] ?? PIP_POSES.idle;
	const wiggle = pose === 'wave' ? Math.sin(frame / 3) * 18 : pose === 'cheer' ? Math.sin(frame / 4) * 10 : 0;
	const bob = Math.sin(frame / 7) * 5 - (pose === 'cheer' ? Math.abs(Math.sin(frame / 4)) * 20 : 0);
	const s = (p.s ?? 1) * interpolate(enter, [0, 1], [0.3, 1]);
	const blink = frame % 75 < 3 ? 0.1 : 1;
	const lookUp = face === 'think' ? -8 : 0;
	const eye = (x: number) => (
		<g>
			{face === 'joy' ? (
				<path d={`M ${x - 18} -232 Q ${x} -256 ${x + 18} -232`} stroke={INK} strokeWidth={7} fill="none" strokeLinecap="round" />
			) : (
				<>
					<ellipse cx={x} cy={face === 'sus' ? -228 : -235} rx={face === 'shock' ? 24 : 20} ry={(face === 'shock' ? 28 : face === 'sus' ? 12 : 24) * blink} fill="#FFFFFF" stroke={INK} strokeWidth={4} />
					<circle cx={x + 3} cy={-232 + lookUp + (face === 'sus' ? 4 : 0)} r={face === 'shock' ? 7 : face === 'sus' ? 8 : 13} fill={INK} opacity={blink} />
					<circle cx={x + 8} cy={-240 + lookUp} r={4} fill="#FFFFFF" opacity={blink} />
					{face === 'sus' ? <line x1={x - 24} x2={x + 24} y1={-240} y2={-240} stroke={INK} strokeWidth={6} strokeLinecap="round" /> : null}
				</>
			)}
			<path d={`M ${x - 14} -268 L ${x + 16} -262`} stroke={INK} strokeWidth={6} strokeLinecap="round" />
		</g>
	);
	const wing = (side: -1 | 1) => {
		const a = (side < 0 ? target.l : target.r) + (side > 0 ? wiggle : 0);
		return (
			<g transform={`translate(${side * 78} -170) rotate(${a})`}>
				<path d={`M 0 0 C ${side * 34} 20, ${side * 30} 110, ${side * 4} 140 C ${-side * 20} 110, ${-side * 22} 30, 0 0 Z`} fill="#1B2140" stroke={INK} strokeWidth={6} />
				{side > 0 && pose === 'look' ? (
					<g transform="translate(0 140) rotate(-90)">
						<rect x={-14} y={-10} width={28} height={130} rx={6} fill="#C08A2E" stroke={INK} strokeWidth={5} />
						<rect x={-18} y={110} width={36} height={24} rx={6} fill="#8A5A2B" stroke={INK} strokeWidth={5} />
					</g>
				) : null}
			</g>
		);
	};
	return (
		<div style={{position: 'absolute', left: (p.x ?? 840) - 200, top: (p.y ?? 1250) - 400, width: 400, height: 420}}>
			<svg viewBox="-200 -380 400 420" width={400} height={420} style={{overflow: 'visible'}}>
				<g transform={`translate(0 ${bob}) scale(${(p.flip ? -1 : 1) * s} ${s})`}>
					<ellipse cx={0} cy={8} rx={90} ry={16} fill="#000000" opacity={0.3} />
					<ellipse cx={-34} cy={0} rx={30} ry={12} fill="#FF8A2B" stroke={INK} strokeWidth={5} />
					<ellipse cx={34} cy={0} rx={30} ry={12} fill="#FF8A2B" stroke={INK} strokeWidth={5} />
					{wing(-1)}
					<ellipse cx={0} cy={-120} rx={96} ry={118} fill="#1B2140" stroke={INK} strokeWidth={7} />
					<ellipse cx={0} cy={-98} rx={64} ry={86} fill="#F4F1EA" />
					<path d="M -46 -178 L 46 -178 L 0 -128 Z" fill="#1FB5A8" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
					<circle cx={0} cy={-240} r={80} fill="#1B2140" stroke={INK} strokeWidth={7} />
					<ellipse cx={0} cy={-232} rx={62} ry={50} fill="#F4F1EA" />
					{eye(-26)}
					{eye(26)}
					{/* beak: the lower half opens while Pip talks */}
					<g transform="translate(0 -206)">
						<path d={`M -32 0 Q 0 ${24 + mouth * 30} 32 0 Z`} fill="#E0482C" stroke={INK} strokeWidth={5} />
						<path d="M -34 2 C -30 -40, 30 -40, 34 2 Z" fill="#FF8A2B" stroke={INK} strokeWidth={5} />
						<path d="M -20 -10 C -10 -26, 10 -26, 20 -10" stroke="#FFC94A" strokeWidth={6} fill="none" />
						<path d="M -26 -2 L 26 -2" stroke="#3A4A8A" strokeWidth={5} />
					</g>
					{/* navigator cap with a compass badge */}
					<g transform="translate(6 -312) rotate(-10)">
						<path d="M -70 0 C -60 -50, 60 -50, 70 0 Z" fill="#14324F" stroke={INK} strokeWidth={6} />
						<rect x={-82} y={-6} width={164} height={18} rx={9} fill="#0E2238" stroke={INK} strokeWidth={5} />
						<circle cx={0} cy={-22} r={13} fill={GOLD} stroke={INK} strokeWidth={4} />
					</g>
					{wing(1)}
				</g>
			</svg>
		</div>
	);
};

// ============================================================ elements

const Appear: React.FC<{at?: string | number; kind?: 'pop' | 'rise' | 'left' | 'right' | 'drop' | 'fade' | 'none'; style?: React.CSSProperties; children: React.ReactNode}> = ({at, kind = 'pop', style, children}) => {
	const f = useAt(at, 0);
	const frame = useCurrentFrame();
	const p0 = useSpring(f, 13);
	if (frame < f) return null;
	if (kind === 'none') return <div style={{position: 'absolute', inset: 0, ...style}}>{children}</div>;
	const p = p0;
	const t =
		kind === 'pop'
			? `scale(${interpolate(p, [0, 1], [0.3, 1])})`
			: kind === 'rise'
			? `translateY(${interpolate(p, [0, 1], [500, 0])}px)`
			: kind === 'left'
			? `translateX(${interpolate(p, [0, 1], [-700, 0])}px)`
			: kind === 'right'
			? `translateX(${interpolate(p, [0, 1], [700, 0])}px)`
			: kind === 'drop'
			? `translateY(${interpolate(p, [0, 1], [-500, 0])}px)`
			: '';
	return <div style={{position: 'absolute', inset: 0, ...style, transform: t, opacity: Math.min(1, p * 1.6)}}>{children}</div>;
};

const Silhouette: React.FC<{e: Show}> = ({e}) => {
	const frame = useCurrentFrame();
	const f = useAt(e.at, 0);
	const breakF = e.breakAt ? useAt(e.breakAt) : Infinity; // eslint-disable-line react-hooks/rules-of-hooks
	const rim = e.rim ?? GOLD;
	const broken = frame >= breakF;
	const bp = broken ? interpolate(frame, [breakF, breakF + 18], [0, 1], clamp) : 0;
	const s = e.s ?? 0.6;
	const float = e.float ? Math.sin((frame - f) / 18) * 14 : 0;
	return (
		<Appear at={e.at} kind={e.from ?? 'rise'}>
			<svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
				<defs>
					<Glow id="eyeGlow" color={e.eyes ?? '#FF3B3B'} amount={7} />
					<Glow id={`rim${e.fig}`} color={rim} amount={e.glow ?? 14} />
				</defs>
				<g
					transform={`translate(${e.x ?? 540} ${(e.y ?? 1200) + float}) scale(${(e.flip ? -1 : 1) * s * (1 + bp * 0.4)} ${s * (1 + bp * 0.4)})`}
					filter={`url(#rim${e.fig})`}
					opacity={1 - bp}
				>
					<Figure fig={e.fig} eyes={e.eyes} frame={frame} rim={rim} />
				</g>
				{broken
					? Array.from({length: 16}).map((_, i) => {
							const a = (i / 16) * Math.PI * 2;
							const d = bp * (300 + rnd(i) * 300);
							return (
								<rect
									key={i}
									x={(e.x ?? 540) + Math.cos(a) * d}
									y={(e.y ?? 1200) - 350 * s + Math.sin(a) * d}
									width={40 + rnd(i + 3) * 50}
									height={30 + rnd(i + 6) * 40}
									fill="#1B1030"
									opacity={1 - bp}
									transform={`rotate(${bp * 200 * (rnd(i) - 0.5)} ${(e.x ?? 540) + Math.cos(a) * d} ${(e.y ?? 1200) + Math.sin(a) * d})`}
								/>
							);
					  })
					: null}
			</svg>
		</Appear>
	);
};

const IconEl: React.FC<{e: Show}> = ({e}) => {
	const frame = useCurrentFrame();
	const float = Math.sin(frame / 14 + (e.x ?? 0)) * 12;
	return (
		<Appear at={e.at} kind={e.from ?? 'pop'}>
			<svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
				<defs>
					<Glow id={`ic${e.name}`} color={e.glow ?? '#FFFFFF'} amount={12} />
				</defs>
				<g transform={`translate(${e.x ?? 540} ${(e.y ?? 800) + float}) scale(${e.s ?? 1}) rotate(${e.rot ?? 0})`} filter={`url(#ic${e.name})`}>
					<Icon name={e.name} frame={frame} />
				</g>
			</svg>
		</Appear>
	);
};

/** red ribbon + wax seal: CHAPTER 1132 */
const Chapter: React.FC<{e: Show}> = ({e}) => {
	const frame = useCurrentFrame();
	const f = useAt(e.at, 0);
	const p = useSpring(f, 9);
	if (frame < f) return null;
	return (
		<div style={{position: 'absolute', left: 0, width: 1080, top: e.y ?? 250, display: 'flex', justifyContent: 'center', transform: `scale(${interpolate(p, [0, 1], [2.2, 1])}) rotate(${e.rot ?? -3}deg)`, opacity: Math.min(1, p * 2)}}>
			<div style={{position: 'relative', background: 'linear-gradient(180deg, #C8352A, #8E1C17)', border: `6px solid ${INK}`, padding: '14px 70px 12px', boxShadow: '0 14px 0 rgba(0,0,0,0.35)', clipPath: 'polygon(0 0, 100% 0, 96% 50%, 100% 100%, 0 100%, 4% 50%)'}}>
				<div style={{fontFamily: SERIF, fontWeight: 900, fontSize: e.size ?? 58, letterSpacing: 6, color: '#FFF1D0', whiteSpace: 'nowrap'}}>{e.text}</div>
			</div>
		</div>
	);
};

/** epic title, word by word */
const Title: React.FC<{e: Show}> = ({e}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const f = useAt(e.at, 0);
	if (frame < f) return null;
	const words = String(e.text).split(' ');
	return (
		<div style={{position: 'absolute', left: 60, width: 960, top: e.y ?? 300, textAlign: 'center', lineHeight: 0.95}}>
			{words.map((w, i) => {
				const p = e.instant ? 1 : spring({frame: frame - f - i * 4, fps, config: {damping: 10, stiffness: 200, mass: 0.6}});
				return (
					<span
						key={i}
						style={{
							display: 'inline-block',
							margin: '0 14px',
							fontFamily: EPIC,
							fontSize: e.size ?? 130,
							color: e.color ?? GOLD,
							WebkitTextStroke: `${(e.size ?? 130) / 9}px ${INK}`,
							paintOrder: 'stroke fill',
							textShadow: '0 10px 0 rgba(0,0,0,0.45)',
							transform: `translateY(${interpolate(p, [0, 1], [80, 0])}px) scale(${interpolate(p, [0, 1], [0.4, 1])}) rotate(${(i % 2 ? 2 : -2) * (1 - p)}deg)`,
							opacity: Math.min(1, p * 2),
						}}
					>
						{w}
					</span>
				);
			})}
			{e.sub ? (
				<div style={{fontFamily: SERIF, fontWeight: 900, fontSize: 40, letterSpacing: 5, color: '#FFF1D0', marginTop: 14, WebkitTextStroke: `6px ${INK}`, paintOrder: 'stroke fill', opacity: interpolate(frame, [f + 8, f + 16], [0, 1], clamp)}}>
					{e.sub}
				</div>
			) : null}
		</div>
	);
};

/** parchment note that unrolls */
const Note: React.FC<{e: Show}> = ({e}) => {
	const frame = useCurrentFrame();
	const f = useAt(e.at, 0);
	const p = interpolate(frame, [f, f + 14], [0, 1], {...clamp, easing: Easing.out(Easing.back(1.4))});
	if (frame < f) return null;
	const w = e.w ?? 760;
	return (
		<div style={{position: 'absolute', left: (e.x ?? 540) - w / 2, top: e.y ?? 520, width: w, transform: `rotate(${e.rot ?? -2}deg) scaleY(${p})`, transformOrigin: 'top center'}}>
			<div style={{background: `linear-gradient(135deg, ${PAPER}, #D9BB7C)`, border: `6px solid ${BROWN}`, padding: '40px 46px', boxShadow: '0 24px 40px rgba(0,0,0,0.5)', clipPath: 'polygon(0 2%, 8% 0, 20% 2%, 35% 0, 50% 2%, 65% 0, 80% 2%, 92% 0, 100% 2%, 99% 50%, 100% 98%, 85% 100%, 70% 98%, 50% 100%, 30% 98%, 12% 100%, 0 98%, 1% 50%)'}}>
				<div style={{fontFamily: EPIC, fontSize: e.size ?? 84, color: BROWN, lineHeight: 1.05, textAlign: 'center'}}>{e.text}</div>
				{e.sign ? <div style={{fontFamily: SERIF, fontWeight: 900, fontSize: 30, color: '#7A4A1E', textAlign: 'right', marginTop: 18, letterSpacing: 2}}>{e.sign}</div> : null}
			</div>
		</div>
	);
};

/** big number or fact with a label */
const Stat: React.FC<{e: Show}> = ({e}) => (
	<Appear at={e.at} kind={e.from ?? 'pop'}>
		<div style={{position: 'absolute', left: (e.x ?? 540) - 300, width: 600, top: e.y ?? 600, textAlign: 'center'}}>
			<div style={{fontFamily: SERIF, fontWeight: 900, fontSize: 38, letterSpacing: 4, color: '#FFF1D0', WebkitTextStroke: `6px ${INK}`, paintOrder: 'stroke fill'}}>{e.label}</div>
			<div style={{fontFamily: EPIC, fontSize: e.size ?? 190, lineHeight: 1, color: e.color ?? GOLD, WebkitTextStroke: `20px ${INK}`, paintOrder: 'stroke fill', textShadow: '0 12px 0 rgba(0,0,0,0.45)'}}>{e.text}</div>
		</div>
	</Appear>
);

/** dashed route drawn across the scene with a ship sailing along it */
const Route: React.FC<{e: Show}> = ({e}) => {
	const frame = useCurrentFrame();
	const f = useAt(e.at, 0);
	const pts = e.pts as number[][];
	const p = interpolate(frame, [f, f + (e.dur ?? 40)], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)});
	const d = pts.map(([x, y], i) => `${i ? 'L' : 'M'} ${x} ${y}`).join(' ');
	let len = 0;
	const seg = pts.slice(1).map((q, i) => {
		const l = Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]);
		len += l;
		return l;
	});
	let rest = p * len;
	let pos = pts[0];
	for (let i = 0; i < seg.length; i++) {
		if (rest <= seg[i]) {
			const t = rest / seg[i];
			pos = [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t];
			break;
		}
		rest -= seg[i];
		pos = pts[i + 1];
	}
	return (
		<svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
			<path d={d} stroke="#7A4A1E" strokeWidth={6} fill="none" strokeDasharray="18 20" opacity={0.45} />
			<path d={d} stroke="#B3261E" strokeWidth={14} fill="none" strokeLinecap="round" strokeDasharray={`${p * len} ${len}`} />
			{e.end ? (
				<g transform={`translate(${pts[pts.length - 1][0]} ${pts[pts.length - 1][1]})`}>
					<path d="M -30 -30 L 30 30 M 30 -30 L -30 30" stroke="#B3261E" strokeWidth={14} strokeLinecap="round" />
				</g>
			) : null}
			<g transform={`translate(${pos[0]} ${pos[1]}) scale(0.16)`}>
				<Figure fig="ship" frame={frame} rim={GOLD} />
			</g>
		</svg>
	);
};

/** white impact flash + shockwave rings */
const Flash: React.FC<{e: Show}> = ({e}) => {
	const frame = useCurrentFrame();
	const f = useAt(e.at, 0);
	if (frame < f) return null;
	const t = frame - f;
	return (
		<>
			<AbsoluteFill style={{background: e.color ?? '#FFFBEA', opacity: interpolate(t, [0, 10], [0.9, 0], clamp)}} />
			<svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
				{[0, 6, 12].map((d, i) => {
					const r = interpolate(t - d, [0, 24], [0, 900], clamp);
					return <circle key={i} cx={e.x ?? 540} cy={e.y ?? 800} r={r} fill="none" stroke="#FFF3C4" strokeWidth={30 - i * 8} opacity={interpolate(t - d, [0, 24], [0.8, 0], clamp)} />;
				})}
			</svg>
		</>
	);
};

/** two clocks racing: "inside" slow, "outside" fast */
const Clocks: React.FC<{e: Show}> = ({e}) => {
	const frame = useCurrentFrame();
	const f = useAt(e.at, 0);
	const t = Math.max(0, frame - f);
	const clock = (x: number, speed: number, label: string, color: string, delayAt?: string) => (
		<Appear at={delayAt ?? e.at} kind="pop">
			<svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
				<g transform={`translate(${x} ${e.y ?? 760})`}>
					<circle r={170} fill="#F6E7C1" stroke={INK} strokeWidth={12} />
					<circle r={150} fill="none" stroke={color} strokeWidth={10} />
					{Array.from({length: 12}).map((_, i) => (
						<line key={i} x1={0} y1={-130} x2={0} y2={-112} stroke={INK} strokeWidth={8} transform={`rotate(${i * 30})`} />
					))}
					<line x1={0} y1={0} x2={0} y2={-80} stroke={INK} strokeWidth={14} strokeLinecap="round" transform={`rotate(${t * speed * 0.5})`} />
					<line x1={0} y1={0} x2={0} y2={-120} stroke={color} strokeWidth={9} strokeLinecap="round" transform={`rotate(${t * speed * 6})`} />
					<circle r={14} fill={INK} />
					<text y={250} textAnchor="middle" fontFamily={SERIF} fontWeight={900} fontSize={46} fill="#FFF1D0" stroke={INK} strokeWidth={8} paintOrder="stroke">
						{label}
					</text>
				</g>
			</svg>
		</Appear>
	);
	return (
		<>
			{clock(290, 0.4, e.left ?? 'ELBAPH', '#1FB5A8')}
			{clock(790, 4, e.right ?? 'OUTSIDE', '#E0482C', e.rightAt)}
		</>
	);
};

/** stamp across the screen: THEORY, NOT CONFIRMED */
const Stamp: React.FC<{e: Show}> = ({e}) => {
	const frame = useCurrentFrame();
	const f = useAt(e.at, 0);
	const p = useSpring(f, 8);
	if (frame < f) return null;
	return (
		<div style={{position: 'absolute', left: 0, width: 1080, top: e.y ?? 700, display: 'flex', justifyContent: 'center'}}>
			<div style={{transform: `rotate(${e.rot ?? -10}deg) scale(${interpolate(p, [0, 1], [2.6, 1])})`, opacity: Math.min(1, p * 2), border: `12px solid ${e.color ?? '#E0482C'}`, borderRadius: 24, padding: '8px 40px', background: 'rgba(7,7,15,0.7)', textAlign: 'center'}}>
				<div style={{fontFamily: EPIC, fontSize: e.size ?? 120, color: e.color ?? '#E0482C', lineHeight: 1}}>{e.text}</div>
				{e.sub ? <div style={{fontFamily: SERIF, fontWeight: 900, fontSize: 34, color: '#FFF1D0', letterSpacing: 3}}>{e.sub}</div> : null}
			</div>
		</div>
	);
};

const EL: Record<string, React.FC<{e: Show}>> = {sil: Silhouette, icon: IconEl, chapter: Chapter, title: Title, note: Note, stat: Stat, route: Route, flash: Flash, clocks: Clocks, stamp: Stamp};

// ============================================================ the scene

export const SagaView: React.FC<{s: Show}> = ({s}) => {
	const frame = useCurrentFrame();
	const {scene} = useScene();
	const Bg = BGS[s.bg ?? 'sea'] ?? SeaBg;
	const cam = s.cam ?? {};
	const p = interpolate(frame, [0, scene.dur], [0, 1], {...clamp, easing: Easing.inOut(Easing.sin)});
	const z = (cam.z0 ?? 1.04) + ((cam.z1 ?? 1.12) - (cam.z0 ?? 1.04)) * p;
	const x = (cam.x0 ?? 0) + ((cam.x1 ?? 0) - (cam.x0 ?? 0)) * p;
	const y = (cam.y0 ?? 0) + ((cam.y1 ?? 0) - (cam.y0 ?? 0)) * p;
	// screen shake after any flash
	const flashes = ((s.els ?? []) as Show[]).filter((e) => e.k === 'flash');
	let shake = 0;
	const {lead} = useScene();
	for (const fl of flashes) {
		const f = cueFrame(scene, lead, fl.at, 0);
		if (frame >= f && frame < f + 16) shake = Math.sin((frame - f) * 2.4) * (16 - (frame - f)) * 2.2;
	}
	const world = ((s.els ?? []) as Show[]).filter((e) => !e.screen);
	const screen = ((s.els ?? []) as Show[]).filter((e) => e.screen);
	return (
		<AbsoluteFill style={{overflow: 'hidden', background: INK}}>
			<AbsoluteFill style={{transform: `translate(${shake + x}px, ${y + shake * 0.4}px) scale(${z})`}}>
				<Bg />
				<Particles bg={s.bg ?? 'sea'} />
				{world.map((e, i) => {
					const C = EL[e.k];
					return C ? <C key={i} e={e} /> : null;
				})}
			</AbsoluteFill>
			{/* cinematic vignette */}
			<AbsoluteFill style={{background: 'radial-gradient(ellipse 75% 60% at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.55) 100%)'}} />
			{screen.map((e, i) => {
				const C = EL[e.k];
				return C ? <C key={`s${i}`} e={e} /> : null;
			})}
			{s.pip ? <Pip p={s.pip} /> : null}
		</AbsoluteFill>
	);
};
