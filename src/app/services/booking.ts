import { API_BASE } from './api';
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';

// Public online booking (the /book page). These endpoints need no login,
// so the calls are plain: no session cookie is sent with them.
export interface SlotInfo {
  time: string; // "HH:MM" start time
  available: boolean; // false when the day is full (capacity is per day, not per slot)
}

export interface SlotsResponse {
  day: string; // YYYY-MM-DD
  closed: boolean;
  reason: string; // "" when open, e.g. "Weekly off" or the holiday reason
  slots: SlotInfo[];
  capacity: number; // bookings allowed per day
  booked: number; // bookings already made that day, all channels
}

export interface PublicInfo {
  clinicName: string;
  upiId: string; // display string only; "" when the clinic has not set one
  payAtClinic: boolean;
  timings: string;
}

export interface BookingRequest {
  patientName: string;
  age: string; // 1-3 digits, up to 120 (same rule as the desk)
  gender: string; // Male | Female | Other
  phone: string; // exactly 10 digits
  problem: string; // saved as the visit's symptoms; may be empty
  day: string; // YYYY-MM-DD
  time: string; // "HH:MM", one of the day's offered slots
}

export interface BookingConfirmation {
  token: string;
  day: string;
  time: string;
  patientId: string;
  patientName: string;
}

@Injectable({ providedIn: 'root' })
export class BookingService {
  constructor(private http: HttpClient) {}

  getSlots(day: string) {
    return this.http.get<SlotsResponse>(`${API_BASE}/slots`, {
      params: { date: day },
    });
  }

  getPublicInfo() {
    return this.http.get<PublicInfo>(`${API_BASE}/public-info`);
  }

  book(request: BookingRequest) {
    return this.http.post<BookingConfirmation>(`${API_BASE}/slots/book`, request);
  }
}
