import { API_BASE } from './api';
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';

// One batch of a medicine held at the pharmacy desk. Expiry is a YYYY-MM-DD
// string (or "" when unknown), like followUpDate elsewhere in the app.
// Low-stock / expiry badges are computed in the pharmacy page, not here.
export interface StockItem {
  _id: string;
  name: string;
  batch: string;
  quantity: number;
  expiryDate: string;
  lowStockThreshold: number;
  createdAt?: string;
  updatedAt?: string;
}

// Fields the add / edit form sends. _id is only present when editing.
export interface StockItemBody {
  name: string;
  batch: string;
  quantity: number;
  expiryDate: string;
  lowStockThreshold: number;
}

// One batch a dispense took units from: quantity is what is left afterwards.
export interface DispenseUpdate {
  id: string;
  batch: string;
  taken: number;
  quantity: number;
}

// One prescribed medicine line: dispensed is 1 when stock covered it, else 0;
// short is 1 when stock ran out. Quantities are pack counts, so one line
// dispenses exactly 1 unit (see BE/stock.js).
export interface DispenseResult {
  medicine: string;
  dispensed: number;
  short: number;
  updates: DispenseUpdate[];
}

@Injectable({
  providedIn: 'root',
})
export class StockService {
  private readonly url = `${API_BASE}/stock`;

  private readonly options = {
    withCredentials: true,
  };

  constructor(private http: HttpClient) {}

  list() {
    return this.http.get<StockItem[]>(this.url, this.options);
  }

  add(body: StockItemBody) {
    return this.http.post<StockItem>(this.url, body, this.options);
  }

  update(id: string, body: StockItemBody) {
    return this.http.put<StockItem>(`${this.url}/${id}`, body, this.options);
  }

  remove(id: string) {
    return this.http.delete<{ ok: boolean }>(`${this.url}/${id}`, this.options);
  }

  // Takes the visit's prescribed medicines out of stock (1 unit per line).
  // Missing stock never fails: it comes back as short: 1 for that line.
  dispense(visitId: string) {
    return this.http.post<{ results: DispenseResult[] }>(
      `${this.url}/dispense`,
      { visitId },
      this.options,
    );
  }
}
