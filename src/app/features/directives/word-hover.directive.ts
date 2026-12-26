import { Directive, ElementRef, OnInit } from '@angular/core';

@Directive({
  selector: '[appWordHover]',
  standalone: true
})
export class WordHoverDirective implements OnInit {
  constructor(private el: ElementRef) {}

  ngOnInit() {
    const translation = this.el.nativeElement.getAttribute('data-translation');
    if (translation) {
      this.el.nativeElement.setAttribute('title', translation);
    }
  }
}
