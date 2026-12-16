import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { API_BASE } from '../../../../services/api';
import { DashboardStore } from '../dashboard.store';
import { DaySummary, FeeChange } from './collections.models';

// Cash / UPI / total of the chosen day, and fee changes made by reception.
@Component({
  selector: 'app-collections',
  standalone: true,
  imports: [DatePipe, FormsModule],
  templateUrl: './collections.html',
  styleUrl: './collections.css',
})
export class Collections implements OnInit {
  summary: DaySummary | null = null;
  feeChanges: FeeChange[] = [];
  showChanges = false;

  /** Same day as the board's date switcher (changing one changes the other). */
  get date(): string {
    return this.store.boardDay;
  }

  set date(value: string) {
    this.store.boardDay = value;
  }

  readonly today = new Date().toLocaleDateString('en-CA');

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

  private http = inject(HttpClient);
  private destroyRef = inject(DestroyRef);

  constructor(private store: DashboardStore) {}

  ngOnInit(): void {
    this.load();
    this.store.serverChanged$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.load());
    this.store.boardDayChanged$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.load());
  }

  load(): void {
    const date = this.date;
    this.http
      .get<DaySummary>(`${API_BASE}/summary`, { params: { date }, withCredentials: true })
      .subscribe({
        next: (summary) => {
          this.summary = summary;
          if (summary.feeChanges) {
            this.loadFeeChanges(date);
          } else {
            this.feeChanges = [];
            this.showChanges = false;
          }
        },
        error: () => {},
      });
  }

  /** "Consultation ₹300 → ₹100, ECG ₹200 → ₹0" */
  itemDiff(change: FeeChange): string {
    const before = (key: string) => change.beforeFees?.[key] || 0;
    const after = (key: string) => change.afterFees?.[key] || 0;
    return this.services
      .filter((item) => before(item.key) !== after(item.key))
      .map((item) => `${item.label} ₹${before(item.key)} → ₹${after(item.key)}`)
      .join(', ');
  }

  /** "Receptionist removed the bill of ₹250 (it was paid by UPI)." */
  changeSentence(change: FeeChange): string {
    const who = change.by || 'Receptionist';
    const before = `₹${this.rupees(change.beforeTotal)}`;
    const after = `₹${this.rupees(change.afterTotal)}`;
    switch (change.kind) {
      case 'removed':
        return `${who} removed the bill of ${before}. Now the bill is ₹0.`;
      case 'added':
        return `${who} added a new bill of ${after}.`;
      case 'reduced':
        return `${who} reduced the bill from ${before} to ${after}.`;
      case 'increased':
        return `${who} increased the bill from ${before} to ${after}.`;
      default:
        return `${who} changed how the ${after} bill was paid or split.`;
    }
  }

  abs(value: number): number {
    return Math.abs(value || 0);
  }

  payChanged(change: FeeChange): boolean {
    return change.beforeCash !== change.afterCash || change.beforeUpi !== change.afterUpi;
  }

  payText(cash: number, upi: number): string {
    const parts: string[] = [];
    if (cash) parts.push(`Cash ₹${cash}`);
    if (upi) parts.push(`UPI ₹${upi}`);
    return parts.join(' + ') || 'not paid';
  }

  private loadFeeChanges(date: string): void {
    this.http
      .get<FeeChange[]>(`${API_BASE}/fee-changes`, { params: { date }, withCredentials: true })
      .subscribe({
        next: (list) => (this.feeChanges = list),
        error: () => {},
      });
  }
}
