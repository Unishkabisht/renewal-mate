import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { SubscriptionService, SubscriptionPayload } from '../../services/subscription.service';

@Component({
  selector: 'app-add-subscription',
  templateUrl: './add-subscription.component.html',
  styleUrls: ['./add-subscription.component.scss']
})
export class AddSubscriptionComponent {
  payload: SubscriptionPayload = {
    serviceName: '',
    amount: 0,
    currency: 'USD',
    billingCycle: 'monthly',
    nextRenewalDate: '',
    category: ''
  };

  isLoading = false;
  errorMessage = '';

  constructor(
    private subscriptionService: SubscriptionService,
    private router: Router
  ) {}

  onSubmit(event: Event) {
    event.preventDefault();

    if (!this.payload.serviceName || !this.payload.amount || !this.payload.nextRenewalDate) {
      this.errorMessage = 'Please fill out all required fields.';
      return;
    }

    if (this.payload.amount <= 0) {
      this.errorMessage = 'Amount must be greater than 0.';
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';

    // Convert custom cycle string to number if needed
    if (this.payload.billingCycle === 'custom' && typeof this.payload.customCycleDays === 'string') {
      this.payload.customCycleDays = parseInt(this.payload.customCycleDays, 10);
    }

    this.subscriptionService.createSubscription(this.payload).subscribe({
      next: () => {
        this.isLoading = false;
        this.router.navigate(['/dashboard']);
      },
      error: (err) => {
        this.isLoading = false;
        this.errorMessage = err.error?.error?.message || 'Failed to add subscription';
      }
    });
  }

  cancel() {
    this.router.navigate(['/dashboard']);
  }
}
