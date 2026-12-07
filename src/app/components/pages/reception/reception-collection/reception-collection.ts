import { Component, EventEmitter, Input, Output } from '@angular/core';
import { DatePipe } from '@angular/common';
import { NotBilled, Summary } from './collection.models';

// Reception: today's cash / UPI / total, money by service, and patients with no bill
// (tap one to open its bill). Same look as the doctor's Collections.
@Component({
  selector: 'app-reception-collection',
  standalone: true,
  imports: [DatePipe],
  templateUrl: './reception-collection.html',
  styleUrl: './reception-collection.css',
})
export class ReceptionCollection {
  @Input({ required: true }) summary!: Summary;
  /** Closed = only the heading shows (remembered by the reception page). */
  @Input() closed = false;
  @Output() toggle = new EventEmitter<void>();
  @Output() openBill = new EventEmitter<NotBilled>();

  readonly services = [
    { key: 'consultation', label: 'Consultation', icon: '🩺' },
    { key: 'rbs', label: 'RBS', icon: '🩸' },
    { key: 'ecg', label: 'ECG', icon: '💓' },
    { key: 'xray', label: 'X-ray', icon: '🩻' },
    { key: 'daycare', label: 'Daycare', icon: '🛏️' },
  ];

  /** 12400 -> "12,400" (Indian grouping: 1,24,000). */
  rupees(amount: number): string {
    return Number(amount || 0).toLocaleString('en-IN');
  }

  /** Part of the total as a whole percentage (0 when there is no total). */
  share(part: number, total: number): number {
    return total ? Math.round(((part || 0) / total) * 100) : 0;
  }
}
