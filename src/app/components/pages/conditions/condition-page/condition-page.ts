import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { SiteLayout } from '../../../layout/site-layout/site-layout';
import { CLINIC } from '../../../shared/clinic-info';
import { SeoService } from '../../../../services/seo.service';
import { CONDITIONS, Condition } from '../conditions.data';

// Public page for one disease: /conditions/asthma, /conditions/copd ...
@Component({
  selector: 'app-condition-page',
  standalone: true,
  imports: [SiteLayout, RouterLink],
  templateUrl: './condition-page.html',
  styleUrl: './condition-page.css',
})
export class ConditionPage implements OnInit {
  readonly clinic = CLINIC;
  condition: Condition | null = null;
  others: Condition[] = [];

  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private seo = inject(SeoService);

  ngOnInit(): void {
    // The same component is reused when moving between conditions, so follow the slug.
    this.route.paramMap.subscribe((params) => {
      const found = CONDITIONS.find((c) => c.slug === params.get('slug'));
      if (!found) {
        this.router.navigate(['/conditions']);
        return;
      }
      this.condition = found;
      this.others = CONDITIONS.filter((c) => c.slug !== found.slug);
      this.seo.set(
        `${found.name} Treatment in Chhindwara | ${CLINIC.doctor}, Pulmonologist`,
        found.summary,
      );
    });
  }
}
