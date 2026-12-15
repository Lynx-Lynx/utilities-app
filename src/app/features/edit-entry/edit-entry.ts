import {
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  linkedSignal,
  signal,
} from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { form } from '@angular/forms/signals';
import { InputNumberModule } from 'primeng/inputnumber';
import { UtilitiesService } from '../../shared/services/utilities.service';
import { DateService } from '../../shared/services/date.service';
import { HistoryRecord, RecordUpdate } from '../history/history.interface';

interface EntryModel {
  water: number | null;
  electricity: number | null;
  heating: number | null;
  tariffs: {
    water: number | null;
    electricity: number | null;
    security: number | null;
    service: number | null;
  };
}

function toModel(record: HistoryRecord | undefined): EntryModel {
  const { metrics, tariffs } = record ?? {};
  return {
    water: metrics?.water?.registered ?? null,
    electricity: metrics?.electricity?.registered ?? null,
    heating: metrics?.heating?.paid ?? null,
    tariffs: {
      water: tariffs?.water ?? null,
      electricity: tariffs?.electricity ?? null,
      security: tariffs?.security ?? null,
      service: tariffs?.service ?? null,
    },
  };
}

/** Returns the model as an update body, or null while any field is empty. */
function toUpdate(model: EntryModel): RecordUpdate | null {
  const { water, electricity, heating, tariffs } = model;
  const values = [water, electricity, heating, ...Object.values(tariffs)];
  if (values.some((value) => value === null)) return null;
  return model as RecordUpdate;
}

function readErrors(err: HttpErrorResponse): string[] {
  const body = err.error;
  if (Array.isArray(body?.errors) && body.errors.length) return body.errors;
  if (typeof body?.error === 'string') return [body.error];
  return ["Couldn't save the changes. Please try again."];
}

@Component({
  selector: 'app-edit-entry',
  standalone: true,
  imports: [InputNumberModule, FormsModule, RouterLink],
  templateUrl: './edit-entry.html',
  styleUrl: './edit-entry.scss',
})
export class EditEntry {
  /** Record id, bound from the `history/:id` route. */
  public readonly id = input.required<string>();

  private readonly utilitiesService = inject(UtilitiesService);
  private readonly dateService = inject(DateService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly record = rxResource({
    params: () => this.id(),
    stream: ({ params }) => this.utilitiesService.getRecord(params),
  });

  // A resource throws when its value is read in the error state, so read it only once it has one.
  private readonly loaded = computed(() =>
    this.record.hasValue() ? this.record.value() : undefined,
  );

  protected readonly period = computed(() => {
    const billingPeriod = this.loaded()?.billingPeriod;
    return billingPeriod ? this.dateService.formatBillingPeriod(billingPeriod) : '';
  });

  private readonly model = linkedSignal<EntryModel>(() => toModel(this.loaded()));
  protected readonly entryForm = form(this.model);

  protected readonly saving = signal(false);
  protected readonly errors = signal<string[]>([]);
  protected readonly canSave = computed(() => !this.saving() && toUpdate(this.model()) !== null);

  public save(): void {
    const update = toUpdate(this.model());
    if (!update || this.saving()) return;

    this.saving.set(true);
    this.errors.set([]);
    this.utilitiesService
      .updateRecord(this.id(), update)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => this.router.navigate(['/history']),
        error: (err: HttpErrorResponse) => {
          this.saving.set(false);
          this.errors.set(readErrors(err));
        },
      });
  }
}
