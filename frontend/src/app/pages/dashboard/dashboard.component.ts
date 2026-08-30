import { Component, OnInit } from '@angular/core';
import { AuthService, User } from '../../services/auth.service';
import { DashboardService, DashboardData } from '../../services/dashboard.service';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss']
})
export class DashboardComponent implements OnInit {
  user: User | null = null;
  data: DashboardData | null = null;
  isLoading = true;
  error = '';

  constructor(
    private authService: AuthService,
    private dashboardService: DashboardService
  ) {}

  ngOnInit(): void {
    this.user = this.authService.currentUserValue;
    this.fetchData();
  }

  get firstName(): string {
    return this.user?.name?.split(' ')[0] || 'User';
  }

  fetchData() {
    this.isLoading = true;
    this.dashboardService.getDashboardData().subscribe({
      next: (res) => {
        this.data = res;
        this.isLoading = false;
      },
      error: (err) => {
        this.error = 'Failed to load dashboard data. Please try again.';
        this.isLoading = false;
      }
    });
  }

  getAvatarClass(serviceName: string): string {
    const name = serviceName.toLowerCase();
    // Map known service names that conflict with CSS keywords
    const classMap: Record<string, string> = { canva: 'canvas-app' };
    return classMap[name] ?? name;
  }

  currencySymbol(): string {
    const symbols: Record<string, string> = {
      // Americas
      USD: '$', CAD: 'C$', MXN: 'MX$', BRL: 'R$', ARS: 'AR$',
      CLP: 'CLP$', COP: 'COL$', PEN: 'S/.', VES: 'Bs.S',
      // Europe
      EUR: '€', GBP: '£', CHF: 'Fr', SEK: 'kr', NOK: 'kr',
      DKK: 'kr', PLN: 'zł', CZK: 'Kč', HUF: 'Ft', RON: 'lei',
      BGN: 'лв', HRK: 'kn', RSD: 'din', UAH: '₴', RUB: '₽',
      TRY: '₺', ISK: 'kr',
      // Asia & Pacific
      INR: '₹', CNY: '¥', JPY: '¥', KRW: '₩', HKD: 'HK$',
      TWD: 'NT$', SGD: 'S$', MYR: 'RM', THB: '฿', IDR: 'Rp',
      PHP: '₱', VND: '₫', PKR: '₨', BDT: '৳', LKR: 'රු',
      NPR: 'रू', MMK: 'K', KZT: '₸', UZS: "so'm", AZN: '₼',
      GEL: '₾', AMD: '֏', AUD: 'A$', NZD: 'NZ$', FJD: 'FJ$',
      // Middle East & Africa
      AED: 'د.إ', SAR: '﷼', QAR: 'ر.ق', KWD: 'K.D', BHD: '.د.ب',
      OMR: 'ر.ع.', ILS: '₪', EGP: 'E£', MAD: 'MAD', NGN: '₦',
      GHS: 'GH₵', KES: 'KSh', TZS: 'TSh', ZAR: 'R', ETB: 'Br',
    };
    const currencyCode = this.data?.upcomingRenewals?.[0]?.currency ?? 'USD';
    return symbols[currencyCode] ?? currencyCode + ' ';
  }

  getCategoryColor(index: number): string {
    const colors = [
      '#6B8E7B', // accent-teal
      '#B7C9B1', // accent-light
      '#F4A261', // warm orange
      '#E76F51', // coral
      '#2A9D8F', // dark teal
      '#E9C46A'  // yellow
    ];
    return colors[index % colors.length];
  }
}
