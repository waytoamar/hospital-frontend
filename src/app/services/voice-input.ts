import { Injectable, NgZone } from '@angular/core';
import { cleanDictation } from './medical-words';
import { WhisperRecorder } from './whisper-recorder';

// Chrome / Edge only. Not in the TypeScript DOM types, so it is typed loosely here.
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: any) => void) | null;
  onerror: ((event: any) => void) | null;
  onend: (() => void) | null;
  onaudiostart: (() => void) | null;
  start(): void;
  stop(): void;
};

const RecognitionClass: (new () => Recognition) | undefined =
  typeof window !== 'undefined'
    ? (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    : undefined;

type Engine = 'whisper' | 'google';

/**
 * Saved choice (localStorage "voiceEngine"). Chrome's voice typing is the default:
 * it writes while the doctor speaks. Whisper understood a little more but took
 * ~17 s for 9 s of speech on the clinic laptop, so it is used only when
 * localStorage.voiceEngine is set to "whisper" (for a faster computer).
 */
function savedEngine(): Engine {
  try {
    return localStorage.getItem('voiceEngine') === 'whisper' ? 'whisper' : 'google';
  } catch {
    return 'google';
  }
}

/**
 * Speech to text for the doctor's notes ("fever, polyuria, cough for 3 days").
 * Two engines:
 *  - google (default): Chrome's built-in voice typing, instant, needs internet.
 *  - whisper: free, runs on this computer; slower, for a computer with a good graphics chip.
 * Both pass through cleanDictation(), which fixes chest/heart medical words.
 * Only one microphone listens at a time.
 */
@Injectable({ providedIn: 'root' })
export class VoiceInputService {
  engine: Engine = RecognitionClass ? savedEngine() : WhisperRecorder.supported() ? 'whisper' : 'google';
  readonly supported = WhisperRecorder.supported() || !!RecognitionClass;

  /** Which mic button is listening right now (null = none). */
  activeId: string | null = null;
  /** The mic pressed last: its messages stay under it after it stops. */
  lastId: string | null = null;
  error = '';
  /** "Downloading voice model… 40%", "Writing…" — shown under the mic. */
  status = '';

  private recognition: Recognition | null = null;
  private recorder: WhisperRecorder | null = null;

  constructor(private zone: NgZone) {}

  /**
   * Starts listening; every finished phrase is passed to onText. Calling again stops.
   * Google: Chrome ends a session by itself after a pause, so it is restarted until
   * the doctor presses the mic again, and unfinished words are kept, not dropped.
   */
  toggle(id: string, onText: (text: string) => void): void {
    const wasActive = this.activeId === id;
    this.stop();
    if (wasActive) {
      return;
    }
    this.error = '';
    this.activeId = id;
    this.lastId = id;
    if (this.engine === 'whisper') {
      this.listenWhisper(id, onText);
    } else if (RecognitionClass) {
      this.listen(id, onText);
    } else {
      this.activeId = null;
    }
  }

  stop(): void {
    this.status = '';
    const recognition = this.recognition;
    this.recognition = null;
    recognition?.stop();
    const recorder = this.recorder;
    this.recorder = null;
    recorder?.stop();
    this.activeId = null;
  }

  private listenWhisper(id: string, onText: (text: string) => void): void {
    const recorder = new WhisperRecorder({
      onText: (raw) => {
        const text = cleanDictation(raw);
        if (text) {
          this.zone.run(() => onText(text));
        }
      },
      onStatus: (status) => this.zone.run(() => (this.status = status)),
      onError: (message) =>
        this.zone.run(() => {
          console.error('Voice model:', message);
          this.status = '';
          // Model could not load (no internet the first time, old computer...):
          // switch to Chrome's voice typing so the doctor can carry on.
          if (RecognitionClass) {
            this.engine = 'google';
            this.error = 'Offline voice model could not load. Using Chrome voice typing; press the mic again.';
          } else {
            this.error = 'Voice model could not load. Check the internet and try again.';
          }
          if (this.activeId === id) {
            this.stop();
          }
        }),
    });
    this.recorder = recorder;
    recorder.start().catch((error) =>
      this.zone.run(() => {
        this.error =
          error?.name === 'NotAllowedError'
            ? 'Microphone is blocked. Click the lock icon in the address bar and allow the microphone.'
            : 'Could not start the microphone. Check that one is connected.';
        if (this.recorder === recorder) {
          this.stop();
        }
      }),
    );
  }

  private listen(id: string, onText: (text: string) => void, restart = false): void {
    const recognition = new RecognitionClass!();
    // The mic takes about a second to open: words said before that are lost,
    // so the doctor is told to wait until "Speak now" shows.
    if (!restart) {
      this.status = 'Starting mic… wait';
    }
    recognition.onaudiostart = () =>
      this.zone.run(() => {
        if (this.recognition === recognition) {
          this.status = 'Speak now';
        }
      });
    recognition.lang = 'en-IN';
    recognition.continuous = true;
    recognition.interimResults = true;

    // Text heard but not yet final; sent when the session ends so it is not lost.
    let pending = '';
    const send = (raw: string) => {
      const text = cleanDictation(raw);
      console.log('[voice] typed into the box:', text);
      if (text) {
        this.zone.run(() => onText(text));
      }
    };

    recognition.onresult = (event) => {
      let finished = '';
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finished += ' ' + transcript;
        } else {
          interim += ' ' + transcript;
        }
      }
      pending = interim;
      // Seen in the browser console (F12, filter "voice"): what Chrome heard.
      if (interim.trim()) console.log('[voice] hearing:', interim.trim());
      if (finished.trim()) {
        console.log('[voice] final:', finished.trim());
        send(finished);
      }
    };

    recognition.onerror = (event) =>
      this.zone.run(() => {
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          this.error =
            'Microphone is blocked. Click the lock icon in the address bar and allow the microphone.';
          this.activeId = null;
        } else if (event.error === 'network') {
          this.error = 'Voice typing needs internet. Check the connection.';
          this.activeId = null;
        }
        // 'no-speech' and 'aborted' are normal pauses: onend restarts listening.
      });

    recognition.onend = () => {
      console.log('[voice] mic session ended', pending.trim() ? `(kept: "${pending.trim()}")` : '');
      if (pending.trim()) {
        send(pending);
        pending = '';
      }
      this.zone.run(() => {
        // Still this mic's turn (not stopped, no blocking error): keep listening.
        if (this.activeId === id && this.recognition === recognition) {
          try {
            this.listen(id, onText, true);
            return;
          } catch {
            /* fall through and turn the mic off */
          }
        }
        if (this.recognition === recognition) {
          this.recognition = null;
          this.activeId = null;
          this.status = '';
        }
      });
    };

    this.recognition = recognition;
    recognition.start();
  }
}

/** Adds dictated text after what is already in the box (", " between them). */
export function appendDictation(current: string, heard: string): string {
  const before = (current || '').trimEnd();
  if (!before) {
    return heard.charAt(0).toUpperCase() + heard.slice(1);
  }
  const joiner = /[,.\n]$/.test(before) ? ' ' : ', ';
  return before + joiner + heard;
}
