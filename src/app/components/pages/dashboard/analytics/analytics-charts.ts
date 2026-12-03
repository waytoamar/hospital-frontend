// Pure helpers for the dependency-free SVG charts on the Analytics screen.
// Each takes plain numbers and returns SVG attribute values, so the charts
// can be drawn (and reasoned about) without any chart library or DOM access.

export interface ChartBox {
  width: number;
  height: number;
  padLeft: number;
  padRight: number;
  padTop: number;
  padBottom: number;
}

// Plot area shared by the line and bar charts.
export const CHART_BOX: ChartBox = {
  width: 640,
  height: 220,
  padLeft: 40,
  padRight: 8,
  padTop: 12,
  padBottom: 26,
};

export function plotWidth(box: ChartBox): number {
  return box.width - box.padLeft - box.padRight;
}

export function plotHeight(box: ChartBox): number {
  return box.height - box.padTop - box.padBottom;
}

// Highest value to scale against; never 0, so an all-zero series still
// draws a flat line on the baseline instead of dividing by zero.
export function chartMax(values: number[]): number {
  return Math.max(1, ...values);
}

// Height in pixels for a value, given the series maximum.
export function scaledHeight(value: number, max: number, height: number): number {
  if (max <= 0) return 0;
  return (Math.max(0, value) / max) * height;
}

// X position of the i-th of `count` points, spread across the plot area.
export function xFor(index: number, count: number, box: ChartBox): number {
  if (count <= 1) return box.padLeft + plotWidth(box) / 2;
  return box.padLeft + (index / (count - 1)) * plotWidth(box);
}

// Y position of a value: larger values sit higher in the SVG.
export function yFor(value: number, max: number, box: ChartBox): number {
  return box.padTop + plotHeight(box) - scaledHeight(value, max, plotHeight(box));
}

// "M x,y L x,y ..." path through the daily values (patients line chart).
export function linePath(values: number[], box: ChartBox): string {
  const max = chartMax(values);
  return values
    .map((value, i) => `${i === 0 ? 'M' : 'L'}${xFor(i, values.length, box)},${yFor(value, max, box)}`)
    .join(' ');
}

// The same line, closed down to the baseline so it can be filled as an area.
export function areaPath(values: number[], box: ChartBox): string {
  if (!values.length) return '';
  const baseline = box.padTop + plotHeight(box);
  const lastX = xFor(values.length - 1, values.length, box);
  return `${linePath(values, box)} L${lastX},${baseline} L${xFor(0, values.length, box)},${baseline} Z`;
}

// Width of one bar when `count` bars share the plot area, with a small gap.
export function barWidth(count: number, box: ChartBox): number {
  if (count <= 0) return 0;
  const slot = plotWidth(box) / count;
  return Math.max(1, slot * 0.7);
}

// Left edge of the i-th bar.
export function barX(index: number, count: number, box: ChartBox): number {
  const slot = plotWidth(box) / Math.max(1, count);
  return box.padLeft + index * slot + (slot - barWidth(count, box)) / 2;
}

// Width of a horizontal disease bar, out of `maxWidth` for the largest count.
export function diseaseBarWidth(count: number, max: number, maxWidth: number): number {
  return scaledHeight(count, chartMax([max]), maxWidth);
}

// Donut segment: how much of the circle this share covers, as the
// stroke-dasharray / stroke-dashoffset pair for a <circle>.
export function donutSegment(
  value: number,
  total: number,
  circumference: number,
  offsetFraction: number,
): { dasharray: string; dashoffset: number } {
  const fraction = total > 0 ? Math.max(0, value) / total : 0;
  const length = fraction * circumference;
  return {
    dasharray: `${length} ${circumference - length}`,
    dashoffset: -offsetFraction * circumference,
  };
}

export function donutCircumference(radius: number): number {
  return 2 * Math.PI * radius;
}

// "2026-12-03" -> "3 Dec", for the day labels under the charts.
export function dayLabel(day: string): string {
  const date = new Date(`${day}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return day;
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
}

// Shorten a long disease name for its bar label; the full name stays in
// the bar's <title> and in the count text next to it.
export function shortLabel(label: string, maxLength = 26): string {
  return label.length > maxLength ? `${label.slice(0, maxLength - 1)}…` : label;
}
