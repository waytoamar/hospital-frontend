import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { API_BASE } from '../../../services/api';
import { CLINIC } from '../../shared/clinic-info';

interface TvQueue {
  nowServing: string | null;
  next: string[];
  waitingCount: number;
}

const REFRESH_MS = 5000;

/**
 * Waiting-hall TV screen: open https://<site>/tv on the TV's browser, full screen (F11).
 * Shows the token with the doctor and the next tokens. No patient names.
 * When the token changes it plays a chime and says it aloud (after one tap on the screen,
 * because browsers allow sound only after a tap).
 */
@Component({
  selector: 'app-tv-display',
  standalone: true,
  imports: [DatePipe],
  templateUrl: './tv-display.html',
  styleUrl: './tv-display.css',
})
export class TvDisplay implements OnInit, OnDestroy {
  readonly clinic = CLINIC;
  queue: TvQueue = { nowServing: null, next: [], waitingCount: 0 };
  now = new Date();
  offline = false;
  soundOn = false;
  flash = false;

  private http = inject(HttpClient);
  private timer?: ReturnType<typeof setInterval>;
  private clock?: ReturnType<typeof setInterval>;
  private lastToken: string | null | undefined = undefined;

  ngOnInit(): void {
    this.load();
    this.timer = setInterval(() => this.load(), REFRESH_MS);
    this.clock = setInterval(() => (this.now = new Date()), 1000);
  }

  ngOnDestroy(): void {
    clearInterval(this.timer);
    clearInterval(this.clock);
  }

  /** One tap turns the sound on (browsers block sound until the screen is touched). */
  enableSound(): void {
    this.soundOn = true;
    this.chime();
  }

  /** "A-042" -> "A 42" so the voice reads it clearly */
  spoken(token: string): string {
    const [letter, number] = token.split('-');
    return number ? `${letter} ${Number(number)}` : token;
  }

  private load(): void {
    this.http.get<TvQueue>(`${API_BASE}/tv/queue`).subscribe({
      next: (queue) => {
        this.offline = false;
        const changed = this.lastToken !== undefined && queue.nowServing && queue.nowServing !== this.lastToken;
        this.lastToken = queue.nowServing;
        this.queue = queue;
        if (changed) {
          this.announce(queue.nowServing!);
        }
      },
      error: () => (this.offline = true),
    });
  }

  private announce(token: string): void {
    this.flash = true;
    setTimeout(() => (this.flash = false), 4000);
    if (!this.soundOn) return;
    this.chime();
    const say = (text: string, lang: string) => {
      const line = new SpeechSynthesisUtterance(text);
      line.lang = lang;
      line.rate = 0.9;
      window.speechSynthesis.speak(line);
    };
    setTimeout(() => {
      say(`Token number ${this.spoken(token)}, please come in.`, 'en-IN');
      say(`टोकन नंबर ${this.spoken(token)}, कृपया अंदर आइए।`, 'hi-IN');
    }, 900);
  }

  /** Two-note "ding-dong" made in the browser (no sound file needed). */
  private chime(): void {
    try {
      const audio = new AudioContext();
      [880, 660].forEach((frequency, i) => {
        const tone = audio.createOscillator();
        const volume = audio.createGain();
        tone.frequency.value = frequency;
        tone.connect(volume);
        volume.connect(audio.destination);
        const start = audio.currentTime + i * 0.45;
        volume.gain.setValueAtTime(0.0001, start);
        volume.gain.exponentialRampToValueAtTime(0.4, start + 0.03);
        volume.gain.exponentialRampToValueAtTime(0.0001, start + 0.8);
        tone.start(start);
        tone.stop(start + 0.85);
      });
    } catch {
      // no sound on this device
    }
  }
}
