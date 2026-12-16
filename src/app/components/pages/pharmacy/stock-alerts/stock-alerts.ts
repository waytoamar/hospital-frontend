import { Component, EventEmitter, Input, Output } from '@angular/core';
import { StockItem } from '../../../../services/stock';

const SOON_DAYS = 30;
const SHOW = 5;

interface Alert {
  item: StockItem;
  note: string;
}

// Two cards at the top of the pharmacy desk: medicines running low, and batches
// expiring in the next 30 days (or already expired).
@Component({
  selector: 'app-stock-alerts',
  standalone: true,
  templateUrl: './stock-alerts.html',
  styleUrl: './stock-alerts.css',
})
export class StockAlerts {
  @Input() items: StockItem[] = [];
  /** "View stock" was pressed */
  @Output() openStock = new EventEmitter<void>();

  readonly show = SHOW;

  get lowStock(): Alert[] {
    return this.items
      .filter((item) => item.quantity <= item.lowStockThreshold && !this.isExpired(item))
      .sort((a, b) => a.quantity - b.quantity)
      .map((item) => ({ item, note: item.quantity === 0 ? 'Out of stock' : `${item.quantity} left` }));
  }

  get expiring(): Alert[] {
    return this.items
      .map((item) => ({ item, days: this.daysLeft(item) }))
      .filter((row): row is { item: StockItem; days: number } => row.days !== null && row.days <= SOON_DAYS && row.item.quantity > 0)
      .sort((a, b) => a.days - b.days)
      .map(({ item, days }) => ({
        item,
        note: days < 0 ? 'Expired' : days === 0 ? 'Expires today' : `${days} day${days === 1 ? '' : 's'} left`,
      }));
  }

  expiredCount(): number {
    return this.items.filter((item) => this.isExpired(item) && item.quantity > 0).length;
  }

  private isExpired(item: StockItem): boolean {
    const days = this.daysLeft(item);
    return days !== null && days < 0;
  }

  /** Whole days until the expiry date (negative = expired), null when none was entered. */
  private daysLeft(item: StockItem): number | null {
    if (!item.expiryDate || !/^\d{4}-\d{2}-\d{2}$/.test(item.expiryDate)) return null;
    const [y, m, d] = item.expiryDate.split('-').map(Number);
    const expiry = new Date(y, m - 1, d);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return Math.round((expiry.getTime() - today.getTime()) / 86400000);
  }
}
