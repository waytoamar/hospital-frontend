import { API_BASE } from './api';
import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';

// One day of the analytics range, as returned by GET /api/analytics.
// Every number here is worked out by the backend; the charts only draw it.
export interface AnalyticsDay {
  day: string; // YYYY-MM-DD
  patients: number;
  newPatients: number;
  repeatPatients: number;
  cash: number;
  upi: number;
  total: number;
}

export interface DiseaseMix {
  disease: string;
  count: number;
}

export interface AnalyticsTotals {
  patients: number;
  newPatients: number;
  repeatPatients: number;
  cash: number;
  upi: number;
  total: number;
}

export interface AnalyticsResponse {
  from: string;
  to: string;
  daily: AnalyticsDay[];
  diseaseMix: DiseaseMix[];
  totals: AnalyticsTotals;
}

@Injectable({
  providedIn: 'root',
})
export class AnalyticsService {
  private readonly url = `${API_BASE}/analytics`;

  private readonly options = {
    withCredentials: true,
  };

  constructor(private http: HttpClient) {}

  getAnalytics(from: string, to: string) {
    const params = new HttpParams().set('from', from).set('to', to);
    return this.http.get<AnalyticsResponse>(this.url, {
      ...this.options,
      params,
    });
  }
}
