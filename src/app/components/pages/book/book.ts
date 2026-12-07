import { PhoneInput } from '../../shared/phone-input/phone-input';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { SiteLayout } from '../../layout/site-layout/site-layout';
import { CLINIC } from '../../shared/clinic-info';
import {
  BookingConfirmation,
  BookingService,
  PublicInfo,
  SlotInfo,
  SlotsResponse,
} from '../../../services/booking';

interface DayOption {
  day: string; // YYYY-MM-DD
  label: string; // "Today, Mon 7 Dec" style label
  closed: boolean;
  reason: string;
  slots: SlotInfo[];
  capacity: number;
  booked: number;
  loaded: boolean;
  loadFailed: boolean;
}

// Dates are clinic-time (Asia/Kolkata) days, like the backend's todayStr().
// UTC arithmetic is used so adding days never shifts across a timezone edge.
const CLINIC_TZ = 'Asia/Kolkata';

function clinicToday(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: CLINIC_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function addDays(day: string, n: number): string {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

function dayLabel(day: string, offset: number): string {
  const [y, m, d] = day.split('-').map(Number);
  const label = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'UTC',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(new Date(Date.UTC(y, m - 1, d)));
  if (offset === 0) return `Today, ${label}`;
  if (offset === 1) return `Tomorrow, ${label}`;
  return label;
}

// Public "Book appointment" page (/book). No login: anyone can pick a day
// and time and get a token. Payment is at the clinic only — this page never
// collects payment details and never renders a scannable QR code.
@Component({
  selector: 'app-book',
  standalone: true,
  imports: [FormsModule, RouterLink, SiteLayout, PhoneInput],
  templateUrl: './book.html',
  styleUrls: ['../../shared/styles/site.css', './book.css'],
})
export class Book implements OnInit {
  readonly clinic = CLINIC;
  readonly genders = ['Male', 'Female', 'Other'];

  days: DayOption[] = [];
  selectedDay: DayOption | null = null;
  selectedTime = '';

  patientName = '';
  age = '';
  gender = '';
  phone = '';
  problem = '';

  publicInfo: PublicInfo | null = null;
  loadingDays = true;
  daysError = '';
  booking = false;
  errorMessage = '';
  existingToken = '';
  confirmation: BookingConfirmation | null = null;

  constructor(private bookingService: BookingService) {}

  ngOnInit(): void {
    const today = clinicToday();
    this.days = Array.from({ length: 7 }, (_, offset): DayOption => {
      const day = addDays(today, offset);
      return {
        day,
        label: dayLabel(day, offset),
        closed: false,
        reason: '',
        slots: [],
        capacity: 0,
        booked: 0,
        loaded: false,
        loadFailed: false,
      };
    });
    this.loadPublicInfo();
    this.loadAllDays();
  }

  // The payment box on the confirmation screen. The UPI ID is a display
  // string only; when it is empty (or still unknown) only "Pay at the
  // clinic" is shown, never a QR code.
  get upiId(): string {
    return this.publicInfo?.upiId || '';
  }

  get timings(): string {
    return this.publicInfo?.timings || '';
  }

  // A day cannot be picked when it is closed, or when every slot is taken
  // (the day's capacity is full — see BE/slots.js for why this is per day).
  dayDisabled(option: DayOption): boolean {
    // A day that failed to load stays tappable: tapping it retries the load.
    if (option.loadFailed) return false;
    if (!option.loaded) return true;
    if (option.closed) return true;
    return option.slots.length > 0 && option.slots.every((slot) => !slot.available);
  }

  dayNote(option: DayOption): string {
    if (!option.loaded) return option.loadFailed ? 'Could not load' : 'Loading…';
    if (option.closed) return option.reason || 'Closed';
    if (option.slots.length > 0 && option.slots.every((slot) => !slot.available)) {
      return 'Fully booked';
    }
    return `${Math.max(0, option.capacity - option.booked)} left`;
  }

  selectDay(option: DayOption): void {
    if (this.dayDisabled(option)) return;
    this.selectedDay = option;
    this.selectedTime = '';
    this.errorMessage = '';
    this.existingToken = '';
    if (option.loadFailed) this.loadDay(option);
  }

  selectTime(time: string): void {
    this.selectedTime = time;
    this.errorMessage = '';
  }

  book(): void {
    if (this.booking || this.confirmation) return;
    this.errorMessage = '';
    this.existingToken = '';

    if (!this.selectedDay) {
      this.errorMessage = 'Please choose a day first.';
      return;
    }
    if (!this.selectedTime) {
      this.errorMessage = 'Please choose a time slot.';
      return;
    }
    if (!this.patientName.trim()) {
      this.errorMessage = 'Please enter the patient name.';
      return;
    }
    if (!/^\d{1,3}$/.test(this.age.trim()) || Number(this.age.trim()) > 120) {
      this.errorMessage = 'Please enter a valid age (up to 120).';
      return;
    }
    if (!this.genders.includes(this.gender)) {
      this.errorMessage = 'Please select Male, Female or Other.';
      return;
    }
    if (!/^\d{10}$/.test(this.phone.trim())) {
      this.errorMessage = 'Please enter a 10-digit mobile number.';
      return;
    }

    this.booking = true;
    this.bookingService
      .book({
        patientName: this.patientName.trim(),
        age: this.age.trim(),
        gender: this.gender,
        phone: this.phone.trim(),
        problem: this.problem.trim(),
        day: this.selectedDay.day,
        time: this.selectedTime,
      })
      .subscribe({
        next: (confirmation) => {
          this.booking = false;
          this.confirmation = confirmation;
        },
        error: (error: HttpErrorResponse) => {
          this.booking = false;
          this.errorMessage = this.messageFrom(error);
          const body = (error.error || {}) as {
            duplicate?: boolean;
            token?: string;
            full?: boolean;
          };
          if (error.status === 409 && body.duplicate && body.token) {
            this.existingToken = body.token;
          }
          // The day may have filled up (or closed) while the form was open:
          // refresh it so the slot buttons tell the truth.
          if (this.selectedDay) this.loadDay(this.selectedDay);
        },
      });
  }

  bookAnother(): void {
    this.confirmation = null;
    this.selectedDay = null;
    this.selectedTime = '';
    this.patientName = '';
    this.age = '';
    this.gender = '';
    this.phone = '';
    this.problem = '';
    this.errorMessage = '';
    this.existingToken = '';
    this.loadAllDays();
  }

  private loadPublicInfo(): void {
    this.bookingService.getPublicInfo().subscribe({
      next: (info) => {
        this.publicInfo = info;
      },
      // Without it the page still works: payment falls back to "Pay at the
      // clinic" and the slot list is what matters.
      error: () => {
        this.publicInfo = null;
      },
    });
  }

  private loadAllDays(): void {
    this.loadingDays = true;
    this.daysError = '';
    const requests = this.days.map((option) =>
      this.bookingService.getSlots(option.day).pipe(catchError(() => of(null))),
    );
    forkJoin(requests).subscribe({
      next: (results) => {
        this.loadingDays = false;
        results.forEach((response, index) => {
          if (response) this.applySlots(this.days[index], response);
          else {
            this.days[index].loaded = false;
            this.days[index].loadFailed = true;
          }
        });
        // Keep the selected day in step if its numbers changed.
        if (this.selectedDay) {
          const fresh = this.days.find((d) => d.day === this.selectedDay?.day);
          if (fresh?.loaded) this.selectedDay = fresh;
        }
      },
      error: () => {
        this.loadingDays = false;
        this.daysError = 'Could not load the appointment days. Please try again.';
      },
    });
  }

  private loadDay(option: DayOption): void {
    this.bookingService
      .getSlots(option.day)
      .pipe(catchError(() => of(null)))
      .subscribe((response) => {
        if (response) this.applySlots(option, response);
        else {
          option.loaded = false;
          option.loadFailed = true;
        }
      });
  }

  private applySlots(option: DayOption, response: SlotsResponse): void {
    option.closed = response.closed;
    option.reason = response.reason;
    option.slots = response.slots;
    option.capacity = response.capacity;
    option.booked = response.booked;
    option.loaded = true;
    option.loadFailed = false;
  }

  private messageFrom(error: HttpErrorResponse): string {
    const body = (error.error || {}) as { message?: string };
    if (typeof body.message === 'string' && body.message) return body.message;
    if (error.status === 429) return 'Too many booking attempts. Please try again later.';
    if (error.status === 409) return 'That day is fully booked. Please choose another day.';
    return 'Booking failed. Please check the details and try again.';
  }
}
