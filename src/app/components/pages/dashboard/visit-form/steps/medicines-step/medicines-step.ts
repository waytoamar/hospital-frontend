import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Medicine } from '../../../../../../services/visit';
import { DashboardStore } from '../../../dashboard.store';
import { VisitFormData } from '../../visit-form.model';
import { DOSAGE_OPTIONS, FREQUENCY_OPTIONS, TIMING_OPTIONS } from '../../visit-form.options';
import { MicButton } from '../../../../../shared/mic-button/mic-button';
import { parseMedicine } from '../../../../../../services/medicine-dictation';

// Step 3: medicines. Picking a medicine used before fills its dose, frequency, duration and timing.
// The 🎤 button adds medicines by voice: one medicine per sentence.
@Component({
  selector: 'app-medicines-step',
  standalone: true,
  imports: [FormsModule, MicButton],
  templateUrl: './medicines-step.html',
  styleUrls: ['../form-fields.css', './medicines-step.css'],
})
export class MedicinesStep {
  @Input({ required: true }) form!: VisitFormData;
  @Output() changed = new EventEmitter<void>();

  readonly dosageOptions = DOSAGE_OPTIONS;
  readonly frequencyOptions = FREQUENCY_OPTIONS;
  readonly timingOptions = TIMING_OPTIONS;

  constructor(readonly store: DashboardStore) {}

  add(): void {
    this.form.addMedicine();
    this.changed.emit();
  }

  remove(index: number): void {
    this.form.removeMedicine(index);
    this.changed.emit();
  }

  /**
   * "Paracetamol 650, 1-0-1, 5 days, after food" → goes into the first empty row (or a new row).
   * Boxes the doctor did not say are filled from the last time this medicine was given.
   */
  /** Row the last spoken medicine went into; a pause can split one medicine in two. */
  private lastSpoken: Medicine | null = null;

  addSpoken(text: string): void {
    const spoken = parseMedicine(text, this.store.pastValues('medicineName'));

    // "002 20 days after food" with no name = the rest of the medicine said before the pause.
    if (!spoken.name) {
      const row = this.lastSpoken;
      if (row && this.form.medicines.includes(row)) {
        row.dosage = spoken.dosage || row.dosage;
        row.frequency = spoken.frequency || row.frequency;
        row.duration = spoken.duration || row.duration;
        row.timing = spoken.timing || row.timing;
        this.changed.emit();
      }
      return;
    }

    let row = this.form.medicines.find((medicine) => !medicine.name.trim());
    if (!row) {
      this.form.addMedicine();
      row = this.form.medicines[this.form.medicines.length - 1];
    }
    const last = this.store.lastPrescription(spoken.name);
    row.name = spoken.name;
    row.dosage = spoken.dosage || last?.dosage || '';
    row.frequency = spoken.frequency || last?.frequency || '';
    row.duration = spoken.duration || last?.duration || '';
    row.timing = spoken.timing || last?.timing || '';
    this.lastSpoken = row;
    this.changed.emit();
  }

  /** Fills only empty boxes, so nothing the doctor typed is overwritten. */
  fillFromLastTime(medicine: Medicine): void {
    if (!medicine.name.trim() || medicine.dosage || medicine.frequency || medicine.duration || medicine.timing) {
      return;
    }
    const last = this.store.lastPrescription(medicine.name);
    if (last) {
      medicine.dosage = last.dosage || '';
      medicine.frequency = last.frequency || '';
      medicine.duration = last.duration || '';
      medicine.timing = last.timing || '';
      this.changed.emit();
    }
  }

  /** A saved value that is not in the fixed list is still shown in the drop-down. */
  isCustom(value: string, options: string[]): boolean {
    return !!value && !options.includes(value);
  }
}
