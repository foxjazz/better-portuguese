import { Directive, ElementRef, HostListener, Input, OnInit } from '@angular/core';
import {
  DEFAULT_MAX_INPUT_LENGTH,
  isAllowedInputText,
  scrubUserInput,
} from '../../core/utils/input-scrubber';

@Directive({
  selector: 'input[appScrubInput]',
  standalone: true,
})
export class ScrubInputDirective implements OnInit {
  @Input() appScrubInputMaxLength = DEFAULT_MAX_INPUT_LENGTH;

  private isComposing = false;

  constructor(private el: ElementRef<HTMLInputElement>) {}

  ngOnInit(): void {
    const input = this.el.nativeElement;
    const maxLen = this.getMaxLength();
    if (!input.hasAttribute('maxlength') || input.maxLength <= 0 || input.maxLength > maxLen) {
      input.setAttribute('maxlength', String(maxLen));
    }
  }

  @HostListener('compositionstart')
  onCompositionStart(): void {
    this.isComposing = true;
  }

  @HostListener('compositionend')
  onCompositionEnd(): void {
    this.isComposing = false;
    this.scrubElementValue();
  }

  @HostListener('keydown', ['$event'])
  onKeyDown(event: KeyboardEvent): void {
    if (this.isComposing || event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }
    const key = event.key;
    // Allow navigation, editing, dead keys, and non-printable keys
    if (key.length !== 1) {
      return;
    }
    if (!isAllowedInputText(key)) {
      event.preventDefault();
    }
  }

  @HostListener('beforeinput', ['$event'])
  onBeforeInput(event: InputEvent): void {
    if (this.isComposing) {
      return;
    }
    if (event.inputType === 'insertText' && event.data && !isAllowedInputText(event.data)) {
      event.preventDefault();
    }
  }

  @HostListener('paste', ['$event'])
  onPaste(event: ClipboardEvent): void {
    const pasted = event.clipboardData?.getData('text') ?? '';
    const cleaned = scrubUserInput(pasted, this.getMaxLength());
    if (cleaned === pasted) {
      return;
    }

    event.preventDefault();
    const input = this.el.nativeElement;
    const start = input.selectionStart ?? input.value.length;
    const end = input.selectionEnd ?? input.value.length;
    const combined = input.value.slice(0, start) + cleaned + input.value.slice(end);
    const nextValue = scrubUserInput(combined, this.getMaxLength());
    const nextCursor = Math.min(start + cleaned.length, nextValue.length);

    this.applyCleanedValue(nextValue, nextCursor);
  }

  @HostListener('input')
  onInput(): void {
    if (this.isComposing) {
      return;
    }
    this.scrubElementValue();
  }

  private scrubElementValue(): void {
    const input = this.el.nativeElement;
    const raw = input.value;
    const cleaned = scrubUserInput(raw, this.getMaxLength());
    if (cleaned !== raw) {
      const cursor = input.selectionStart ?? raw.length;
      const beforeCursor = raw.slice(0, cursor);
      const nextCursor = scrubUserInput(beforeCursor, this.getMaxLength()).length;
      this.applyCleanedValue(cleaned, nextCursor);
    }
  }

  private applyCleanedValue(cleaned: string, cursorPos: number): void {
    const input = this.el.nativeElement;
    input.value = cleaned;
    try {
      input.setSelectionRange(cursorPos, cursorPos);
    } catch {
      // Ignore if input type does not support selection ranges
    }
    // Triggers DefaultValueAccessor for both [(ngModel)] and (ngModelChange);
    // re-entering onInput() is a no-op because input.value is already clean.
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }

  private getMaxLength(): number {
    return this.appScrubInputMaxLength > 0
      ? this.appScrubInputMaxLength
      : DEFAULT_MAX_INPUT_LENGTH;
  }
}
