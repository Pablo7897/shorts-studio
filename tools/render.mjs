// Bundles the Remotion project ONCE and renders one or several jobs with the same serveUrl.
// Run from the short work folder (%TEMP%\ss) by tools/make.py — not meant to be called by hand.
// usage: node tools/render.mjs stills  <props.json> <outDir> <f1,f2,...>
//        node tools/render.mjs video   <props.json> <out.mp4>
//        node tools/render.mjs brand   <props.json> <outDir>
//        node tools/render.mjs overlay <props.json> <out.webm>      (overlay-still <props> <out.png> <frame>)
//        node tools/render.mjs batch   <jobs.json>                  [{mode, props, out, frames}, ...]
//
// Disk hygiene (02/12/2026): Remotion copies the whole publicDir into every bundle folder. Before, each
// render left a `remotion-webpack-bundle-*` folder in %TEMP% with a full copy of public/ (and of every old
// voice/music build), so the disk filled up. Now:
//   1. the bundle goes to a known folder (env SS_BUNDLE_DIR, or %TEMP%\ss\_bundles\<id>) ...
//   2. ... built from a SLIM public folder: only sfx/ plus the files the props actually reference
//      (this video's voice + music, the GTA photos it uses), hard-linked, so it weighs a few MB;
//   3. both folders are deleted in `finally`, and also on Ctrl+C / kill signals.
// tools/make.py also deletes them (try/finally) and sweeps stale ones from crashed runs.
import fs from 'node:fs';
import path from 'node:path';
import {bundle} from '@remotion/bundler';
import {renderMedia, renderStill, selectComposition} from '@remotion/renderer';

const [, , mode, propsPath, out, frameList] = process.argv;
const PUBLIC = path.resolve('public');
const id = `${process.pid}-${Date.now()}`;
const bundleDir = process.env.SS_BUNDLE_DIR || path.resolve('_bundles', id);
const slimDir = process.env.SS_SLIM_PUBLIC || path.resolve('_pub', id);

const jobs =
	mode === 'batch'
		? JSON.parse(fs.readFileSync(propsPath, 'utf8'))
		: [{mode, props: propsPath, out, frames: frameList}];
for (const j of jobs) j.inputProps = JSON.parse(fs.readFileSync(j.props, 'utf8'));

const rm = (p) => {
	try {
		fs.rmSync(p, {recursive: true, force: true, maxRetries: 3});
	} catch {
		/* best effort */
	}
};
let cleaned = false;
const cleanup = () => {
	if (cleaned) return;
	cleaned = true;
	rm(bundleDir);
	rm(slimDir);
};
for (const sig of ['SIGINT', 'SIGTERM', 'SIGBREAK', 'SIGHUP']) {
	process.on(sig, () => {
		cleanup();
		process.exit(130);
	});
}
process.on('exit', cleanup);

/** copy (hard link when possible) a public file into the slim folder */
const place = (rel) => {
	const src = path.join(PUBLIC, rel);
	const dst = path.join(slimDir, rel);
	if (!fs.existsSync(src) || !fs.statSync(src).isFile() || fs.existsSync(dst)) return;
	fs.mkdirSync(path.dirname(dst), {recursive: true});
	try {
		fs.linkSync(src, dst);
	} catch {
		fs.copyFileSync(src, dst);
	}
};

const buildSlimPublic = () => {
	fs.mkdirSync(slimDir, {recursive: true});
	if (fs.existsSync(path.join(PUBLIC, 'sfx'))) for (const f of fs.readdirSync(path.join(PUBLIC, 'sfx'))) place(`sfx/${f}`);
	const walk = (v) => {
		if (typeof v === 'string') {
			if (v.length < 300 && /\.[a-z0-9]{2,4}$/i.test(v)) place(v.replace(/^\/+/, ''));
		} else if (Array.isArray(v)) v.forEach(walk);
		else if (v && typeof v === 'object') Object.values(v).forEach(walk);
	};
	for (const j of jobs) walk(j.inputProps);
};

const sizeMB = (dir) => {
	let n = 0;
	const go = (d) => {
		for (const e of fs.readdirSync(d, {withFileTypes: true})) {
			const p = path.join(d, e.name);
			if (e.isDirectory()) go(p);
			else n += fs.statSync(p).size;
		}
	};
	try {
		go(dir);
	} catch {
		/* ignore */
	}
	return (n / 1048576).toFixed(1);
};

// WebGL for the 3D elements (src/three3d.tsx, 03/12/2026). 'angle' is what Remotion recommends for three.js.
const chromiumOptions = {gl: 'angle'};

const runJob = async (serveUrl, j) => {
	const {inputProps} = j;
	if (j.mode === 'brand') {
		fs.mkdirSync(j.out, {recursive: true});
		for (const [cid, file] of [['Avatar', 'avatar.png'], ['Banner', 'banner.png']]) {
			const comp = await selectComposition({chromiumOptions, serveUrl, id: cid, inputProps});
			await renderStill({chromiumOptions, composition: comp, serveUrl, inputProps, frame: 20, output: path.join(j.out, file)});
		}
		console.log('brand ok');
		return;
	}
	if (j.mode === 'overlay' || j.mode === 'overlay-still') {
		// transparent mascot layer for streamer clips (tools/clipshort.py)
		const comp = await selectComposition({chromiumOptions, serveUrl, id: 'ClipOverlay', inputProps});
		if (j.mode === 'overlay-still') {
			await renderStill({chromiumOptions, composition: comp, serveUrl, inputProps, frame: Number(j.frames), output: j.out, imageFormat: 'png'});
		} else {
			await renderMedia({chromiumOptions, composition: comp, serveUrl, inputProps, codec: 'vp8', imageFormat: 'png', pixelFormat: 'yuva420p', outputLocation: j.out});
		}
		console.log('overlay ok');
		return;
	}
	const composition = await selectComposition({chromiumOptions, serveUrl, id: 'Short', inputProps});
	if (j.mode === 'stills') {
		fs.mkdirSync(j.out, {recursive: true});
		const frames = String(j.frames).split(',').map(Number);
		for (let i = 0; i < frames.length; i++) {
			await renderStill({chromiumOptions, composition, serveUrl, inputProps, frame: frames[i], output: path.join(j.out, `f${String(i).padStart(3, '0')}.png`), scale: j.scale ?? 0.5});
			process.stdout.write('.');
		}
		console.log(' stills ok');
		return;
	}
	let last = -1;
	await renderMedia({
		chromiumOptions,
		composition,
		serveUrl,
		inputProps,
		codec: 'h264',
		crf: 19,
		outputLocation: j.out,
		onProgress: ({progress}) => {
			const p = Math.floor(progress * 10);
			if (p !== last) {
				last = p;
				process.stdout.write(`${p * 10}% `);
			}
		},
	});
	console.log('render ok');
};

try {
	buildSlimPublic();
	// no source maps: they are not needed to render and doubled the size of the bundle
	const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts'), publicDir: slimDir, outDir: bundleDir, webpackOverride: (c) => ({...c, devtool: false})});
	// the renderer sometimes reads index.js.map even without source maps: give it an empty one
	const mapFile = path.join(bundleDir, 'index.js.map');
	if (!fs.existsSync(mapFile)) fs.writeFileSync(mapFile, '{"version":3,"sources":[],"names":[],"mappings":""}');
	console.log(`bundle: ${sizeMB(bundleDir)} MB (se borra al terminar)`);
	for (const j of jobs) await runJob(serveUrl, j); // one bundle, every job reuses the same serveUrl
} catch (err) {
	console.error(err);
	process.exitCode = 1;
} finally {
	cleanup();
}
