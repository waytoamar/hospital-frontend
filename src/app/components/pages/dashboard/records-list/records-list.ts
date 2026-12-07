import { Component } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Visit } from '../../../../services/visit';
import { ExcelExportService } from '../../../../services/excel-export.service';
import { Pager } from '../../../shared/pager/pager';
import { DashboardStore } from '../dashboard.store';

const PAGE_SIZE = 50;

type Quick = 'all' | 'today' | 'week' | 'month' | 'custom';

// Every saved visit, with date filters, Excel export and one page at a time.
@Component({
  selector: 'app-records-list',
  standalone: true,
  imports: [DatePipe, FormsModule, Pager],
  templateUrl: './records-list.html',
  styleUrls: ['../dashboard-theme.css', './records-list.css'],
})
export class RecordsList {
  from = '';
  to = '';
  quick: Quick = 'all';
  readonly pageSize = PAGE_SIZE;
  page = 1;

  // Filtered list worked out only when visits, search or dates change
  // (not on every screen update) — part of why this page was slow.
  private cacheKey: unknown[] = [];
  private cached: Visit[] = [];

  constructor(
    readonly store: DashboardStore,
    private excel: ExcelExportService,
  ) {}

  get visits(): Visit[] {
    const key = [this.store.visits, this.store.searchTerm, this.from, this.to];
    if (key.some((part, i) => part !== this.cacheKey[i])) {
      this.cacheKey = key;
      this.cached = this.store.visits.filter((visit) => this.store.matchesSearch(visit) && this.inDates(visit));
      this.page = 1;
    }
    return this.cached;
  }

  get pageRows(): Visit[] {
    const start = (this.page - 1) * PAGE_SIZE;
    return this.visits.slice(start, start + PAGE_SIZE);
  }

  /** Today / This week / This month / All buttons fill the From-To dates. */
  setQuick(quick: Quick): void {
    this.quick = quick;
    const today = new Date();
    const day = (date: Date) => date.toLocaleDateString('en-CA');
    if (quick === 'all') {
      this.from = '';
      this.to = '';
      return;
    }
    const start = new Date(today);
    if (quick === 'week') start.setDate(today.getDate() - 6);
    if (quick === 'month') start.setDate(1);
    this.from = day(start);
    this.to = day(today);
  }

  datesTyped(): void {
    this.quick = this.from || this.to ? 'custom' : 'all';
  }

  clearDates(): void {
    this.setQuick('all');
  }

  /** CSS tone for the status pill */
  statusTone(status: string | undefined): string {
    switch (status) {
      case 'Completed':
        return 'done';
      case 'Waiting':
        return 'waiting';
      case 'In consultation':
        return 'consult';
      case 'Lab investigation':
        return 'lab';
      case 'No show':
        return 'noshow';
      default:
        return 'other';
    }
  }

  exportToExcel(): void {
    const visits = this.visits;
    if (!visits.length) {
      alert('No records to export.');
      return;
    }
    this.excel.exportVisits(visits);
  }

  private inDates(visit: Visit): boolean {
    if (!this.from && !this.to) {
      return true;
    }
    if (!visit.visitDate) {
      return false;
    }
    const day = new Date(visit.visitDate).toLocaleDateString('en-CA');
    return (!this.from || day >= this.from) && (!this.to || day <= this.to);
  }
}
