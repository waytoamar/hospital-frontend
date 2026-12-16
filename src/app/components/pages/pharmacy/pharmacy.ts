import { StockAlerts } from './stock-alerts/stock-alerts';
import { Component, HostListener, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../services/auth';
import { Medicine, Visit } from '../../../services/visit';
import { PharmacyService } from '../../../services/staff';
import { StockItem, StockService } from '../../../services/stock';
import {
  isPreprintedPaper,
  printPrescription,
  setPreprintedPaper,
} from '../../../services/prescription-print';

// Date on this computer as YYYY-MM-DD (what <input type="date"> uses)
const dayStr = (date: Date) => date.toLocaleDateString('en-CA');
const daysAgo = (n: number) => dayStr(new Date(Date.now() - n * 24 * 60 * 60 * 1000));

// "2026-03-14" as a local calendar day (midnight), or null when it is not a
// real YYYY-MM-DD date. Parsing it as a Date directly would shift the day
// in timezones behind UTC, so the parts are used instead.
const parseDay = (day: string): Date | null => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!match) return null;
  const parsed = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return parsed.getFullYear() === Number(match[1]) &&
    parsed.getMonth() === Number(match[2]) - 1 &&
    parsed.getDate() === Number(match[3])
    ? parsed
    : null;
};

@Component({
  selector: 'app-pharmacy',
  standalone: true,
  imports: [CommonModule, FormsModule, StockAlerts],
  styleUrl: './pharmacy.css',
  templateUrl: './pharmacy.html',
})
export class Pharmacy implements OnInit, OnDestroy {
  tab: 'today' | 'history' | 'stock' = 'today';
  search = '';
  rows: Visit[] = [];
  detail: Visit | null = null;
  todayCount = 0;
  loading = false;
  error = '';
  updated: Date | null = null;
  now = new Date();
  // Print on paper that already has the clinic header: header is not printed
  preprintedPaper = isPreprintedPaper();

  // Stock tab: rows from the backend, plus the add / edit form below them
  stockItems: StockItem[] = [];
  stockSearch = '';
  stockLoading = false;
  stockError = '';
  stockFormError = '';
  editingId: string | null = null;
  formName = '';
  formBatch = '';
  formQuantity = 0;
  formExpiry = '';
  formThreshold = 10;
  dispensingId: string | null = null;

  // History tab: From / To dates (default: the last 7 days)
  readonly today = dayStr(new Date());
  private historyFrom = daysAgo(6);
  private historyTo = this.today;
  rangeError = '';

  get from(): string {
    return this.historyFrom;
  }
  set from(value: string) {
    this.historyFrom = value;
    this.rangeChanged();
  }
  get to(): string {
    return this.historyTo;
  }
  set to(value: string) {
    this.historyTo = value;
    this.rangeChanged();
  }

  private rangeChanged(): void {
    const bad = this.historyFrom && this.historyTo && this.historyTo < this.historyFrom;
    this.rangeError = bad ? "'To' date must be after 'From' date" : '';
    if (!bad) this.refresh();
  }

  // Back to the last 7 days
  resetRange(): void {
    this.historyFrom = daysAgo(6);
    this.historyTo = this.today;
    this.rangeError = '';
    this.refresh();
  }

  private refreshTimer?: ReturnType<typeof setInterval>;
  private searchTimer?: ReturnType<typeof setTimeout>;

  constructor(
    private api: PharmacyService,
    private stockApi: StockService,
    private auth: AuthService,
    private router: Router,
  ) {}

  get name(): string {
    return this.auth.getUsername();
  }

  get searching(): boolean {
    return this.search.trim().length > 0;
  }

  ngOnInit(): void {
    this.refresh();
    this.loadStock(); // for the low stock / expiry cards at the top
    // Keeps the "today" board up to date when the doctor completes a visit
    this.refreshTimer = setInterval(() => {
      if (!this.searching && !this.detail) this.refresh();
    }, 10000);
  }

  ngOnDestroy(): void {
    clearInterval(this.refreshTimer);
    clearTimeout(this.searchTimer);
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.detail = null;
  }

  trackById = (_: number, v: Visit) => v._id;

  trackByStock = (_: number, item: StockItem) => item._id;

  // Stock rows matching the stock tab's own search box (name or batch)
  get filteredStock(): StockItem[] {
    const term = this.stockSearch.trim().toLowerCase();
    if (!term) return this.stockItems;
    return this.stockItems.filter(
      (item) =>
        item.name.toLowerCase().includes(term) ||
        item.batch.toLowerCase().includes(term),
    );
  }

  // Whole days from today to the expiry date: negative when already expired.
  // Null when no expiry date was entered.
  private daysToExpiry(item: StockItem): number | null {
    const expiry = item.expiryDate ? parseDay(item.expiryDate) : null;
    if (!expiry) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return Math.round((expiry.getTime() - today.getTime()) / (24 * 60 * 60 * 1000));
  }

  isLowStock(item: StockItem): boolean {
    return item.quantity <= item.lowStockThreshold;
  }

  isExpired(item: StockItem): boolean {
    const days = this.daysToExpiry(item);
    return days !== null && days < 0;
  }

  isNearExpiry(item: StockItem): boolean {
    const days = this.daysToExpiry(item);
    return days !== null && days >= 0 && days <= 30;
  }

  expiryText(item: StockItem): string {
    const expiry = item.expiryDate ? parseDay(item.expiryDate) : null;
    return expiry
      ? expiry.toLocaleDateString('en-GB', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        })
      : '—';
  }

  medLine(m: Medicine): string {
    return [m.dosage, m.frequency, m.duration, m.timing].filter(Boolean).join(' · ');
  }

  setTab(tab: 'today' | 'history' | 'stock'): void {
    this.tab = tab;
    this.search = '';
    if (tab === 'stock') {
      this.loadStock();
    } else {
      this.refresh();
    }
  }

  onSearch(): void {
    clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => this.refresh(), 300);
  }

  private refresh(): void {
    // Stock has its own loader (loadStock); the header search and the
    // auto-refresh timer must not load prescriptions over the stock tab.
    if (this.tab === 'stock') {
      this.loading = false;
      return;
    }
    const tab = this.tab;
    this.loading = true;
    const term = this.search.trim();
    if (!term && tab === 'history' && this.rangeError) {
      this.loading = false;
      return;
    }
    const request = term
      ? this.api.search(term)
      : this.api.queue(tab, this.historyFrom, this.historyTo);
    request.subscribe({
      next: (rows) => {
        this.loading = false;
        this.error = '';
        this.rows = rows;
        this.updated = new Date();
        this.now = new Date();
        if (!term && this.tab === 'today') {
          this.todayCount = rows.filter((v) => v.status === 'Completed').length;
        }
      },
      error: (err) => {
        this.loading = false;
        if (err.status === 401 || err.status === 403) {
          this.router.navigate(['/welcome']);
          return;
        }
        this.error = 'Could not load prescriptions. Retrying…';
      },
    });
  }

  // ---- Stock tab ----

  loadStock(): void {
    this.stockLoading = true;
    this.stockApi.list().subscribe({
      next: (items) => {
        this.stockLoading = false;
        this.stockError = '';
        this.stockItems = items;
      },
      error: (err) => {
        this.stockLoading = false;
        if (err.status === 401 || err.status === 403) {
          this.router.navigate(['/welcome']);
          return;
        }
        this.stockError = 'Could not load stock. Retrying…';
      },
    });
  }

  editStock(item: StockItem): void {
    this.editingId = item._id;
    this.formName = item.name;
    this.formBatch = item.batch;
    this.formQuantity = item.quantity;
    this.formExpiry = item.expiryDate;
    this.formThreshold = item.lowStockThreshold;
    this.stockFormError = '';
  }

  cancelEdit(): void {
    this.editingId = null;
    this.formName = '';
    this.formBatch = '';
    this.formQuantity = 0;
    this.formExpiry = '';
    this.formThreshold = 10;
    this.stockFormError = '';
  }

  submitStock(): void {
    const name = this.formName.trim();
    const quantity = this.formQuantity;
    const expiryDate = this.formExpiry.trim();
    const threshold = this.formThreshold;
    if (!name) {
      this.stockFormError = 'Enter a medicine name.';
      return;
    }
    if (!Number.isInteger(quantity) || quantity < 0) {
      this.stockFormError = 'Quantity must be a whole number of 0 or more.';
      return;
    }
    if (expiryDate !== '' && !parseDay(expiryDate)) {
      this.stockFormError = 'Expiry date must be empty or a valid YYYY-MM-DD date.';
      return;
    }
    if (!Number.isInteger(threshold) || threshold < 0) {
      this.stockFormError = 'Low stock threshold must be a whole number of 0 or more.';
      return;
    }
    this.stockFormError = '';
    const body = {
      name,
      batch: this.formBatch.trim(),
      quantity,
      expiryDate,
      lowStockThreshold: threshold,
    };
    const request = this.editingId
      ? this.stockApi.update(this.editingId, body)
      : this.stockApi.add(body);
    request.subscribe({
      next: () => {
        this.cancelEdit();
        this.loadStock();
      },
      error: (err) => {
        if (err.status === 401 || err.status === 403) {
          this.router.navigate(['/welcome']);
          return;
        }
        alert(err?.error?.message || 'Stock could not be saved.');
      },
    });
  }

  deleteStock(item: StockItem): void {
    if (!confirm(`Delete ${item.name}${item.batch ? ' (batch ' + item.batch + ')' : ''} from stock?`)) {
      return;
    }
    this.stockApi.remove(item._id).subscribe({
      next: () => {
        if (this.editingId === item._id) this.cancelEdit();
        this.loadStock();
      },
      error: (err) => {
        if (err.status === 401 || err.status === 403) {
          this.router.navigate(['/welcome']);
          return;
        }
        alert('Stock could not be deleted.');
      },
    });
  }

  // Takes this visit's medicines out of stock (1 unit per medicine line)
  // and reports which lines were covered and which were short.
  dispense(visit: Visit): void {
    if (!visit._id || this.dispensingId) return;
    this.dispensingId = visit._id;
    this.stockApi.dispense(visit._id).subscribe({
      next: (response) => {
        this.dispensingId = null;
        const lines =
          response.results.length === 0
            ? ['No medicines on this prescription.']
            : response.results.map((result) =>
                result.short
                  ? `${result.medicine} — OUT OF STOCK (or only expired stock)`
                  : `${result.medicine} — in stock`,
              );
        alert(`Dispensed for ${visit.patientName}:\n${lines.join('\n')}`);
        // Quantities changed: keep the stock tab fresh for when it opens.
        this.loadStock();
      },
      error: (err) => {
        this.dispensingId = null;
        if (err.status === 401 || err.status === 403) {
          this.router.navigate(['/welcome']);
          return;
        }
        // 409: this prescription was already taken out of stock once
        alert(err?.error?.message || 'Could not dispense medicines. Please check the stock tab.');
      },
    });
  }

  togglePreprinted(event: Event): void {
    this.preprintedPaper = (event.target as HTMLInputElement).checked;
    setPreprintedPaper(this.preprintedPaper);
  }

  // Patient sent for tests (MRI, scan, lab) — visit not completed yet
  isLab(visit: Visit): boolean {
    return visit.status === 'Lab investigation';
  }

  // Opens the full prescription paper (same as the doctor's) and starts printing
  print(visit: Visit): void {
    printPrescription(visit);
  }

  logout(): void {
    const leave = () => this.router.navigate(['/welcome']);
    this.auth.logout().subscribe({ next: leave, error: leave });
  }
}