import React from 'react';
import {Composition} from 'remotion';
import {Avatar, Banner, BrandProps} from './Brand';
import {ClipOverlay, ClipOverlayProps} from './ClipOverlay';
import {Short} from './Short';
import {ShortProps} from './types';

const empty: ShortProps = {
	channel: {
		id: 'demo',
		name: 'DEMO',
		lang: 'es',
		colors: {bg1: '#090C1A', bg2: '#1A1033', accent: '#FF4D4D', accent2: '#FFC93C', text: '#FFFFFF', dim: '#9AA3C7'},
		mascot: 'gym',
		follow: 'SÍGUEME',
	},
	scenes: [],
	total: 60,
	music: null,
	subs: [],
	lead: 4,
};

const overlay: ClipOverlayProps = {channel: empty.channel, total: 60, comments: [], layout: {mascotX: 170, mascotY: 1480, scale: 0.56, bubble: {x: 300, y: 1130, w: 620}}};

// One generic composition: the video is fully described by the props that tools/make.py builds
const brand: BrandProps = {channel: empty.channel, title: 'DEMO', tagline: ''};

export const RemotionRoot: React.FC = () => (
	<>
		<Composition
			id="Short"
			component={Short}
			width={1080}
			height={1920}
			fps={30}
			durationInFrames={60}
			defaultProps={empty}
			calculateMetadata={({props}) => ({durationInFrames: Math.max(1, props.total)})}
		/>
		<Composition
			id="ClipOverlay"
			component={ClipOverlay}
			width={1080}
			height={1920}
			fps={30}
			durationInFrames={60}
			defaultProps={overlay}
			calculateMetadata={({props}) => ({durationInFrames: Math.max(1, props.total)})}
		/>
		{/* channel artwork (stills) */}
		<Composition id="Avatar" component={Avatar} width={800} height={800} fps={30} durationInFrames={30} defaultProps={brand} />
		<Composition id="Banner" component={Banner} width={2560} height={1440} fps={30} durationInFrames={30} defaultProps={brand} />
	</>
);
