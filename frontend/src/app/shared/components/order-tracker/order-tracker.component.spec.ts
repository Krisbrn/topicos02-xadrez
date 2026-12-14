import { ComponentFixture, TestBed } from '@angular/core/testing';
import { OrderTrackerComponent } from './order-tracker.component';

describe('OrderTrackerComponent', () => {
  let fixture: ComponentFixture<OrderTrackerComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OrderTrackerComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(OrderTrackerComponent);
  });

  it('deve marcar etapa 1 como atual em AGUARDANDO_PAGAMENTO e demais como pendentes', () => {
    fixture.componentRef.setInput('status', 'AGUARDANDO_PAGAMENTO');
    fixture.componentRef.setInput('dataCadastro', '2026-12-01T14:00:00');
    fixture.detectChanges();

    const items = fixture.nativeElement.querySelectorAll('li.tracker-step') as NodeListOf<HTMLLIElement>;
    expect(items.length).toBe(4);
    expect(items[0].classList.contains('step-current')).toBe(true);
    expect(items[0].getAttribute('aria-current')).toBe('step');
    expect(items[1].classList.contains('step-upcoming')).toBe(true);
    expect(items[2].classList.contains('step-upcoming')).toBe(true);
    expect(items[3].classList.contains('step-upcoming')).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('Aguardando pagamento');
    expect(fixture.nativeElement.textContent).toContain('01/12/2026');
  });

  it('deve marcar etapa 1 concluída e etapa 2 atual em PAGO com data de confirmação', () => {
    fixture.componentRef.setInput('status', 'PAGO');
    fixture.componentRef.setInput('dataCadastro', '2026-12-01T14:00:00');
    fixture.componentRef.setInput('dataConfirmacaoPagamento', '2026-12-01T15:30:00');
    fixture.detectChanges();

    const items = fixture.nativeElement.querySelectorAll('li.tracker-step') as NodeListOf<HTMLLIElement>;
    expect(items[0].classList.contains('step-completed')).toBe(true);
    expect(items[1].classList.contains('step-current')).toBe(true);
    expect(items[1].getAttribute('aria-current')).toBe('step');
    expect(items[1].textContent).toContain('01/12/2026');
    expect(items[2].classList.contains('step-upcoming')).toBe(true);
  });

  it('deve marcar etapas 1 e 2 concluídas e etapa 3 atual em ENVIADO_PARA_ENTREGA', () => {
    fixture.componentRef.setInput('status', 'ENVIADO_PARA_ENTREGA');
    fixture.detectChanges();

    const items = fixture.nativeElement.querySelectorAll('li.tracker-step') as NodeListOf<HTMLLIElement>;
    expect(items[0].classList.contains('step-completed')).toBe(true);
    expect(items[1].classList.contains('step-completed')).toBe(true);
    expect(items[2].classList.contains('step-current')).toBe(true);
    expect(items[2].textContent).toContain('Em trânsito');
    expect(items[3].classList.contains('step-upcoming')).toBe(true);
  });

  it('deve marcar todas as 4 etapas como concluídas em ENTREGUE', () => {
    fixture.componentRef.setInput('status', 'ENTREGUE');
    fixture.detectChanges();

    const card: HTMLElement | null = fixture.nativeElement.querySelector('.tracker-card');
    const items = fixture.nativeElement.querySelectorAll('li.tracker-step') as NodeListOf<HTMLLIElement>;
    expect(card?.classList.contains('is-delivered')).toBe(true);
    expect(Array.from(items).every((el) => el.classList.contains('step-completed'))).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('Pedido entregue');
  });

  it('deve exibir fluxo de exceção com nota explicativa em CANCELADO', () => {
    fixture.componentRef.setInput('status', 'CANCELADO');
    fixture.componentRef.setInput('dataCadastro', '2026-12-01T14:00:00');
    fixture.detectChanges();

    const items = fixture.nativeElement.querySelectorAll('li.tracker-step') as NodeListOf<HTMLLIElement>;
    expect(items.length).toBe(2);
    expect(items[0].classList.contains('step-completed')).toBe(true);
    expect(items[1].classList.contains('step-error')).toBe(true);
    expect(items[1].getAttribute('aria-current')).toBe('step');
    expect(fixture.nativeElement.textContent).toContain('Pedido cancelado');
    expect(fixture.nativeElement.textContent).toContain('retornaram ao estoque');
  });

  it('deve exibir fluxo de exceção em ESTORNADO incluindo etapa de pagamento quando houver confirmação', () => {
    fixture.componentRef.setInput('status', 'ESTORNADO');
    fixture.componentRef.setInput('dataCadastro', '2026-12-01T14:00:00');
    fixture.componentRef.setInput('dataConfirmacaoPagamento', '2026-12-01T14:15:00');
    fixture.detectChanges();

    const items = fixture.nativeElement.querySelectorAll('li.tracker-step') as NodeListOf<HTMLLIElement>;
    expect(items.length).toBe(3);
    expect(items[0].classList.contains('step-completed')).toBe(true);
    expect(items[1].classList.contains('step-completed')).toBe(true);
    expect(items[2].classList.contains('step-error')).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('Pagamento estornado');
    expect(fixture.nativeElement.textContent).toContain('estornado e o pedido foi encerrado');
  });
});
