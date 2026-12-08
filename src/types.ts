export type Word = {text: string; start: number; end: number};

export type Colors = {
	bg1: string;
	bg2: string;
	accent: string;
	accent2: string;
	text: string;
	dim: string;
};

export type Channel = {
	id: string;
	name: string;
	lang: string;
	colors: Colors;
	mascot: string;
	follow: string;
	scenery?: string; // backdrop drawn in src/scenery.tsx ("gym", ...)
};

// `show` is the scene's visual description from guion.json (free-form per scene type)
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Show = {type: string; [k: string]: any};

export type SceneData = {
	say: string;
	show: Show;
	words: Word[];
	audio: string;
	from: number; // first frame of the scene in the video
	dur: number; // frames
};

export type Sub = {words: string[]; show: string};

export type ShortProps = {
	channel: Channel;
	scenes: SceneData[];
	total: number;
	music: string | null;
	subs: Sub[];
	lead: number;
};
