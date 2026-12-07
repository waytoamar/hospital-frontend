import { Component, OnInit, Input, booleanAttribute } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { StaffAdminService, StaffMember, StaffRole } from '../../../services/staff-admin';

const ROLES: { key: StaffRole; label: string; title: string; icon: string }[] = [
  { key: 'receptionist', label: 'Receptionist', title: 'Receptionists', icon: '🧾' },
  { key: 'pharmacist', label: 'Pharmacist', title: 'Pharmacists', icon: '💊' },
  { key: 'lab', label: 'Lab', title: 'Lab assistants', icon: '🧪' },
];

@Component({
  selector: 'app-staff-manager',
  host: { '[class.embedded]': 'embedded' },
  standalone: true,
  imports: [CommonModule, FormsModule],
  styleUrl: './staff-manager.css',
  templateUrl: './staff-manager.html',
})
export class StaffManager implements OnInit {
  /** Shown inside the doctor dashboard (sidebar and top bar already there). */
  @Input({ transform: booleanAttribute }) embedded = false;

  people: StaffMember[] = [];

  newName = '';
  newRole: StaffRole = 'receptionist';
  newPin = '';
  addError = '';

  editing = '';
  editName = '';
  editPin = '';
  editError = '';

  error = '';
  busy = false;

  constructor(
    private api: StaffAdminService,
    private router: Router,
  ) {}

  readonly roles = ROLES;

  get groups(): { key: StaffRole; title: string; icon: string; people: StaffMember[] }[] {
    return ROLES.map((role) => ({
      key: role.key,
      title: role.title,
      icon: role.icon,
      people: this.people.filter((person) => person.role === role.key),
    }));
  }

  countOf(role: StaffRole): number {
    return this.people.filter((person) => person.role === role).length;
  }

  /** "Sudhakar Rao" -> "SR", "Lab" -> "LA" */
  initials(name: string): string {
    const words = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (words.length > 1) return (words[0][0] + words[1][0]).toUpperCase();
    return (words[0] || '?').slice(0, 2).toUpperCase();
  }

  ngOnInit(): void {
    this.load();
  }

  digits(value: string): string {
    return String(value || '')
      .replace(/\D/g, '')
      .slice(0, 4);
  }

  back(): void {
    this.router.navigate(['/dashboard']);
  }

  private load(): void {
    this.api.list().subscribe({
      next: (people) => {
        this.people = people;
        this.error = '';
      },
      error: (err) => {
        if (err.status === 401 || err.status === 403) {
          this.router.navigate(['/login']);
          return;
        }
        this.error = 'Could not load staff. Please try again.';
      },
    });
  }

  add(): void {
    this.addError = '';
    if (!this.newName.trim()) {
      this.addError = "Enter the person's name";
      return;
    }
    if (!/^\d{4}$/.test(this.newPin)) {
      this.addError = 'PIN must be exactly 4 digits';
      return;
    }

    this.busy = true;
    this.api.add(this.newName.trim(), this.newRole, this.newPin).subscribe({
      next: () => {
        this.busy = false;
        this.newName = '';
        this.newPin = '';
        this.load();
      },
      error: (err) => {
        this.busy = false;
        this.addError = err?.error?.message || 'Could not add. Please try again.';
      },
    });
  }

  startEdit(person: StaffMember): void {
    this.editing = person._id;
    this.editName = person.name;
    this.editPin = '';
    this.editError = '';
  }

  saveEdit(person: StaffMember): void {
    this.editError = '';
    const changes: { name?: string; pin?: string } = {};

    if (this.editName.trim() && this.editName.trim() !== person.name) {
      changes['name'] = this.editName.trim();
    }
    if (this.editPin) {
      if (!/^\d{4}$/.test(this.editPin)) {
        this.editError = 'PIN must be exactly 4 digits';
        return;
      }
      changes['pin'] = this.editPin;
    }
    if (!changes.name && !changes.pin) {
      this.editing = '';
      return;
    }

    this.busy = true;
    this.api.update(person._id, changes).subscribe({
      next: () => {
        this.busy = false;
        this.editing = '';
        this.load();
      },
      error: (err) => {
        this.busy = false;
        this.editError = err?.error?.message || 'Could not save. Please try again.';
      },
    });
  }

  remove(person: StaffMember): void {
    if (!window.confirm(`Remove ${person.name}? They will be signed out immediately.`)) {
      return;
    }
    this.api.remove(person._id).subscribe({
      next: () => this.load(),
      error: () => (this.error = 'Could not remove. Please try again.'),
    });
  }
}