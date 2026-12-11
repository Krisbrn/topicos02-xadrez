import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { BreakpointObserver, BreakpointState } from '@angular/cdk/layout';
import { BehaviorSubject } from 'rxjs';
import { describe, expect, it, beforeEach } from 'vitest';
import { ADMIN_MOBILE_BREAKPOINT, AdminLayoutComponent } from './admin-layout.component';

describe('AdminLayoutComponent (Responsividade)', () => {
  let breakpoint$: BehaviorSubject<BreakpointState>;
  let matchesMobile: boolean;

  beforeEach(() => {
    matchesMobile = false;
    breakpoint$ = new BehaviorSubject<BreakpointState>({
      matches: false,
      breakpoints: { [ADMIN_MOBILE_BREAKPOINT]: false }
    });

    TestBed.configureTestingModule({
      imports: [AdminLayoutComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideNoopAnimations(),
        {
          provide: BreakpointObserver,
          useValue: {
            isMatched: () => matchesMobile,
            observe: () => breakpoint$.asObservable()
          }
        }
      ]
    });
  });

  it('deve iniciar com sidenav aberta em modo side no desktop', () => {
    const fixture = TestBed.createComponent(AdminLayoutComponent);
    fixture.detectChanges();

    const component = fixture.componentInstance;
    expect(component.isMobile()).toBe(false);
    expect(component.sidebarOpened()).toBe(true);
  });

  it('deve iniciar fechada em modo over no mobile e fechar ao navegar', () => {
    matchesMobile = true;
    breakpoint$.next({
      matches: true,
      breakpoints: { [ADMIN_MOBILE_BREAKPOINT]: true }
    });

    const fixture = TestBed.createComponent(AdminLayoutComponent);
    fixture.detectChanges();

    const component = fixture.componentInstance;
    expect(component.isMobile()).toBe(true);
    expect(component.sidebarOpened()).toBe(false);

    component.toggleSidebar();
    expect(component.sidebarOpened()).toBe(true);

    component.closeOnMobile();
    expect(component.sidebarOpened()).toBe(false);
  });

  it('deve manter sidenav aberta ao clicar em links no desktop', () => {
    const fixture = TestBed.createComponent(AdminLayoutComponent);
    fixture.detectChanges();

    const component = fixture.componentInstance;
    component.closeOnMobile();
    expect(component.sidebarOpened()).toBe(true);
  });
});
