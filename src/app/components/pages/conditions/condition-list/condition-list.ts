import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SiteLayout } from '../../../layout/site-layout/site-layout';
import { CONDITIONS } from '../conditions.data';

// Public page /conditions: every disease the clinic treats, each linking to its own page.
@Component({
  selector: 'app-condition-list',
  standalone: true,
  imports: [SiteLayout, RouterLink],
  templateUrl: './condition-list.html',
  styleUrl: './condition-list.css',
})
export class ConditionList {
  readonly conditions = CONDITIONS;
}
