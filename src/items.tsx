import React from 'react';

// Simple flat props drawn in code, centred on (0,0), about 100 px tall at scale 1.
const O = '#0B0B14'; // outline
const SW = 6;

export type ItemProps = {name: string; scale?: number; accent?: string; accent2?: string; level?: number};

export const Item: React.FC<ItemProps> = ({name, scale = 1, accent = '#FF4D4D', accent2 = '#FFC93C', level = 1}) => {
	const g = (children: React.ReactNode) => <g transform={`scale(${scale})`}>{children}</g>;
	switch (name) {
		case 'shake':
			return g(
				<>
					<rect x={-30} y={-48} width={60} height={96} rx={14} fill={accent2} stroke={O} strokeWidth={SW} />
					<rect x={-24} y={-66} width={48} height={22} rx={6} fill={accent} stroke={O} strokeWidth={SW} />
					<rect x={-30} y={-12} width={60} height={30} fill="#FFFFFF" stroke={O} strokeWidth={SW} />
					<text x={0} y={10} textAnchor="middle" fontFamily="Arial Black, Arial" fontWeight={900} fontSize={20} fill={O}>
						PRO
					</text>
				</>
			);
		case 'glass': {
			// glass of water; level 0..1
			const top = -45 + (1 - level) * 80;
			return g(
				<>
					<path d="M -32 -50 L 32 -50 L 24 50 L -24 50 Z" fill="rgba(255,255,255,0.12)" stroke={O} strokeWidth={SW} />
					<path d={`M ${-32 + (top + 50) * 0.08} ${top} L ${32 - (top + 50) * 0.08} ${top} L 24 47 L -24 47 Z`} fill="#6EC8FF" opacity={0.85} />
				</>
			);
		}
		case 'beer': {
			// generic beer mug with foam (no brand); level 0..1
			const top = -32 + (1 - level) * 72;
			return g(
				<>
					<path d="M 30 -22 C 62 -22 62 30 30 30" fill="none" stroke={O} strokeWidth={SW * 2.4} strokeLinecap="round" />
					<path d="M 30 -22 C 54 -22 54 30 30 30" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth={SW * 0.9} strokeLinecap="round" />
					<rect x={-34} y={-40} width={68} height={92} rx={8} fill="rgba(255,255,255,0.14)" stroke={O} strokeWidth={SW} />
					<rect x={-29} y={top} width={58} height={47 - top} rx={4} fill="#F2B233" />
					<path d="M -18 0 L -18 38 M 0 6 L 0 40 M 18 -2 L 18 36" stroke="#FFD66B" strokeWidth={4} strokeLinecap="round" opacity={0.8} />
					{level > 0.2 ? (
						<path d={`M -38 ${top + 4} C -40 ${top - 22} -16 ${top - 30} -4 ${top - 18} C 6 ${top - 34} 34 ${top - 26} 38 ${top + 4} Z`} fill="#FFFFFF" stroke={O} strokeWidth={SW} strokeLinejoin="round" />
					) : null}
					<rect x={-34} y={-40} width={68} height={92} rx={8} fill="none" stroke={O} strokeWidth={SW} />
				</>
			);
		}
		case 'milk':
			return g(
				<>
					<path d="M -32 -30 L 0 -60 L 32 -30 L 32 55 L -32 55 Z" fill="#FFFFFF" stroke={O} strokeWidth={SW} strokeLinejoin="round" />
					<rect x={-32} y={-5} width={64} height={30} fill="#4DA3FF" />
					<path d="M -32 -30 L 0 -60 L 32 -30 L 32 55 L -32 55 Z" fill="none" stroke={O} strokeWidth={SW} strokeLinejoin="round" />
				</>
			);
		case 'egg':
			// fried whole egg: white with a yellow yolk (03/12/2026)
			return g(
				<>
					<path d="M -60 -6 Q -66 -44 -26 -50 Q 4 -70 36 -46 Q 70 -40 62 -2 Q 70 36 30 44 Q 0 62 -30 44 Q -66 40 -60 -6 Z" fill="#FFFFFF" stroke={O} strokeWidth={SW} strokeLinejoin="round" />
					<circle cx={4} cy={-2} r={24} fill="#FFC21A" stroke={O} strokeWidth={5} />
					<circle cx={-4} cy={-10} r={7} fill="#FFFFFF" opacity={0.7} />
				</>,
			);
		case 'eggwhite':
			// egg white only: same white shape, no yolk (03/12/2026)
			return g(
				<>
					<path d="M -60 -6 Q -66 -44 -26 -50 Q 4 -70 36 -46 Q 70 -40 62 -2 Q 70 36 30 44 Q 0 62 -30 44 Q -66 40 -60 -6 Z" fill="#FFFFFF" stroke={O} strokeWidth={SW} strokeLinejoin="round" />
					<path d="M -20 -18 Q 0 -30 22 -16" fill="none" stroke="#DDE3EE" strokeWidth={6} strokeLinecap="round" />
				</>,
			);
		case 'banana':
			// ripe banana, curved, with brown tips (05/12/2026)
			return g(
				<>
					<path d="M -58 -40 Q -44 40 30 46 Q 58 46 64 30 Q 30 30 4 10 Q -26 -16 -40 -46 Z" fill="#FFD43B" stroke={O} strokeWidth={SW} strokeLinejoin="round" />
					<path d="M -40 -30 Q -20 20 34 36" fill="none" stroke="#E8B10F" strokeWidth={5} strokeLinecap="round" />
					<path d="M -64 -52 L -52 -38 L -40 -46 L -50 -60 Z" fill="#6B4A1E" stroke={O} strokeWidth={5} strokeLinejoin="round" />
					<circle cx={62} cy={36} r={6} fill="#6B4A1E" stroke={O} strokeWidth={4} />
				</>,
			);
		case 'sportsdrink':
			// generic sports drink bottle, no brand (05/12/2026)
			return g(
				<>
					<rect x={-14} y={-66} width={28} height={16} rx={4} fill={accent} stroke={O} strokeWidth={SW} />
					<path d="M -26 -50 L 26 -50 L 30 -30 Q 22 -10 30 10 L 30 54 Q 30 60 24 60 L -24 60 Q -30 60 -30 54 L -30 10 Q -22 -10 -30 -30 Z" fill="#43D9FF" stroke={O} strokeWidth={SW} strokeLinejoin="round" />
					<rect x={-30} y={4} width={60} height={30} fill="#FFFFFF" stroke={O} strokeWidth={5} />
					<path d="M -14 26 L -2 10 L 0 20 L 14 8" fill="none" stroke={accent} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
				</>,
			);
		case 'clock':
			return g(
				<>
					<circle r={52} fill="#FFFFFF" stroke={O} strokeWidth={SW} />
					{Array.from({length: 12}).map((_, i) => (
						<line
							key={i}
							x1={Math.sin((i * Math.PI) / 6) * 40}
							y1={-Math.cos((i * Math.PI) / 6) * 40}
							x2={Math.sin((i * Math.PI) / 6) * 46}
							y2={-Math.cos((i * Math.PI) / 6) * 46}
							stroke={O}
							strokeWidth={4}
						/>
					))}
					<line x1={0} y1={0} x2={0} y2={-34} stroke={O} strokeWidth={7} strokeLinecap="round" />
					<line x1={0} y1={0} x2={22} y2={8} stroke={accent} strokeWidth={7} strokeLinecap="round" />
					<circle r={6} fill={O} />
				</>
			);
		case 'hourglass':
			return g(
				<>
					<rect x={-40} y={-62} width={80} height={12} rx={4} fill={accent} stroke={O} strokeWidth={SW} />
					<rect x={-40} y={50} width={80} height={12} rx={4} fill={accent} stroke={O} strokeWidth={SW} />
					<path d="M -30 -50 L 30 -50 L 4 0 L 30 50 L -30 50 L -4 0 Z" fill="rgba(255,255,255,0.18)" stroke={O} strokeWidth={SW} strokeLinejoin="round" />
					<path d={`M ${-18 * level} -30 L ${18 * level} -30 L 2 0 L -2 0 Z`} fill={accent2} />
					<path d={`M -26 48 L 26 48 L ${8 + 14 * (1 - level)} ${48 - 26 * (1 - level)} L ${-8 - 14 * (1 - level)} ${48 - 26 * (1 - level)} Z`} fill={accent2} />
				</>
			);
		case 'paper':
			return g(
				<>
					<path d="M -44 -58 L 24 -58 L 44 -38 L 44 58 L -44 58 Z" fill="#FFFFFF" stroke={O} strokeWidth={SW} strokeLinejoin="round" />
					{[-30, -14, 2, 18, 34].map((y, i) => (
						<line key={y} x1={-30} x2={i === 4 ? 4 : 30} y1={y} y2={y} stroke="#9AA3C7" strokeWidth={6} strokeLinecap="round" />
					))}
				</>
			);
		case 'barbell':
			return g(
				<>
					<rect x={-110} y={-5} width={220} height={10} rx={5} fill="#C9CEDF" stroke={O} strokeWidth={4} />
					{[-1, 1].map((s) => (
						<g key={s}>
							<rect x={s * 78 - 9} y={-40} width={18} height={80} rx={5} fill={accent} stroke={O} strokeWidth={SW} />
							<rect x={s * 98 - 7} y={-28} width={14} height={56} rx={4} fill={accent} stroke={O} strokeWidth={SW} />
						</g>
					))}
				</>
			);
		case 'dumbbell':
			// hex dumbbell (02/12/2026)
			return g(
				<>
					<rect x={-46} y={-6} width={92} height={12} rx={5} fill="#C9CEDF" stroke={O} strokeWidth={4} />
					<rect x={-14} y={-8} width={28} height={16} rx={4} fill="#8C93AE" />
					{[-1, 1].map((s) => (
						<g key={s}>
							<path d={`M ${s * 44} -30 L ${s * 64} -30 L ${s * 72} 0 L ${s * 64} 30 L ${s * 44} 30 L ${s * 36} 0 Z`} fill="#2B2F44" stroke={O} strokeWidth={SW} strokeLinejoin="round" />
							<path d={`M ${s * 46} -24 L ${s * 60} -24 L ${s * 64} -8`} stroke={accent} strokeWidth={5} fill="none" strokeLinecap="round" opacity={0.9} />
						</g>
					))}
				</>
			);
		case 'glucose':
			// glucose molecule: hexagon ring (02/12/2026)
			return g(
				<>
					<path d="M 0 -40 L 35 -20 L 35 20 L 0 40 L -35 20 L -35 -20 Z" fill="#FFC93C" stroke={O} strokeWidth={SW} strokeLinejoin="round" />
					<circle cx={0} cy={0} r={12} fill="#FFFFFF" stroke={O} strokeWidth={4} />
					<line x1={35} y1={-20} x2={54} y2={-32} stroke={O} strokeWidth={5} />
					<circle cx={58} cy={-35} r={8} fill="#FF7A8A" stroke={O} strokeWidth={4} />
				</>
			);
		case 'chicken':
			return g(
				<>
					<path d="M 18 18 L 40 40" stroke="#FFF3E0" strokeWidth={16} strokeLinecap="round" />
					<circle cx={44} cy={44} r={9} fill="#FFF3E0" stroke={O} strokeWidth={4} />
					<circle cx={36} cy={50} r={9} fill="#FFF3E0" stroke={O} strokeWidth={4} />
					<ellipse cx={-6} cy={-6} rx={46} ry={38} transform="rotate(45)" fill="#C9792E" stroke={O} strokeWidth={SW} />
				</>
			);
		case 'check':
			return g(
				<>
					<circle r={50} fill="#3DDC84" stroke={O} strokeWidth={SW} />
					<path d="M -22 2 L -6 18 L 24 -16" fill="none" stroke="#FFFFFF" strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" />
				</>
			);
		case 'cross':
			return g(
				<>
					<circle r={50} fill={accent} stroke={O} strokeWidth={SW} />
					<path d="M -20 -20 L 20 20 M 20 -20 L -20 20" stroke="#FFFFFF" strokeWidth={12} strokeLinecap="round" />
				</>
			);
		case 'man':
			return g(
				<>
					<circle cx={0} cy={-34} r={20} fill="#FFFFFF" stroke={O} strokeWidth={SW} />
					<path d="M -32 50 Q -32 -6 0 -6 Q 32 -6 32 50 Z" fill="#FFFFFF" stroke={O} strokeWidth={SW} />
				</>
			);
		case 'plate':
			return g(
				<>
					<ellipse rx={62} ry={26} fill="#FFFFFF" stroke={O} strokeWidth={SW} />
					<ellipse rx={40} ry={15} fill="#EEF0F7" />
					<ellipse cx={-12} cy={-6} rx={18} ry={10} fill="#C9792E" />
					<ellipse cx={14} cy={-4} rx={14} ry={9} fill="#3DDC84" />
				</>
			);
		case 'trash':
			return g(
				<>
					<path d="M -46 -40 L 46 -40 L 38 62 L -38 62 Z" fill="#8C96B0" stroke={O} strokeWidth={SW} strokeLinejoin="round" />
					{[-20, 0, 20].map((x) => (
						<line key={x} x1={x} x2={x * 0.85} y1={-26} y2={50} stroke={O} strokeWidth={4} opacity={0.5} />
					))}
					<rect x={-56} y={-56} width={112} height={18} rx={8} fill="#A9B2C8" stroke={O} strokeWidth={SW} transform={`rotate(${-18 * level} -56 -38)`} />
				</>
			);
		case 'bigplate':
			return g(
				<>
					<ellipse cy={30} rx={110} ry={34} fill="#FFFFFF" stroke={O} strokeWidth={SW} />
					<ellipse cx={-40} cy={0} rx={46} ry={34} fill="#C9792E" stroke={O} strokeWidth={5} />
					<ellipse cx={20} cy={-14} rx={50} ry={36} fill="#D98A3A" stroke={O} strokeWidth={5} />
					<ellipse cx={58} cy={10} rx={40} ry={28} fill="#C9792E" stroke={O} strokeWidth={5} />
					<ellipse cx={-6} cy={-50} rx={36} ry={26} fill="#E09A4A" stroke={O} strokeWidth={5} />
					<circle cx={-70} cy={22} r={14} fill="#3DDC84" stroke={O} strokeWidth={4} />
				</>
			);
		case 'brick':
			return g(
				<>
					<rect x={-40} y={-24} width={80} height={48} rx={14} fill="#E2324F" stroke={O} strokeWidth={SW} />
					{[-20, 0, 20].map((x) => (
						<line key={x} x1={x} x2={x} y1={-16} y2={16} stroke="#B3203F" strokeWidth={5} />
					))}
				</>
			);
		case 'aa': {
			// amino acid: little chain of beads
			const cols = [accent2, '#46D7FF', '#3DDC84'];
			return g(
				<>
					<line x1={-34} y1={0} x2={34} y2={0} stroke={O} strokeWidth={8} />
					{[-30, 0, 30].map((x, i) => (
						<circle key={x} cx={x} cy={i === 1 ? -6 : 4} r={17} fill={cols[i]} stroke={O} strokeWidth={5} />
					))}
				</>
			);
		}
		case 'phone':
		case 'phoneleak':
			// smartphone playing a video; "phoneleak" = blurry, watermarked copy
			return g(
				<>
					<rect x={-42} y={-80} width={84} height={160} rx={14} fill="#14151C" stroke={O} strokeWidth={SW} />
					<rect x={-34} y={-66} width={68} height={128} rx={6} fill={name === 'phoneleak' ? '#5A4A7A' : '#2A1650'} />
					{name === 'phoneleak' ? (
						<>
							{[[-14, -30, '#C2367E'], [12, 0, '#FF9A3D'], [-8, 28, '#3CF0FF']].map(([x, y, col], i) => (
								<circle key={i} cx={x as number} cy={y as number} r={22} fill={col as string} opacity={0.55} />
							))}
							{Array.from({length: 6}).map((_, i) => (
								<rect key={`p${i}`} x={-34 + (i % 3) * 23} y={-66 + Math.floor(i / 3) * 64} width={23} height={64} fill={i % 2 ? '#FFFFFF' : '#000000'} opacity={0.08} />
							))}
							<text x={0} y={6} textAnchor="middle" fontFamily="Arial Black, Arial" fontWeight={900} fontSize={20} fill="#FFFFFF" opacity={0.8} transform="rotate(-30)">
								LEAK
							</text>
						</>
					) : (
						<>
							<circle cx={-10} cy={-24} r={20} fill={accent} opacity={0.8} />
							<circle cx={14} cy={20} r={24} fill={accent2} opacity={0.7} />
							<path d="M -10 -12 L 14 0 L -10 12 Z" fill="#FFFFFF" />
						</>
					)}
					<rect x={-12} y={-76} width={24} height={6} rx={3} fill="#3A3D4A" />
				</>
			);
		case 'trophy':
			return g(
				<>
					<path d="M -34 -40 Q -64 -40 -60 -12 Q -56 10 -26 12" stroke="#E0A21B" strokeWidth={10} fill="none" />
					<path d="M 34 -40 Q 64 -40 60 -12 Q 56 10 26 12" stroke="#E0A21B" strokeWidth={10} fill="none" />
					<path d="M -40 -52 L 40 -52 Q 40 22 0 30 Q -40 22 -40 -52 Z" fill="#FFD23C" stroke={O} strokeWidth={SW} strokeLinejoin="round" />
					<rect x={-8} y={28} width={16} height={18} fill="#E0A21B" stroke={O} strokeWidth={5} />
					<rect x={-32} y={44} width={64} height={18} rx={4} fill="#5A3A22" stroke={O} strokeWidth={5} />
					<path d="M 0 -38 L 6 -24 L 21 -23 L 9 -14 L 13 0 L 0 -8 L -13 0 L -9 -14 L -21 -23 L -6 -24 Z" fill="#FFFFFF" />
				</>
			);
		case 'redbutton':
			// big "publish" button; level < 1 = pressed
			return g(
				<>
					<rect x={-60} y={10} width={120} height={36} rx={10} fill="#3A3D4A" stroke={O} strokeWidth={SW} />
					<ellipse cx={0} cy={level < 1 ? 14 : 4} rx={46} ry={level < 1 ? 14 : 26} fill="#E8283C" stroke={O} strokeWidth={SW} />
					<path d={`M -10 ${level < 1 ? 6 : -8} L 14 ${level < 1 ? 14 : 2} L -10 ${level < 1 ? 22 : 12} Z`} fill="#FFFFFF" />
				</>
			);
		case 'creatine':
			// tub of creatine powder ("Cr" works in every language)
			return g(
				<>
					<rect x={-40} y={-40} width={80} height={96} rx={10} fill="#FFFFFF" stroke={O} strokeWidth={SW} />
					<rect x={-40} y={-6} width={80} height={40} fill={accent2} stroke={O} strokeWidth={SW} />
					<text x={0} y={25} textAnchor="middle" fontFamily="Arial Black, Arial" fontWeight={900} fontSize={34} fill={O}>
						Cr
					</text>
					<rect x={-46} y={-62} width={92} height={26} rx={8} fill={accent} stroke={O} strokeWidth={SW} />
				</>
			);
		case 'scoop':
			// measuring scoop full of white powder
			return g(
				<>
					<rect x={14} y={-8} width={58} height={14} rx={7} fill={accent} stroke={O} strokeWidth={SW} />
					<path d="M -42 -6 Q -10 -44 22 -6 Z" fill="#FFFFFF" stroke={O} strokeWidth={SW} strokeLinejoin="round" />
					<path d="M -44 -6 L 24 -6 L 18 30 Q -10 44 -38 30 Z" fill={accent} stroke={O} strokeWidth={SW} strokeLinejoin="round" />
				</>
			);
		case 'console':
			// generic games console (no real brand shapes or logos)
			return g(
				<>
					<rect x={-34} y={-64} width={68} height={124} rx={14} fill="#F2F3F7" stroke={O} strokeWidth={SW} />
					<rect x={-10} y={-64} width={20} height={124} fill="#1B1D26" stroke={O} strokeWidth={SW} />
					<circle cx={0} cy={-46} r={5} fill={accent2} />
					<rect x={-30} y={58} width={60} height={10} rx={4} fill="#3A3D4A" stroke={O} strokeWidth={4} />
				</>
			);
		case 'storage': {
			// storage bar; level 0..1 = how full it is
			const w = 220 * Math.max(0, Math.min(1, level));
			return g(
				<>
					<rect x={-118} y={-34} width={236} height={68} rx={14} fill="#1B1D26" stroke={O} strokeWidth={SW} />
					<rect x={-110} y={-26} width={w} height={52} rx={8} fill={level > 0.85 ? '#E8283C' : accent} />
					<rect x={118} y={-14} width={12} height={28} rx={3} fill="#1B1D26" stroke={O} strokeWidth={4} />
				</>
			);
		}
		case 'gamecase':
			return g(
				<>
					<rect x={-34} y={-46} width={68} height={92} rx={6} fill={accent} stroke={O} strokeWidth={SW} />
					<rect x={-24} y={-34} width={48} height={42} rx={4} fill={accent2} />
					<rect x={-24} y={18} width={48} height={7} rx={3} fill="#FFFFFF" opacity={0.8} />
					<rect x={-24} y={30} width={32} height={7} rx={3} fill="#FFFFFF" opacity={0.8} />
				</>
			);
		case 'kidney':
			return g(
				<>
					<path
						d="M 0 -52 C 45 -52 62 -10 52 20 C 42 52 0 60 -26 45 C -46 33 -40 14 -22 8 C -8 2 -10 -12 -24 -18 C -44 -27 -36 -52 0 -52 Z"
						fill="#C9506E"
						stroke={O}
						strokeWidth={SW}
						strokeLinejoin="round"
					/>
					<path d="M 14 -38 C 34 -34 44 -16 42 4" stroke="#FFFFFF" strokeWidth={7} strokeLinecap="round" fill="none" opacity={0.55} />
				</>
			);
		default:
			return null;
	}
};
