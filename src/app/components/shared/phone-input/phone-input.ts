import { Directive, ElementRef, HostListener, OnInit } from '@angular/core';

/**
 * Indian mobile number box: digits only, at most 10.
 * Pasting "+91 98765 43210" or "098765 43210" keeps just "9876543210".
 * Put it inside <div class="phone-field"><span>+91</span> ... </div> (styles.css)
 * to show the +91 in front.
 *
 *   <div class="phone-field"><span>+91</span><input appPhone [(ngModel)]="form.phone" /></div>
 */
@Directive({
  selector: 'input[appPhone]',
  standalone: true,
})
export class PhoneInput implements OnInit {
  constructor(private element: ElementRef<HTMLInputElement>) {}

  ngOnInit(): void {
    const input = this.element.nativeElement;
    input.type = 'tel';
    input.inputMode = 'numeric';
    input.autocomplete = 'tel';
    if (!input.placeholder) {
      input.placeholder = '10-digit mobile';
    }
  }

  @HostListener('input')
  onInput(): void {
    const input = this.element.nativeElement;
    const clean = PhoneInput.clean(input.value);
    if (clean !== input.value) {
      input.value = clean;
      // tell ngModel about the cleaned number
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }

  /** "+91 98765-43210" -> "9876543210" */
  static clean(value: string): string {
    let digits = String(value || '').replace(/\D/g, '');
    if (digits.length > 10 && digits.startsWith('91')) {
      digits = digits.slice(2);
    } else if (digits.length > 10 && digits.startsWith('0')) {
      digits = digits.slice(1);
    }
    return digits.slice(0, 10);
  }
}
