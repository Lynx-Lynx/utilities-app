import { Component, computed, signal } from '@angular/core';

@Component({
  selector: 'app-tooltip',
  templateUrl: './tooltip.html',
  styleUrl: './tooltip.scss',
  standalone: true,
})
export class TooltipComponent {
  public readonly text = signal('');
  public readonly fading = signal(false);
  /** Each `\n` in `text` starts a new line in the tooltip. */
  public readonly lines = computed(() => this.text().split('\n'));
}
