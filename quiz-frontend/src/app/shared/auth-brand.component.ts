import { Component } from '@angular/core';

// Reusable component #3: the branded side panel shared by login and register.
@Component({
  selector: 'app-auth-brand',
  template: `
    <aside class="brand-panel">
      <div class="circle c1"></div>
      <div class="circle c2"></div>
      <div class="content">
        <span class="chip">L'IA propose, l'enseignant décide</span>
        <h2>Des quiz générés à partir de vos cours, relus par vos enseignants.</h2>
        <ul>
          <li>Génération automatique en arrière-plan</li>
          <li>Validation obligatoire avant publication</li>
          <li>Explications de l'IA en direct</li>
        </ul>
      </div>
      <small>Projet Ingénierie Web 2026</small>
    </aside>
  `,
  styles: [
    `
      .brand-panel {
        position: relative;
        overflow: hidden;
        background: var(--gradient);
        color: #fff;
        padding: 3rem;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        height: 100%;
      }
      .circle {
        position: absolute;
        border-radius: 50%;
        background: rgba(255, 255, 255, 0.12);
      }
      .c1 {
        width: 380px;
        height: 380px;
        top: -120px;
        right: -120px;
      }
      .c2 {
        width: 260px;
        height: 260px;
        bottom: -90px;
        left: -70px;
      }
      .content {
        position: relative;
        max-width: 460px;
        margin-top: 4rem;
      }
      .chip {
        display: inline-block;
        padding: 0.35rem 0.9rem;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.2);
        font-weight: 600;
        font-size: 0.85rem;
        margin-bottom: 1.4rem;
      }
      h2 {
        font-size: 2rem;
        font-weight: 800;
      }
      ul {
        list-style: none;
        padding: 0;
        margin: 1.6rem 0 0;
        display: grid;
        gap: 0.8rem;
      }
      li {
        position: relative;
        padding-left: 2rem;
        font-weight: 500;
      }
      /* The check mark is an SVG image, not a text character. */
      li::before {
        content: '';
        position: absolute;
        left: 0;
        top: 0.1rem;
        width: 1.4rem;
        height: 1.4rem;
        border-radius: 50%;
        background: rgba(255, 255, 255, 0.25) no-repeat center / 0.8rem
          url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='white' stroke-width='3.2' stroke-linecap='round' stroke-linejoin='round'><polyline points='5 12.5 10 17.5 19 7.5'/></svg>");
      }
      small {
        position: relative;
        opacity: 0.8;
      }
      @media (max-width: 860px) {
        :host {
          display: none;
        }
      }
    `,
  ],
})
export class AuthBrandComponent {}
