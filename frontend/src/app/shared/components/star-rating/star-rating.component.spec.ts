import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { StarRatingComponent } from './star-rating.component';

describe('StarRatingComponent', () => {
  let fixture: ComponentFixture<StarRatingComponent>;
  let component: StarRatingComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StarRatingComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(StarRatingComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('deve selecionar nota no modo interativo e notificar ControlValueAccessor', () => {
    const onChange = vi.fn();
    component.registerOnChange(onChange);

    component.selectStar(4);
    fixture.detectChanges();

    expect(component.currentValue()).toBe(4);
    expect(onChange).toHaveBeenCalledWith(4);
    expect(fixture.nativeElement.textContent).toContain('Bom');
  });

  it('deve renderizar meia estrela no modo leitura', () => {
    component.readonly = true;
    component.value = 4.5;
    fixture.detectChanges();

    expect(component.starIcon(4)).toBe('star');
    expect(component.starIcon(5)).toBe('star_half');
  });

  it('deve exibir emptyText quando readonly e sem avaliações', () => {
    fixture.componentRef.setInput('readonly', true);
    fixture.componentRef.setInput('value', 0);
    fixture.componentRef.setInput('count', 0);
    fixture.componentRef.setInput('showValue', true);
    fixture.componentRef.setInput('emptyText', 'Sem avaliações');
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Sem avaliações');
    expect(text).not.toContain('(0)');
    expect(component.ariaLabelText).toBe('Sem avaliações');
  });

  it('deve exibir nota, contagem e singular correto no aria-label quando houver 1 avaliação', () => {
    fixture.componentRef.setInput('readonly', true);
    fixture.componentRef.setInput('value', 5);
    fixture.componentRef.setInput('count', 1);
    fixture.componentRef.setInput('showValue', true);
    fixture.componentRef.setInput('emptyText', 'Sem avaliações');
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('5.0');
    expect(text).toContain('(1)');
    expect(text).not.toContain('Sem avaliações');
    expect(component.ariaLabelText).toBe('Nota 5.0 de 5 baseada em 1 avaliação');
  });
});
