/// <reference lib="webworker" />
// Free, offline speech to text: the Whisper model runs on this computer, in a
// background thread so the screen never freezes. The model (~80 MB) downloads
// once from huggingface.co on the first mic press; the browser keeps it after that.
import { env, pipeline } from '@huggingface/transformers';

const MODEL = 'Xenova/whisper-base.en';

env.allowLocalModels = false;

type Incoming = { type: 'load' } | { type: 'transcribe'; id: number; audio: Float32Array };

let model: Promise<any> | null = null;
// One job at a time, in the order they arrive, so phrases come back in order.
let queue: Promise<void> = Promise.resolve();

function load(): Promise<any> {
  if (!model) {
    model = pipeline('automatic-speech-recognition', MODEL, {
      dtype: 'q8',
      device: 'wasm',
      progress_callback: (info: any) => {
        if (info && info.status === 'progress' && typeof info.progress === 'number') {
          postMessage({ type: 'progress', percent: Math.round(info.progress) });
        }
      },
    }).then((asr) => {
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
      const result = await asr(audio);
      const text = String((Array.isArray(result) ? result[0]?.text : result?.text) || '').trim();
      postMessage({ type: 'text', id, text });
    } catch (error: any) {
      postMessage({ type: 'text', id, text: '' });
      postMessage({ type: 'error', message: String(error?.message || error) });
    }
  });
});
