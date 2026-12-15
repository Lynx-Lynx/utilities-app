import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { History } from './history';
import { UtilitiesService } from '../../shared/services/utilities.service';
import { HistoryRecord } from './history.interface';

const RECORD: HistoryRecord = {
  _id: 'rec-2025-04',
  billingPeriod: '2025-04-01',
  status: 'paid',
  metrics: {
    water: { consumption: 10, registered: 10, paid: 50 },
    electricity: { consumption: 200, registered: 200, paid: 80 },
    heating: { paid: 120 },
    security: { paid: 30 },
    service: { paid: 20 },
  },
  tariffs: { water: 5, electricity: 0.4, security: 30, service: 20 },
  totalPaid: 300,
  metadata: { createdAt: '2025-05-01', updatedAt: '2025-05-01' },
};

describe('History', () => {
  let component: History;
  let fixture: ComponentFixture<History>;
  let getHistory: ReturnType<typeof vi.fn>;

  async function setup(response: any) {
    getHistory = vi.fn(() => response);
    await TestBed.configureTestingModule({
      imports: [History],
      providers: [provideRouter([]), { provide: UtilitiesService, useValue: { getHistory } }],
    }).compileComponents();

    fixture = TestBed.createComponent(History);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  }

  it('should create', async () => {
    await setup(of([]));
    expect(component).toBeTruthy();
  });

  it('maps HistoryRecord fields to TableData correctly', async () => {
    await setup(of([RECORD]));
    const row = component.data()[0];
    expect(row.id).toBe('rec-2025-04');
    expect(row.year).toBe('2025');
    expect(row.month).toBe('April');
    expect(row.water).toEqual(RECORD.metrics.water);
    expect(row.electricity).toEqual(RECORD.metrics.electricity);
    expect(row.heating).toBe(RECORD.metrics.heating.paid);
    expect(row.security).toBe(RECORD.metrics.security.paid);
    expect(row.service).toBe(RECORD.metrics.service.paid);
    expect(row.total).toBe(RECORD.totalPaid);
  });

  it('metricTooltip() lists consumption with its unit and the amount paid', async () => {
    await setup(of([]));
    expect(component.metricTooltip(RECORD.metrics.water, 'm³')).toBe(
      'Consumption: 10 m³\nPaid: ₴50.00',
    );
    expect(
      component.metricTooltip({ consumption: 1234.5, registered: 5000, paid: 617.25 }, 'kWh'),
    ).toBe('Consumption: 1,234.5 kWh\nPaid: ₴617.25');
  });

  it('water and electricity cells show the registered value and an info icon', async () => {
    await setup(of([RECORD]));
    fixture.detectChanges();
    const cells = (fixture.nativeElement as HTMLElement).querySelectorAll('.cell--metric');
    expect(cells.length).toBe(2);

    const [water, electricity] = Array.from(cells);
    expect(water.textContent).toContain('10');
    expect(water.textContent).toContain('m³');
    expect(water.textContent).not.toContain('₴');
    expect(water.querySelector('.cell__info')?.getAttribute('aria-label')).toBe(
      'Consumption: 10 m³\nPaid: ₴50.00',
    );
    expect(electricity.textContent).toContain('200');
    expect(electricity.querySelector('.cell__info')?.getAttribute('aria-label')).toBe(
      'Consumption: 200 kWh\nPaid: ₴80.00',
    );
  });

  it('each row links to its edit page', async () => {
    await setup(of([RECORD]));
    fixture.detectChanges();
    const link = (fixture.nativeElement as HTMLElement).querySelector<HTMLAnchorElement>('.cell__action');
    expect(link?.getAttribute('href')).toBe('/history/rec-2025-04');
    expect(link?.getAttribute('aria-label')).toBe('Edit April 2025');
  });

  it('renders the table container that the full-height styles target', async () => {
    await setup(of([RECORD]));
    fixture.detectChanges();
    // custom-primeng.scss stretches `.custom-prime-table > [data-pc-section='tablecontainer']`
    // to fill the card; if PrimeNG renames this section the table stops filling the page.
    const container = (fixture.nativeElement as HTMLElement).querySelector(
      '.custom-prime-table > [data-pc-section="tablecontainer"]',
    );
    expect(container?.querySelector('table')).toBeTruthy();
  });

    it('data() remains empty when getHistory() errors', async () => {
    await setup(throwError(() => new Error('Network error')));
    expect(component.data()).toEqual([]);
  });
});
