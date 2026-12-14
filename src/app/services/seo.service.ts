import { Injectable, inject } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { Meta, Title } from '@angular/platform-browser';
import { ActivatedRoute, NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';

const SITE = 'https://chestandallergyclinic.vercel.app';
const DEFAULT_TITLE = 'Chest And Allergy Clinic - Dr. Mahesh | Pulmonologist in Chhindwara';
const DEFAULT_DESCRIPTION =
  'Chest And Allergy Clinic, Chhindwara (M.P.) — Dr. Mahesh, MBBS, DNB (Pulmonology). Asthma, COPD, TB, ILD, allergy, sleep apnoea and chest disease specialist.';

/**
 * Page title, Google description and canonical link for every public page.
 * Set them on a route with  data: { title: '...', description: '...' }
 * or call set() from a page (the condition pages do).
 */
@Injectable({ providedIn: 'root' })
export class SeoService {
  private title = inject(Title);
  private meta = inject(Meta);
  private router = inject(Router);
  private document = inject(DOCUMENT);

  /** Call once at start-up (App component). */
  start(): void {
    this.router.events.pipe(filter((event) => event instanceof NavigationEnd)).subscribe(() => {
      let route: ActivatedRoute = this.router.routerState.root;
      while (route.firstChild) {
        route = route.firstChild;
      }
      const data = route.snapshot.data;
      if (data['seoFromPage']) {
        return; // the page sets its own title (e.g. one condition page)
      }
      this.set(data['title'] || DEFAULT_TITLE, data['description'] || DEFAULT_DESCRIPTION);
    });
  }

  set(title: string, description: string): void {
    this.title.setTitle(title);
    this.meta.updateTag({ name: 'description', content: description });
    this.meta.updateTag({ property: 'og:title', content: title });
    this.meta.updateTag({ property: 'og:description', content: description });

    const path = this.router.url.split(/[?#]/)[0];
    const url = SITE + (path === '/' ? '/' : path);
    this.meta.updateTag({ property: 'og:url', content: url });
    let canonical = this.document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = this.document.createElement('link');
      canonical.rel = 'canonical';
      this.document.head.appendChild(canonical);
    }
    canonical.href = url;
  }
}
