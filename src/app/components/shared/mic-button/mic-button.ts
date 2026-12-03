import { Component, EventEmitter, Input, OnDestroy, Output } from '@angular/core';
import { VoiceInputService } from '../../../services/voice-input';

let nextId = 0;

// 🎤 button: speak and the text comes out through (heard). Hidden in browsers without voice typing.
@Component({
  selector: 'app-mic-button',
  standalone: true,
  templateUrl: './mic-button.html',
  styleUrl: './mic-button.css',
})
export class MicButton implements OnDestroy {
  /** Text next to the icon (optional), e.g. "Speak medicines" */
  @Input() label = '';
  @Output() heard = new EventEmitter<string>();

  private readonly id = `mic-${nextId++}`;

  constructor(readonly voice: VoiceInputService) {}

  get listening(): boolean {
    return this.voice.activeId === this.id;
  }

  toggle(): void {
    this.voice.toggle(this.id, (text) => this.heard.emit(text));
  }

  ngOnDestroy(): void {
    if (this.listening) {
      this.voice.stop();
    }
  }
}
