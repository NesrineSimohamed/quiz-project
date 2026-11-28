import { Component, OnInit, computed, input, signal } from '@angular/core';

// Reusable component #4: a circular progress that fills up when it appears.
// Usage: <app-score-ring [percent]="80" [size]="160" caption="4 / 5" />
@Component({
  selector: 'app-score-ring',
  template: `
    <div class="ring" [style.width.px]="size()" [style.height.px]="size()">
      <svg viewBox="0 0 120 120" [style.width.px]="size()" [style.height.px]="size()">
        <circle class="track" cx="60" cy="60" r="52" />
        <circle
          class="bar"
          cx="60"
          cy="60"
          r="52"
          [style.stroke]="color()"
          [style.stroke-dasharray]="circumference"
          [style.stroke-dashoffset]="offset()"
        />
      </svg>
      <div class="center">
        <span class="pct" [style.font-size.px]="fontSize()">{{ label() }}</span>
        @if (caption()) {
          <span class="cap" [style.font-size.px]="size() * 0.095">{{ caption() }}</span>
        }
      </div>
    </div>
  `,
  styles: [
    `
      .ring {
        position: relative;
        display: inline-block;
        flex: none;
      }
      svg {
        transform: rotate(-90deg);
        display: block;
      }
      circle {
        fill: none;
        stroke-width: 10;
      }
      .track {
        stroke: #e9ebf6;
      }
      .bar {
        stroke-linecap: round;
        transition: stroke-dashoffset 1.1s cubic-bezier(0.2, 0.8, 0.2, 1);
      }
      .center {
        position: absolute;
        inset: 0;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        text-align: center;
      }
      .pct {
        font-weight: 800;
        letter-spacing: -0.04em;
        line-height: 1;
        white-space: nowrap;
      }
      .cap {
        color: var(--muted);
        font-weight: 600;
        margin-top: 0.25rem;
        white-space: nowrap;
      }
    `,
  ],
})
export class ScoreRingComponent implements OnInit {
  percent = input.required<number>();
  size = input(140);
  caption = input('');

  protected readonly circumference = 2 * Math.PI * 52;
  // Starts at 0 and jumps to the real value just after display, so the CSS
  // transition plays the "filling" animation.
  private shown = signal(0);

  // At most one decimal: 51.12 becomes "51.1%", 64 stays "64%".
  protected label = computed(() => `${Math.round(this.percent() * 10) / 10}%`);

  // The hole of the ring is about 78% of its size: the longer the text,
  // the smaller the font, so the number never touches the circle.
  protected fontSize = computed(() => {
    const length = this.label().length;
    const ratio = length <= 3 ? 0.25 : length === 4 ? 0.21 : 0.185;
    return this.size() * ratio;
  });

  private clamped = computed(() => Math.min(100, Math.max(0, this.percent())));
  protected offset = computed(() => this.circumference * (1 - this.shown() / 100));
  protected color = computed(() => {
    const p = this.percent();
    return p >= 70 ? 'var(--success)' : p >= 50 ? 'var(--warning)' : 'var(--danger)';
  });

  ngOnInit(): void {
    setTimeout(() => this.shown.set(this.clamped()), 80);
  }
}
