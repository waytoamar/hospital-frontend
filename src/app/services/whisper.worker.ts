/// <reference lib="webworker" />
// Free, offline speech to text: the Whisper model runs on this computer, in a
// background thread so the screen never freezes. The model downloads once from
// huggingface.co on the first mic press; the browser keeps it after that.
//
// Speed: on the graphics chip (WebGPU) a phrase takes ~1-3 s; on the processor
// (WASM) the small model took ~30 s for 9 s of speech, so the processor only
// gets the base model.
import { env, pipeline } from '@huggingface/transformers';

// [model, settings] tried in this order; the first one that loads is used.
const CHOICES: [string, any][] = [
  // graphics chip: small model (better medical words), fp32 encoder, 4-bit decoder
  ['Xenova/whisper-small.en', { device: 'webgpu', dtype: { encoder_model: 'fp32', decoder_model_merged: 'q4' } }],
  // processor only: base model, 8-bit
  ['Xenova/whisper-base.en', { device: 'wasm', dtype: 'q8' }],
];

env.allowLocalModels = false;

type Incoming = { type: 'load' } | { type: 'transcribe'; id: number; audio: Float32Array };

let model: Promise<any> | null = null;
// One job at a time, in the order they arrive, so phrases come back in order.
let queue: Promise<void> = Promise.resolve();

// Download progress of every model file, added up into one percentage.
const files = new Map<string, { loaded: number; total: number }>();
let lastPercent = -1;

function onProgress(info: any): void {
  if (!info) {
    return;
  }
  let percent: number | null = null;
  if (info.status === 'progress_total' && typeof info.progress === 'number') {
    percent = info.progress;
  } else if (info.status === 'progress' && info.file && info.total) {
    files.set(info.file, { loaded: info.loaded || 0, total: info.total });
    let loaded = 0;
    let total = 0;
    files.forEach((file) => {
      loaded += file.loaded;
      total += file.total;
    });
    percent = total ? (loaded / total) * 100 : null;
  }
  if (percent !== null && Math.round(percent) !== lastPercent) {
    lastPercent = Math.round(percent);
    postMessage({ type: 'progress', percent: lastPercent });
  }
}

async function hasWebGpu(): Promise<boolean> {
  try {
    const gpu = (navigator as any).gpu;
    return !!(gpu && (await gpu.requestAdapter()));
  } catch {
    return false;
  }
}

async function loadFirstThatWorks(): Promise<any> {
  const gpu = await hasWebGpu();
  let lastError: unknown = null;
  for (const [name, options] of CHOICES) {
    if (options.device === 'webgpu' && !gpu) {
      continue;
    }
    try {
      console.log(`[voice] loading ${name} on ${options.device}`);
      files.clear();
      lastPercent = -1;
      const asr = await pipeline('automatic-speech-recognition', name, {
        ...options,
        progress_callback: onProgress,
      });
      // One tiny warm-up run so the first real phrase is not slow.
      await asr(new Float32Array(16000));
      console.log(`[voice] ${name} ready on ${options.device}`);
      return asr;
    } catch (error) {
      console.warn(`[voice] ${name} on ${options.device} failed:`, error);
      lastError = error;
    }
  }
  throw lastError || new Error('No voice model could load');
}

function load(): Promise<any> {
  if (!model) {
    model = loadFirstThatWorks().then((asr) => {
      postMessage({ type: 'ready' });
      return asr;
    });
    model.catch((error) => {
      model = null;
      postMessage({ type: 'error', message: String(error?.message || error) });
    });
  }
  return model;
}

addEventListener('message', ({ data }: MessageEvent<Incoming>) => {
  if (data.type === 'load') {
    load().catch(() => undefined);
    return;
  }
  const { id, audio } = data;
  queue = queue.then(async () => {
    try {
      const asr = await load();
      const started = performance.now();
      const result = await asr(audio);
      const text = String((Array.isArray(result) ? result[0]?.text : result?.text) || '').trim();
      // Seen in the browser console (F12): how long each phrase took and what was heard.
      console.log(
        `[voice] ${(audio.length / 16000).toFixed(1)}s of speech -> ${((performance.now() - started) / 1000).toFixed(1)}s to write: "${text}"`,
      );
      postMessage({ type: 'text', id, text });
    } catch (error: any) {
      console.error('[voice] could not write this phrase:', error);
      postMessage({ type: 'text', id, text: '' });
      postMessage({ type: 'error', message: String(error?.message || error) });
    }
  });
});
