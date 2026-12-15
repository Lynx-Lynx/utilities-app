import { Component, DestroyRef, inject, LOCALE_ID, OnInit, signal } from '@angular/core';
import { TableModule } from 'primeng/table';
import { Column, columns } from './columns.config';
import { UtilitiesService } from '../../shared/services/utilities.service';
import { HistoryRecord, MeterMetric, TableData } from './history.interface';
import { DatePipe, DecimalPipe, formatNumber } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TooltipDirective } from '../../shared/directives/tooltip.directive';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-history',
  standalone: true,
  imports: [TableModule, DecimalPipe, TooltipDirective, RouterLink],
  providers: [DatePipe],
  templateUrl: './history.html',
  styleUrl: './history.scss',
})
export class History implements OnInit {
  public readonly config = signal<Column[]>(columns);
  public readonly data = signal<TableData[]>([]);
  private destroyRef = inject(DestroyRef);
  private locale = inject(LOCALE_ID);

  constructor(
    private UtilitiesService: UtilitiesService,
    private date: DatePipe,
  ) {}

  public ngOnInit(): void {
    this.getPaymentHistory();
  }

  private updateTableData(response: HistoryRecord[]): void {
    const payload: TableData[] = response.map((record) => ({
      id: record._id ?? '',
      year: this.date.transform(record.billingPeriod, 'yyyy') as string,
      month: this.date.transform(record.billingPeriod, 'MMMM') as string,
      water: record?.metrics?.water ?? 0,
      electricity: record?.metrics?.electricity ?? 0,
      heating: record?.metrics?.heating.paid ?? 0,
      security: record?.metrics?.security.paid ?? 0,
      service: record?.metrics?.service.paid ?? 0,
      total: record?.totalPaid ?? 0,
    }));
    this.data.set(payload);
  }

  private getPaymentHistory(): void {
    this.UtilitiesService
      .getHistory()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => this.updateTableData(response),
        error: (err) => console.error('Error fetching history data:', err),
      });
  }

  /** Tooltip text for a water/electricity cell: consumption on the first line, payment on the second. */
  public metricTooltip(metric: MeterMetric | undefined, unit = ''): string {
    const consumption = formatNumber(metric?.consumption ?? 0, this.locale, '1.0-3');
    const paid = formatNumber(metric?.paid ?? 0, this.locale, '1.2-2');
    return `Consumption: ${consumption} ${unit}\nPaid: ₴${paid}`;
  }

  public setPage(event: any): void {
    console.log(event);
  }
}
