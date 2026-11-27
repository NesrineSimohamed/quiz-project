import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

@Component({
  selector: 'app-placeholder',
  template: `
    <div class="container page">
      <h1 class="page-title">{{ title }}</h1>
      <div class="card" style="margin-top:1rem">
        <span class="badge badge-warning">En construction</span>
        <p class="muted" style="margin-top:.8rem">Cette page sera construite dans la prochaine étape.</p>
      </div>
    </div>
  `
})
export class PlaceholderComponent {
  protected title = inject(ActivatedRoute).snapshot.data['title'] ?? 'Page';
}