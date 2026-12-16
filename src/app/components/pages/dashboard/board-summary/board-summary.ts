import { Component } from '@angular/core';
import { Visit } from '../../../../services/visit';
import { DashboardStore } from '../dashboard.store';

interface Slice {
  label: string;
  count: number;
  color: string;
}

// Top of "Today's board": greeting, today's numbers, queue chart and average waiting time.
@Component({
  selector: 'app-board-summary',
  standalone: true,
  templateUrl: './board-summary.html',
  styleUrl: './board-summary.css',
})
export class BoardSummary {
  constructor(readonly store: DashboardStore) {}

  get greeting(): string {
    const hour = this.store.now.getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  }

  /** Today's visits except "No show" */
  get patientsToday(): number {
    return this.store.todayVisits.filter((visit) => visit.status !== 'No show').length;
  }

  get reportsReady(): number {
    return this.store.boardLab.filter((visit) => visit.labReady).length;
  }

  /** Average minutes from arriving (or registering) to the doctor pressing Start, today. */
  get averageWait(): number | null {
    const waits = this.store.todayVisits
      .filter((visit) => visit.consultStartedAt)
      .map((visit) => this.waitMinutes(visit))
      .filter((minutes): minutes is number => minutes !== null && minutes >= 0 && minutes < 600);
    if (!waits.length) return null;
    return Math.round(waits.reduce((sum, minutes) => sum + minutes, 0) / waits.length);
  }

  get slices(): Slice[] {
    const today = this.store.todayVisits;
    const count = (status: string) => today.filter((visit) => visit.status === status).length;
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
