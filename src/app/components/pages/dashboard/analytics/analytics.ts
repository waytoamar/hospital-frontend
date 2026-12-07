import { Component, OnInit, Input, booleanAttribute } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  AnalyticsDay,
  AnalyticsResponse,
  AnalyticsService,
} from '../../../../services/analytics';
import {
  CHART_BOX,
  areaPath,
  barWidth,
  barX,
  chartMax,
  dayLabel,
  donutCircumference,
  donutSegment,
  diseaseBarWidth,
  linePath,
  plotHeight,
  scaledHeight,
  shortLabel,
  xFor,
  yFor,
} from './analytics-charts';

// Doctor-only analytics screen (/analytics): daily patients, collections,
// disease mix and new vs repeat patients, drawn as dependency-free SVG.
// Every number comes from GET /api/analytics; this screen only draws it.
@Component({
  selector: 'app-analytics',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './analytics.html',
  styleUrls: ['../dashboard-theme.css', './analytics.css'],
})
export class Analytics implements OnInit {
  /** Shown inside the doctor dashboard (sidebar and top bar already there). */
  @Input({ transform: booleanAttribute }) embedded = false;

  readonly box = CHART_BOX;

  from = '';
  to = '';
  data: AnalyticsResponse | null = null;
  loading = false;
  error = '';

  // Donut geometry (new vs repeat): a circle drawn with two strokes.
  readonly donutRadius = 52;
  readonly donutCircumference = donutCircumference(this.donutRadius);

  constructor(
    private analyticsService: AnalyticsService,
    private router: Router,
  ) {}

  ngOnInit(): void {
    const today = new Date().toLocaleDateString('en-CA');
    const start = new Date();
    start.setDate(start.getDate() - 29);
    this.to = today;
    this.from = start.toLocaleDateString('en-CA');
    this.load();
  }

  get hasData(): boolean {
    return !!this.data;
  }

  // "No visits in this range": nothing was registered and nothing was
  // collected in the whole range, so every chart would be empty.
  get isEmpty(): boolean {
    const totals = this.data?.totals;
    return !!this.data && totals !== undefined && totals.patients === 0 && totals.total === 0;
  }

  get days(): AnalyticsDay[] {
    return this.data?.daily ?? [];
  }

  get maxPatients(): number {
    return chartMax(this.days.map((day) => day.patients));
  }

  get maxCollection(): number {
    return chartMax(this.days.map((day) => day.total));
  }

  get maxDisease(): number {
    return chartMax((this.data?.diseaseMix ?? []).map((item) => item.count));
  }

  // Gridline values for the two trend charts (top, middle, baseline).
  get patientTicks(): { value: number; y: number }[] {
    return this.ticks(this.maxPatients);
  }

  get collectionTicks(): { value: number; y: number }[] {
    return this.ticks(this.maxCollection);
  }

  // Day labels under the trend charts: at most 8, evenly spaced, so a
  // year-long range stays readable.
  get labelIndices(): number[] {
    const count = this.days.length;
    if (count === 0) return [];
    const shown = Math.min(8, count);
    const indices: number[] = [];
    for (let i = 0; i < shown; i++) {
      indices.push(Math.round((i * (count - 1)) / (shown - 1 || 1)));
    }
    return [...new Set(indices)];
  }

  get peakDay(): AnalyticsDay | null {
    return this.days.reduce<AnalyticsDay | null>(
      (peak, day) => (!peak || day.patients > peak.patients ? day : peak),
      null,
    );
  }

  get peakCollectionDay(): AnalyticsDay | null {
    return this.days.reduce<AnalyticsDay | null>(
      (peak, day) => (!peak || day.total > peak.total ? day : peak),
      null,
    );
  }

  get newPercent(): number {
    const totals = this.data?.totals;
    if (!totals || totals.patients === 0) return 0;
    return Math.round((totals.newPatients / totals.patients) * 100);
  }

  get repeatPercent(): number {
    const totals = this.data?.totals;
    if (!totals || totals.patients === 0) return 0;
    return 100 - this.newPercent;
  }

  // The new-patients segment starts at the top of the circle (the
  // <g> in the template rotates it there); the repeat segment starts
  // where the new segment ends, so the two never overlap.
  get newSegment(): { dasharray: string; dashoffset: number } {
    const totals = this.data?.totals;
    return donutSegment(totals?.newPatients ?? 0, totals?.patients ?? 0, this.donutCircumference, 0);
  }

  get repeatSegment(): { dasharray: string; dashoffset: number } {
    const totals = this.data?.totals;
    const newFraction = totals && totals.patients > 0 ? totals.newPatients / totals.patients : 0;
    return donutSegment(
      totals?.repeatPatients ?? 0,
      totals?.patients ?? 0,
      this.donutCircumference,
      newFraction,
    );
  }

  load(): void {
    this.error = '';
    if (!this.from || !this.to || this.from > this.to) {
      this.error = 'Choose a From date that is not after the To date.';
      return;
    }
    this.loading = true;
    this.analyticsService.getAnalytics(this.from, this.to).subscribe({
      next: (data) => {
        this.data = data;
        this.loading = false;
      },
      error: (err) => {
        this.loading = false;
        if (err.status === 401 || err.status === 403) {
          this.router.navigate(['/login']);
          return;
        }
        this.error = err?.error?.message || 'Analytics could not be loaded. Please try again.';
      },
    });
  }

  // ---- SVG geometry, delegated to the pure helpers ----

  patientsLine(): string {
    return linePath(
      this.days.map((day) => day.patients),
      this.box,
    );
  }

  patientsArea(): string {
    return areaPath(
      this.days.map((day) => day.patients),
      this.box,
    );
  }

  labelX(index: number): number {
    return xFor(index, this.days.length, this.box);
  }

  labelFor(day: string): string {
    return dayLabel(day);
  }

  barGeometry(day: AnalyticsDay, index: number): {
    x: number;
    width: number;
    cashY: number;
    cashHeight: number;
    upiY: number;
    upiHeight: number;
  } {
    const height = plotHeight(this.box);
    const cashHeight = scaledHeight(day.cash, this.maxCollection, height);
    const upiHeight = scaledHeight(day.upi, this.maxCollection, height);
    const baseline = this.box.padTop + height;
    return {
      x: barX(index, this.days.length, this.box),
      width: barWidth(this.days.length, this.box),
      cashY: baseline - cashHeight - upiHeight,
      cashHeight,
      upiY: baseline - upiHeight,
      upiHeight,
    };
  }

  // One stacked bar per day, precomputed so the template does not
  // call the geometry helpers once per attribute.
  get collectionBars(): {
    day: AnalyticsDay;
    x: number;
    width: number;
    cashY: number;
    cashHeight: number;
    upiY: number;
    upiHeight: number;
  }[] {
    return this.days.map((day, index) => ({ day, ...this.barGeometry(day, index) }));
  }

  diseaseWidth(count: number): number {
    return diseaseBarWidth(count, this.maxDisease, 300);
  }

  diseaseLabel(disease: string): string {
    return shortLabel(disease);
  }

  patientY(value: number): number {
    return yFor(value, this.maxPatients, this.box);
  }

  collectionY(value: number): number {
    return yFor(value, this.maxCollection, this.box);
  }

  private ticks(max: number): { value: number; y: number }[] {
    const mid = Math.round(max / 2);
    return [
      { value: max, y: yFor(max, max, this.box) },
      { value: mid, y: yFor(mid, max, this.box) },
      { value: 0, y: yFor(0, max, this.box) },
    ];
  }
}
