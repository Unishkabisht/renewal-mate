import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface SubscriptionPayload {
  serviceName: string;
  amount: number;
  currency: string;
  billingCycle: string;
  customCycleDays?: number;
  nextRenewalDate: string;
  category?: string;
}

@Injectable({
  providedIn: 'root'
})
export class SubscriptionService {
  private apiUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  createSubscription(payload: SubscriptionPayload): Observable<any> {
    return this.http.post(`${this.apiUrl}/api/subscriptions`, payload);
  }
}
