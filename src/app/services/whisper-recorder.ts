// Records the microphone and cuts it into phrases at each pause, then sends every
// phrase to the Whisper worker. Each phrase comes back as text on its own, so
// "Paracetamol 650, 1-0-1, 5 days" (pause) "Montelukast..." fills two medicine rows.

const SAMPLE_RATE = 16000; // what Whisper expects
const CHUNK = 4096; // ~256 ms per chunk
const CHUNK_MS = (CHUNK / SAMPLE_RATE) * 1000;
const PAUSE_MS = 900; // this much quiet ends a phrase
const MIN_SPEECH_MS = 400; // shorter sounds (a cough, a click) are ignored
const MAX_PHRASE_MS = 25_000; // Whisper hears at most 30 s at a time
const PRE_ROLL_CHUNKS = 2; // keep a little audio before the voice started

export type WhisperEvents = {
  onText: (text: string) => void;
  onStatus: (status: string) => void;
  onError: (message: string) => void;
};

let worker: Worker | null = null;
let ready = false;
let nextId = 1;
const waiting = new Map<number, (text: string) => void>();
let listeners: WhisperEvents | null = null;

function getWorker(): Worker {
  if (!worker) {
    worker = new Worker(new URL('./whisper.worker', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }) => {
      if (data.type === 'progress') {
        listeners?.onStatus(`Downloading voice model (first time only)… ${data.percent}%`);
      } else if (data.type === 'ready') {
        ready = true;
        listeners?.onStatus('');
      } else if (data.type === 'text') {
        const done = waiting.get(data.id);
        waiting.delete(data.id);
        done?.(data.text);
        if (!waiting.size && ready) {
          listeners?.onStatus('');
        }
      } else if (data.type === 'error') {
        listeners?.onError(data.message);
      }
    };
    worker.postMessage({ type: 'load' });
  }
  return worker;
}

/** Whisper writes these for silence or noise; they are not speech. */
function isNoise(text: string): boolean {
  const clean = text.trim().toLowerCase();
  return (
    !clean ||
    /^[\[(].*[\])]$/.test(clean) ||
    /^(you|thank you|thanks|thank you for watching|bye)[.!]?$/.test(clean)
  );
}

function rms(samples: Float32Array): number {
  let sum = 0;
  for (let i = 0; i < samples.length; i++) {
    sum += samples[i] * samples[i];
  }
  return Math.sqrt(sum / samples.length);
}

function join(chunks: Float32Array[]): Float32Array {
  const audio = new Float32Array(chunks.reduce((total, chunk) => total + chunk.length, 0));
  let offset = 0;
  for (const chunk of chunks) {
    audio.set(chunk, offset);
    offset += chunk.length;
  }
  return audio;
}

export class WhisperRecorder {
  private stream: MediaStream | null = null;
  private context: AudioContext | null = null;
  private processor: ScriptProcessorNode | null = null;

  private recent: Float32Array[] = []; // quiet chunks just before speech
  private phrase: Float32Array[] = [];
  private speechMs = 0;
  private quietMs = 0;
  private noiseFloor = 0.005;

  constructor(private events: WhisperEvents) {}

  static supported(): boolean {
    return (
      typeof window !== 'undefined' &&
      typeof Worker !== 'undefined' &&
      typeof WebAssembly !== 'undefined' &&
      !!navigator.mediaDevices?.getUserMedia
    );
  }

  /** Downloads/loads the model in the background (safe to call many times). */
  static warmUp(): void {
    getWorker();
  }

  async start(): Promise<void> {
    listeners = this.events;
    getWorker();
    if (!ready) {
      this.events.onStatus('Loading voice model…');
    }
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    });
    this.context = new AudioContext({ sampleRate: SAMPLE_RATE });
    const source = this.context.createMediaStreamSource(this.stream);
    this.processor = this.context.createScriptProcessor(CHUNK, 1, 1);
    this.processor.onaudioprocess = (event) => this.onChunk(new Float32Array(event.inputBuffer.getChannelData(0)));
    source.connect(this.processor);
    this.processor.connect(this.context.destination);
  }

  /** Stops the mic; the phrase being spoken is still written. */
  stop(): void {
    this.endPhrase();
    this.processor?.disconnect();
    this.processor = null;
    this.stream?.getTracks().forEach((track) => track.stop());
    this.stream = null;
    this.context?.close().catch(() => undefined);
    this.context = null;
  }

  private onChunk(chunk: Float32Array): void {
    const level = rms(chunk);
    const voice = level > Math.max(0.012, this.noiseFloor * 3);

    if (!this.phrase.length) {
      if (!voice) {
        // learn how loud the room is when nobody speaks
        this.noiseFloor = this.noiseFloor * 0.95 + level * 0.05;
        this.recent.push(chunk);
        if (this.recent.length > PRE_ROLL_CHUNKS) {
          this.recent.shift();
        }
        return;
      }
      this.phrase = [...this.recent, chunk];
      this.recent = [];
      this.speechMs = CHUNK_MS;
      this.quietMs = 0;
      return;
    }

    this.phrase.push(chunk);
    if (voice) {
      this.speechMs += CHUNK_MS;
      this.quietMs = 0;
    } else {
      this.quietMs += CHUNK_MS;
    }
    if (this.quietMs >= PAUSE_MS || this.phrase.length * CHUNK_MS >= MAX_PHRASE_MS) {
      this.endPhrase();
    }
  }

  private endPhrase(): void {
    const chunks = this.phrase;
    const speechMs = this.speechMs;
    this.phrase = [];
    this.speechMs = 0;
    this.quietMs = 0;
    if (!chunks.length || speechMs < MIN_SPEECH_MS) {
      return;
    }
    const id = nextId++;
    const onText = this.events.onText;
    waiting.set(id, (text) => {
      if (!isNoise(text)) {
        onText(text);
      }
    });
    if (ready) {
      this.events.onStatus('Writing…');
    }
    const audio = join(chunks);
    getWorker().postMessage({ type: 'transcribe', id, audio }, [audio.buffer as ArrayBuffer]);
  }
}
