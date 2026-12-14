import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SeoService } from './services/seo.service';

// Root of the app: every page is shown in the router outlet (see app.routes.ts).
@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
})
export class App {
  constructor() {
    // Google title / description for each public page
    inject(SeoService).start();
  }
}
