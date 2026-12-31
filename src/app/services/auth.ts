import { API_BASE } from './api';
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { finalize, tap } from 'rxjs';

export type Role = 'doctor' | 'receptionist' | 'pharmacist' | 'lab';

export interface Doctor {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string;
  preferences: { defaultView: string };
}

// Doctor gets everything; staff only get name + photo
type Person = Partial<Doctor> & { displayName: string; avatarUrl: string };

interface SessionResponse {
  role?: Role;
  /** The staff member's own name (receptionist / pharmacist / lab login) */
  name?: string;
  doctor: Person;
}

export const homeFor = (role: Role): string =>
  role === 'doctor'
    ? '/dashboard'
    : role === 'receptionist'
      ? '/reception'
      : role === 'lab'
        ? '/lab'
        : '/pharmacy';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly url = `${API_BASE}/auth`;
  private doctor: Person | null = null;
  private role: Role | null = null;
  private staffName = '';

  constructor(private http: HttpClient) {}

  private remember = (response: SessionResponse, fallback: Role = 'doctor') => {
    this.doctor = response.doctor;
    this.role = response.role || fallback;
    this.staffName = this.role === 'doctor' ? '' : response.name || '';
  };

  login(username: string, password: string) {
    return this.http
      .post<SessionResponse>(`${this.url}/login`, { username, password }, { withCredentials: true })
      .pipe(tap((response) => this.remember(response, 'doctor')));
  }

  pinLogin(role: Exclude<Role, 'doctor'>, pin: string) {
    return this.http
      .post<SessionResponse>(`${this.url}/pin-login`, { role, pin }, { withCredentials: true })
      .pipe(tap((response) => this.remember(response, role)));
  }

  me() {
    return this.http
      .get<SessionResponse>(`${this.url}/me`, { withCredentials: true })
      .pipe(tap((response) => this.remember(response)));
  }

  isLoggedIn(): boolean {
    return this.doctor !== null;
  }

  getRole(): Role | null {
    return this.role;
  }

  /** Name shown in the top bar: the staff member's own name, or the doctor's. */
  getUsername(): string {
    return this.staffName || this.doctor?.displayName || this.doctor?.username || 'Doctor';
  }

  /** Forget the signed-in person and any patient draft kept on this computer. */
  clearSession(): void {
    this.doctor = null;
    this.role = null;
    this.staffName = '';
    try {
      // Visit drafts hold patient details: they must not survive logout
      // on a shared clinic computer. UI preferences (sidebar, paper) stay.
      for (const key of Object.keys(localStorage)) {
        if (key.toLowerCase().includes('draft')) {
          localStorage.removeItem(key);
        }
      }
      sessionStorage.clear();
    } catch {
      // Storage blocked (private window): nothing was kept there anyway.
    }
  }

  logout() {
    // Callers MUST subscribe: an unsubscribed Observable never sends the
    // request, so the server session cookie would stay alive. Local state
    // is cleared in finalize, so it is forgotten even if the call fails.
    return this.http
      .post(`${this.url}/logout`, {}, { withCredentials: true })
      .pipe(finalize(() => this.clearSession()));
  }
}
