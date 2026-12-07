import { Component, EventEmitter, Input, Output } from '@angular/core';

/**
 * "Showing 1–50 of 1,150   ‹ Prev  2 / 23  Next ›" under a long list.
 * Long lists show one page at a time so the screen opens at once
 * (drawing 1,000+ table rows was what made Patients / Records slow to open).
 */
@Component({
  selector: 'app-pager',
  standalone: true,
  templateUrl: './pager.html',
  styleUrl: './pager.css',
})
export class Pager {
  @Input() page = 1;
  @Input() pageSize = 50;
  @Input() total = 0;
  @Input() label = 'items';
  @Output() pageChange = new EventEmitter<number>();

  get pages(): number {
    return Math.max(1, Math.ceil(this.total / this.pageSize));
  }

  get from(): number {
    return this.total ? (this.page - 1) * this.pageSize + 1 : 0;
  }

  get to(): number {
    return Math.min(this.total, this.page * this.pageSize);
  }

  go(page: number): void {
    const next = Math.min(this.pages, Math.max(1, page));
    if (next !== this.page) {
      this.pageChange.emit(next);
    }
  }

  count(value: number): string {
    return value.toLocaleString('en-IN');
  }
}
