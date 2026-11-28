import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';

@Component({
  selector: 'app-home',
  imports: [RouterLink],
  template: `
    <section class="hero container">
      <div class="hero-text">
        <span class="badge badge-primary">L'IA propose, l'enseignant décide</span>
        <h1>Transformez vos cours en quiz, en quelques minutes.</h1>
        <p class="lead">
          RévisIA génère des brouillons de quiz à partir de vos PDF. L'enseignant relit et valide,
          puis les étudiants s'entraînent et reçoivent des explications instantanées.
        </p>
        <div class="row">
          @if (auth.session()) {
            <a [routerLink]="auth.homeRoute()" class="btn btn-primary btn-lg"
              >Accéder à mon espace</a
            >
          } @else {
            <a routerLink="/register" class="btn btn-primary btn-lg">Commencer gratuitement</a>
            <a routerLink="/login" class="btn btn-secondary btn-lg">Se connecter</a>
          }
        </div>
      </div>

      <svg class="hero-art" viewBox="0 0 520 440" aria-hidden="true">
        <defs>
          <linearGradient id="hg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stop-color="#5b4bff" />
            <stop offset="1" stop-color="#c084fc" />
          </linearGradient>
          <filter id="sh" x="-20%" y="-20%" width="140%" height="150%">
            <feDropShadow
              dx="0"
              dy="14"
              stdDeviation="14"
              flood-color="#241f64"
              flood-opacity=".18"
            />
          </filter>
        </defs>
        <circle cx="290" cy="225" r="195" fill="#efedff" />
        <circle cx="450" cy="85" r="44" fill="#c7f4e9" />
        <circle cx="70" cy="95" r="22" fill="#ffe3b8" />

        <g transform="rotate(-8 115 260)" filter="url(#sh)">
          <rect x="30" y="150" width="170" height="225" rx="16" fill="#fff" />
          <rect x="52" y="178" width="92" height="11" rx="5.5" fill="#d9dcf0" />
          <rect x="52" y="204" width="124" height="8" rx="4" fill="#e6e8f2" />
          <rect x="52" y="224" width="116" height="8" rx="4" fill="#e6e8f2" />
          <rect x="52" y="244" width="124" height="8" rx="4" fill="#e6e8f2" />
          <rect x="52" y="264" width="84" height="8" rx="4" fill="#e6e8f2" />
          <rect x="52" y="330" width="46" height="24" rx="8" fill="#fdecee" />
          <text
            x="75"
            y="347"
            text-anchor="middle"
            font-family="Inter, sans-serif"
            font-size="13"
            font-weight="700"
            fill="#e5484d"
          >
            PDF
          </text>
        </g>

        <path
          d="M212 262 C 240 236, 252 236, 282 258"
          stroke="#5b4bff"
          stroke-width="4"
          fill="none"
          stroke-linecap="round"
          stroke-dasharray="1 11"
        />

        <g filter="url(#sh)">
          <rect x="285" y="85" width="215" height="285" rx="22" fill="#fff" />
          <rect x="285" y="85" width="215" height="58" rx="22" fill="url(#hg)" />
          <rect x="285" y="120" width="215" height="23" fill="url(#hg)" />
          <text
            x="309"
            y="122"
            font-family="Inter, sans-serif"
            font-size="16"
            font-weight="700"
            fill="#fff"
          >
            Quiz · Question 1
          </text>
          <rect x="309" y="165" width="150" height="11" rx="5.5" fill="#d9dcf0" />
          <rect x="309" y="186" width="110" height="11" rx="5.5" fill="#e6e8f2" />

          <rect
            x="307"
            y="214"
            width="170"
            height="36"
            rx="11"
            fill="#fff"
            stroke="#e6e8f2"
            stroke-width="2"
          />
          <circle cx="328" cy="232" r="8" fill="none" stroke="#c9cde4" stroke-width="2" />
          <rect x="346" y="228" width="100" height="8" rx="4" fill="#e6e8f2" />

          <rect
            x="307"
            y="258"
            width="170"
            height="36"
            rx="11"
            fill="#e6f8f3"
            stroke="#12a594"
            stroke-width="2"
          />
          <circle cx="328" cy="276" r="9" fill="#12a594" />
          <path
            d="M323.5 276.3l3.2 3.2 5.6-6"
            stroke="#fff"
            stroke-width="2.4"
            fill="none"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
          <rect x="346" y="272" width="100" height="8" rx="4" fill="#9fdccf" />

          <rect
            x="307"
            y="302"
            width="170"
            height="36"
            rx="11"
            fill="#fff"
            stroke="#e6e8f2"
            stroke-width="2"
          />
          <circle cx="328" cy="320" r="8" fill="none" stroke="#c9cde4" stroke-width="2" />
          <rect x="346" y="316" width="82" height="8" rx="4" fill="#e6e8f2" />
        </g>

        <g filter="url(#sh)">
          <circle cx="285" cy="95" r="30" fill="#fff" />
          <circle cx="285" cy="95" r="24" fill="url(#hg)" />
          <text
            x="285"
            y="101"
            text-anchor="middle"
            font-family="Inter, sans-serif"
            font-size="16"
            font-weight="800"
            fill="#fff"
          >
            IA
          </text>
        </g>

        <g filter="url(#sh)">
          <rect x="360" y="352" width="150" height="36" rx="18" fill="#12a594" />
          <circle cx="382" cy="370" r="9" fill="#fff" />
          <path
            d="M377.5 370.3l3.2 3.2 5.6-6"
            stroke="#12a594"
            stroke-width="2.4"
            fill="none"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
          <text
            x="400"
            y="375"
            font-family="Inter, sans-serif"
            font-size="13"
            font-weight="700"
            fill="#fff"
          >
            Validé par le prof
          </text>
        </g>
      </svg>
    </section>

    <section class="container steps">
      <div class="section-head">
        <span class="badge badge-primary">Comment ça marche</span>
        <h2>De votre cours au quiz validé, en quatre étapes</h2>
      </div>
      <div class="steps-grid">
        <article class="card card-hover step">
          <img
            src="images/step-upload.svg"
            alt="Un PDF devient un quiz grâce à l'IA"
            loading="lazy"
          />
          <h3>1. Génération par l'IA</h3>
          <p class="muted">
            Déposez un PDF : l'IA prépare un brouillon de quiz en arrière-plan, sans bloquer votre
            travail.
          </p>
        </article>
        <article class="card card-hover step">
          <img
            src="images/step-review.svg"
            alt="L'enseignant relit et valide chaque question"
            loading="lazy"
          />
          <h3>2. Validation de l'enseignant</h3>
          <p class="muted">
            Corrigez ou supprimez chaque question. Aucun contenu de l'IA n'atteint les étudiants
            sans votre accord.
          </p>
        </article>
        <article class="card card-hover step">
          <img
            src="images/step-explain.svg"
            alt="L'IA explique une question ratée"
            loading="lazy"
          />
          <h3>3. Explications en direct</h3>
          <p class="muted">
            Sur une question ratée, l'étudiant demande une explication qui s'affiche mot après mot.
          </p>
        </article>
        <article class="card card-hover step">
          <img src="images/step-dashboard.svg" alt="Tableau de bord des résultats" loading="lazy" />
          <h3>4. Suivi des résultats</h3>
          <p class="muted">
            Tentatives, moyenne, questions les plus ratées : tout est dans votre tableau de bord.
          </p>
        </article>
      </div>
    </section>

    <section class="container demo">
      <div class="section-head">
        <span class="badge badge-primary">Démonstration</span>
        <h2>Découvrez RévisIA en vidéo</h2>
      </div>
      @if (videoMissing()) {
        <div class="card" style="text-align:center">
          <p class="muted" style="margin:0">
            La vidéo de démonstration sera disponible prochainement.
          </p>
        </div>
      } @else {
        <video
          class="player"
          controls
          preload="metadata"
          poster="images/step-upload.svg"
          src="media/demo.mp4"
          (error)="videoMissing.set(true)"
        >
          Votre navigateur ne prend pas en charge la lecture vidéo.
        </video>
      }
    </section>

    <footer class="container foot">
      <span class="muted">Projet Ingénierie Web · 2026</span>
    </footer>
  `,
  styles: [
    `
      .hero {
        display: grid;
        grid-template-columns: 1.1fr 1fr;
        align-items: center;
        gap: 2rem;
        padding: 4rem 0 3rem;
      }
      h1 {
        font-size: clamp(2.2rem, 4.6vw, 3.4rem);
        font-weight: 800;
        margin: 1.1rem 0;
        line-height: 1.1;
      }
      .lead {
        font-size: 1.15rem;
        color: var(--muted);
        max-width: 560px;
        margin-bottom: 1.8rem;
      }
      .hero-art {
        width: 100%;
        height: auto;
        animation: float 6s ease-in-out infinite;
      }
      .features {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
        gap: 1.25rem;
        padding-bottom: 3rem;
      }
      .icon {
        width: 42px;
        height: 42px;
        border-radius: 12px;
        background: var(--gradient);
        color: #fff;
        display: grid;
        place-items: center;
        font-weight: 800;
        margin-bottom: 1rem;
      }
      .foot {
        padding: 1.5rem 0 2.5rem;
        text-align: center;
      }
      @keyframes float {
        0%,
        100% {
          transform: translateY(0);
        }
        50% {
          transform: translateY(-10px);
        }
      }
      @media (max-width: 860px) {
        .hero {
          grid-template-columns: 1fr;
          padding-top: 2rem;
        }
      }
    `,
  ],
})
export class HomeComponent {
  protected auth = inject(AuthService);
  protected videoMissing = signal(false);
}
