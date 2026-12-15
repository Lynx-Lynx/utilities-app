import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { catchError, Observable, of, shareReplay, tap } from 'rxjs';
import { HistoryRecord, RecordUpdate } from '../../features/history/history.interface';
import { environment } from '../../../environments/environment';
import { TariffSettings } from '../../features/settings/settings';

@Injectable({ providedIn: 'root' })
export class UtilitiesService {
  public readonly latestRecord = signal<HistoryRecord | null>(null);
  private readonly http = inject(HttpClient);

  // Cached so several subscribers share one request. A completed shareReplay never refetches,
  // so every write replaces these with fresh streams (see refreshCache).
  private latestRecord$ = this.fetchLatestRecord();
  private history$ = this.fetchHistory();

  public getLatestRecord(): Observable<HistoryRecord> {
    return this.latestRecord$;
  }

  public getHistory(): Observable<HistoryRecord[]> {
    return this.history$;
  }

  public getRecord(id: string): Observable<HistoryRecord> {
    return this.http.get<HistoryRecord>(`${environment.host}/api/utilities/${id}`);
  }

  public updateRecord(id: string, update: RecordUpdate): Observable<HistoryRecord> {
    return this.http
      .put<HistoryRecord>(`${environment.host}/api/utilities/${id}`, update)
      .pipe(tap(() => this.refreshCache()));
  }

  public submitCurrentMetrics(metrics: { water: number | null; electricity: number | null; heating: number | null }): Observable<any> {
    return this.http
      .post(`${environment.host}/api/utilities`, metrics)
      .pipe(tap(() => this.refreshCache()));
  }

  public setTariffs(tariffs: TariffSettings): Observable<any> {
    return this.http
      .post(`${environment.host}/api/utilities/tariffs`, tariffs)
      .pipe(tap(() => this.refreshCache()));
  }

  private refreshCache(): void {
    this.latestRecord$ = this.fetchLatestRecord();
    this.history$ = this.fetchHistory();
  }

  private fetchLatestRecord(): Observable<HistoryRecord> {
    return this.http.get<HistoryRecord>(`${environment.host}/api/utilities/latest`).pipe(
      tap((record) => this.latestRecord.set(record)),
      catchError((err) => {
        this.latestRecord.set(null);
        return of(err);
      }),
      shareReplay({ bufferSize: 1, refCount: true }),
    );
  }

  private fetchHistory(): Observable<HistoryRecord[]> {
    return this.http.get<HistoryRecord[]>(`${environment.host}/api/utilities`).pipe(
      catchError((err) => of(err)),
      shareReplay({ bufferSize: 1, refCount: true }),
    );
  }
}
