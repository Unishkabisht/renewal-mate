import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface DashboardData {
  totals: {
    activeSubscriptions: number;
    cancelledSubscriptions: number;
    monthlySpend: number;
    yearlySpend: number;
  };
  upcomingRenewals: Array<{
    id: string;
    serviceName: string;
    amount: number;
    currency: string;
    nextRenewalDate: string;
    daysUntilRenewal: number;
    category: string;
  }>;
  categoryBreakdown: Array<{
    category: string;
    monthlyTotal: number;
  }>;
}

@Injectable({
  providedIn: 'root'
})
export class DashboardService {
  private apiUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  getDashboardData(): Observable<DashboardData> {
    return this.http.get<DashboardData>(`${this.apiUrl}/api/dashboard`);
  }
}
