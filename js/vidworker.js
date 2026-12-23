// Finds the outlines of video frames in the background, so the page stays smooth meanwhile.
import { analyseFrame, buffers } from './vframe.js';
self.onmessage = ({ data: { gen, i, px, w, h, opt } }) => { const groups = analyseFrame(new Uint8ClampedArray(px), w, h, opt); self.postMessage({ gen, i, groups }, buffers(groups)); };
