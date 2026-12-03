import { Injectable, NgZone } from '@angular/core';
import { cleanDictation } from './medical-words';

// Chrome / Edge only. Not in the TypeScript DOM types, so it is typed loosely here.
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: any) => void) | null;
  onerror: ((event: any) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
};

const RecognitionClass: (new () => Recognition) | undefined =
  typeof window !== 'undefined'
    ? (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    : undefined;

/**
 * Speech to text for the doctor's notes ("fever, polyuria, cough for 3 days").
 * Only one microphone listens at a time.
 */
@Injectable({ providedIn: 'root' })
export class VoiceInputService {
  readonly supported = !!RecognitionClass;

  /** Which mic button is listening right now (null = none). */
  activeId: string | null = null;
  error = '';

  private recognition: Recognition | null = null;

  constructor(private zone: NgZone) {}

  /**
   * Starts listening; every finished phrase is passed to onText. Calling again stops.
   * Chrome ends a session by itself after a pause (or about a minute), so it is
   * restarted until the doctor presses the mic again. Words still being spoken
   * when it ends (not yet "final") are kept, not dropped.
   */
  toggle(id: string, onText: (text: string) => void): void {
    const wasActive = this.activeId === id;
    this.stop();
    if (wasActive || !RecognitionClass) {
      return;
    }
    this.error = '';
    this.activeId = id;
    this.listen(id, onText);
  }

  stop(): void {
    const recognition = this.recognition;
    this.recognition = null;
    this.activeId = null;
    recognition?.stop();
  }

  private listen(id: string, onText: (text: string) => void): void {
    const recognition = new RecognitionClass!();
    recognition.lang = 'en-IN';
    recognition.continuous = true;
    recognition.interimResults = true;

    // Text heard but not yet final; sent when the session ends so it is not lost.
    let pending = '';
    const send = (raw: string) => {
      const text = cleanDictation(raw);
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
      if (finished.trim()) {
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
      if (pending.trim()) {
        send(pending);
        pending = '';
      }
      this.zone.run(() => {
        // Still this mic's turn (not stopped, no blocking error): keep listening.
        if (this.activeId === id && this.recognition === recognition) {
          try {
            this.listen(id, onText);
            return;
          } catch {
            /* fall through and turn the mic off */
          }
        }
        if (this.recognition === recognition) {
          this.recognition = null;
          this.activeId = null;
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
