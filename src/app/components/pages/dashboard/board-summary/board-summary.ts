import { Component } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Visit } from '../../../../services/visit';
import { DashboardStore } from '../dashboard.store';
import { patientKey, visitTime } from '../visit-format';

interface Slice {
  label: string;
  count: number;
  color: string;
}

const localDay = (date: Date) => date.toLocaleDateString('en-CA'); // YYYY-MM-DD

// Top of "Today's board": greeting, the day's numbers, queue chart and average waiting time.
// A date box (like Collections) shows the same numbers for any earlier day.
@Component({
  selector: 'app-board-summary',
  standalone: true,
  imports: [DatePipe, FormsModule],
  templateUrl: './board-summary.html',
  styleUrl: './board-summary.css',
})
export class BoardSummary {
  /** Chosen day (YYYY-MM-DD), kept in the store so the board and Collections follow it too */
  get day(): string {
    return this.store.boardDay;
  }

  set day(value: string) {
    this.store.boardDay = value;
  }

  // Visits of the chosen day, worked out again only when the visits or the day change
  private cacheKey: unknown[] = [];
  private cachedVisits: Visit[] = [];

  constructor(readonly store: DashboardStore) {}

  get isToday(): boolean {
    return this.store.isBoardToday;
  }

  get greeting(): string {
    const hour = this.store.now.getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  }

  showToday(): void {
    this.day = localDay(new Date());
  }

  /** One day back (-1) or forward (+1); never past today. */
  moveDay(step: number): void {
    const date = new Date(`${this.day}T00:00:00`);
    date.setDate(date.getDate() + step);
    const next = localDay(date);
    this.day = next > localDay(new Date()) ? localDay(new Date()) : next;
  }

  /** Opens the browser's calendar for the hidden date box. */
  openCalendar(input: HTMLInputElement): void {
    try {
      input.showPicker();
    } catch {
      input.focus();
      input.click();
    }
  }

  /** All visits of the chosen day */
  get dayVisits(): Visit[] {
    const key = [this.store.visits, this.day];
    if (key.some((part, i) => part !== this.cacheKey[i])) {
      this.cacheKey = key;
      this.cachedVisits = this.store.visits.filter(
        (visit) => (visit.visitDay || (visit.visitDate ? localDay(new Date(visit.visitDate)) : '')) === this.day,
      );
    }
    return this.cachedVisits;
  }

  /** The day's visits except "No show" */
  get patientsToday(): number {
    return this.dayVisits.filter((visit) => visit.status !== 'No show').length;
  }

  get waiting(): number {
    return this.dayVisits.filter((visit) => visit.status === 'Waiting').length;
  }

  get reportsReady(): number {
    if (this.isToday) {
      return this.store.boardLab.filter((visit) => visit.labReady).length;
    }
    return this.dayVisits.filter((visit) => visit.labReady).length;
  }

  /** Follow-ups due in the 7 days from the chosen day (only the patient's latest visit counts). */
  get followUps(): number {
    if (this.isToday) {
      return this.store.boardFollowUps.length;
    }
    const start = this.day;
    const endDate = new Date(`${this.day}T00:00:00`);
    endDate.setDate(endDate.getDate() + 7);
    const end = localDay(endDate);
    const latest = new Map<string, number>();
    for (const visit of this.store.visits) {
      const key = patientKey(visit);
      latest.set(key, Math.max(latest.get(key) ?? 0, visitTime(visit)));
    }
    return this.store.visits.filter(
      (visit) =>
        !!visit.followUpDate &&
        visit.followUpDate >= start &&
        visit.followUpDate <= end &&
        visitTime(visit) >= (latest.get(patientKey(visit)) ?? 0),
    ).length;
  }

  /** Average minutes from arriving (or registering) to the doctor pressing Start, that day. */
  get averageWait(): number | null {
    const waits = this.dayVisits
      .filter((visit) => visit.consultStartedAt)
      .map((visit) => this.waitMinutes(visit))
      .filter((minutes): minutes is number => minutes !== null && minutes >= 0 && minutes < 600);
    if (!waits.length) return null;
    return Math.round(waits.reduce((sum, minutes) => sum + minutes, 0) / waits.length);
  }

  get slices(): Slice[] {
    const visits = this.dayVisits;
    const count = (status: string) => visits.filter((visit) => visit.status === status).length;
    return [
      { label: 'Waiting', count: count('Waiting'), color: '#e0a100' },
      { label: 'In consultation', count: count('In consultation'), color: '#e0533a' },
      { label: 'At lab', count: count('Lab investigation'), color: '#7c5ce0' },
      { label: 'Completed', count: count('Completed'), color: '#1f9d5c' },
      { label: 'No show', count: count('No show'), color: '#94a3b8' },
    ];
  }

  get totalToday(): number {
    return this.slices.reduce((sum, slice) => sum + slice.count, 0);
  }

  /** conic-gradient for the ring chart */
  get donut(): string {
    const total = this.totalToday;
    if (!total) return 'conic-gradient(#e8edf2 0 100%)';
    let start = 0;
    const parts = this.slices
      .filter((slice) => slice.count)
      .map((slice) => {
        const end = start + (slice.count / total) * 100;
        const part = `${slice.color} ${start}% ${end}%`;
        start = end;
        return part;
      });
    return `conic-gradient(${parts.join(', ')})`;
  }

  percent(count: number): number {
    return this.totalToday ? Math.round((count / this.totalToday) * 100) : 0;
  }

  private waitMinutes(visit: Visit): number | null {
    const from = visit.arrivedAt || visit.visitDate;
    if (!from || !visit.consultStartedAt) return null;
    return (new Date(visit.consultStartedAt).getTime() - new Date(from).getTime()) / 60000;
  }
}
