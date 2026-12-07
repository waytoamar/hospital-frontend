import { Component } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Visit } from '../../../../services/visit';
import { Pager } from '../../../shared/pager/pager';
import { DashboardStore } from '../dashboard.store';

const PAGE_SIZE = 50;

// One row per patient (newest visit); click the name to see the full history.
@Component({
  selector: 'app-patients-list',
  standalone: true,
  imports: [DatePipe, Pager],
  templateUrl: './patients-list.html',
  styleUrls: ['../dashboard-theme.css', './patients-list.css'],
})
export class PatientsList {
  readonly pageSize = PAGE_SIZE;
  page = 1;

  // The full list is worked out only when the visits or the search change,
  // not on every screen update (that recalculation also made this page slow).
  private cacheKey: unknown[] = [];
  private cached: Visit[] = [];

  constructor(readonly store: DashboardStore) {}

  get patients(): Visit[] {
    const key = [this.store.visits, this.store.searchTerm];
    if (key.some((part, i) => part !== this.cacheKey[i])) {
      this.cacheKey = key;
      this.cached = this.store.patients;
      this.page = 1;
    }
    return this.cached;
  }

  get pageRows(): Visit[] {
    const start = (this.page - 1) * PAGE_SIZE;
    return this.patients.slice(start, start + PAGE_SIZE);
  }

  /** "Ravi Kumar" -> "RK" */
  initials(name: string | undefined): string {
    const words = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (words.length > 1) return (words[0][0] + words[1][0]).toUpperCase();
    return (words[0] || '?').slice(0, 2).toUpperCase();
  }

  /** Same colour for the same name, from a small calm palette. */
  tone(name: string | undefined): number {
    let sum = 0;
    for (const ch of String(name || '')) sum += ch.charCodeAt(0);
    return sum % 6;
  }
}
