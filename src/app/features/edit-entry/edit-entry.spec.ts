import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { EditEntry } from './edit-entry';
import { UtilitiesService } from '../../shared/services/utilities.service';
import { HistoryRecord } from '../history/history.interface';

const RECORD: HistoryRecord = {
  _id: 'abc',
  billingPeriod: '2026-10',
  status: 'paid',
  metrics: {
    water: { consumption: 1.167, registered: 149.179, paid: 35.45 },
    electricity: { consumption: 174.6, registered: 9841.2, paid: 754.27 },
    heating: { paid: 0 },
    security: { paid: 125 },
    service: { paid: 537.43 },
  },
  tariffs: { water: 30.38, electricity: 4.32, security: 125, service: 537.43 },
  totalPaid: 1452.15,
  metadata: { createdAt: '', updatedAt: '' },
};

describe('EditEntry', () => {
  let fixture: ComponentFixture<EditEntry>;
  let component: EditEntry;
  let getRecord: ReturnType<typeof vi.fn>;
  let updateRecord: ReturnType<typeof vi.fn>;
  let router: Router;

  async function setup(record = of(RECORD)) {
    getRecord = vi.fn(() => record);
    updateRecord = vi.fn(() => of(RECORD));

    await TestBed.configureTestingModule({
      imports: [EditEntry],
      providers: [
        provideRouter([]),
        { provide: UtilitiesService, useValue: { getRecord, updateRecord } },
      ],
    }).compileComponents();

    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture = TestBed.createComponent(EditEntry);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('id', 'abc');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  const el = () => fixture.nativeElement as HTMLElement;
  const saveButton = () => el().querySelector<HTMLButtonElement>('.button-metallic')!;
  const model = () => (component as any).model;

  it('loads the record for the route id and shows its month', async () => {
    await setup();
    expect(getRecord).toHaveBeenCalledWith('abc');
    expect(el().querySelector('.page-heading__subtitle')?.textContent).toContain('2026');
  });

  it('fills the form with the readings, heating and tariffs', async () => {
    await setup();
    expect(model()()).toEqual({
      water: 149.179,
      electricity: 9841.2,
      heating: 0,
      tariffs: { water: 30.38, electricity: 4.32, security: 125, service: 537.43 },
    });
  });

  it('sends the edited values and returns to History on save', async () => {
    await setup();
    model().update((m: any) => ({ ...m, water: 150, heating: 300 }));
    fixture.detectChanges();
    saveButton().click();

    expect(updateRecord).toHaveBeenCalledWith('abc', {
      water: 150,
      electricity: 9841.2,
      heating: 300,
      tariffs: RECORD.tariffs,
    });
    expect(router.navigate).toHaveBeenCalledWith(['/history']);
  });

  it('disables Save while a field is empty', async () => {
    await setup();
    model().update((m: any) => ({ ...m, tariffs: { ...m.tariffs, service: null } }));
    fixture.detectChanges();
    expect(saveButton().disabled).toBe(true);
    saveButton().click();
    expect(updateRecord).not.toHaveBeenCalled();
  });

  it('shows the server validation messages and stays on the page', async () => {
    await setup();
    const message = "Water reading can't be lower than 2026-09's (148.012 m³).";
    updateRecord.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 422, error: { errors: [message] } })),
    );
    saveButton().click();
    fixture.detectChanges();

    expect(el().querySelector('.entry__errors')?.textContent).toContain(message);
    expect(router.navigate).not.toHaveBeenCalled();
    expect(saveButton().disabled).toBe(false);
  });

  it('shows "Entry not found" when the record fails to load', async () => {
    await setup(throwError(() => new HttpErrorResponse({ status: 404 })));
    expect(el().querySelector('.page-heading__title')?.textContent).toContain('Entry not found');
    expect(el().querySelector('.entry__panel')).toBeNull();
  });
});
