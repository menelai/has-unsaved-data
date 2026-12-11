import {TestBed} from '@angular/core/testing';
import {ActivatedRouteSnapshot, RouterStateSnapshot} from '@angular/router';

import {CheckUnsavedData} from './check-unsaved-data';
import {HasUnsavedDataConfirmService} from './confirm-service';
import {hasUnsavedDataGuard} from './has-unsaved-data.guard';
import {provideHasUnsavedData} from './provide-has-unsaved-data';

class CheckedComponent {
  dirty = true;

  @CheckUnsavedData()
  hasUnsavedData(): boolean {
    return this.dirty;
  }
}

class OverriddenComponent {
  dirty = true;

  @CheckUnsavedData({
    title: 'Custom title',
    message: 'Custom message',
  })
  hasUnsavedData(): boolean {
    return this.dirty;
  }
}

class LazyOverriddenComponent {
  dirty = true;

  @CheckUnsavedData<LazyOverriddenComponent>(component => ({
    message: component.dirty ? 'Lazy message' : 'Not dirty',
  }))
  hasUnsavedData(): boolean {
    return this.dirty;
  }
}

class PlainComponent {
  dirty = true;
}

class FakeConfirmService extends HasUnsavedDataConfirmService {
  readonly calls: unknown[] = [];

  constructor(private readonly result: boolean | Promise<boolean>) {
    super();
  }

  override confirm(options: unknown): boolean | Promise<boolean> {
    this.calls.push(options);
    return this.result;
  }
}

function runGuard(component: object): unknown {
  return TestBed.runInInjectionContext(() =>
    hasUnsavedDataGuard(
      component,
      {} as ActivatedRouteSnapshot,
      {} as RouterStateSnapshot,
      {} as RouterStateSnapshot,
    ),
  );
}

describe('hasUnsavedDataGuard', () => {
  it('allows leaving a component without a checker', () => {
    TestBed.configureTestingModule({});

    expect(runGuard(new PlainComponent())).toBeTrue();
  });

  it('allows leaving when the checker returns false', () => {
    TestBed.configureTestingModule({});

    const component = new CheckedComponent();
    component.dirty = false;

    expect(runGuard(component)).toBeTrue();
  });

  it('asks the configured confirm service and returns its result', () => {
    const confirm = new FakeConfirmService(true);

    TestBed.configureTestingModule({
      providers: [
        provideHasUnsavedData({
          confirmService: {provide: HasUnsavedDataConfirmService, useValue: confirm},
        }),
      ],
    });

    expect(runGuard(new CheckedComponent())).toBeTrue();
    expect(confirm.calls).toEqual([
      {
        title: 'Unsaved changes',
        message: 'You have unsaved changes. Are you sure you want to leave this page?',
        ok: 'Leave',
        cancel: 'Stay',
      },
    ]);
  });

  it('keeps the user on the page when the confirm service declines', () => {
    const confirm = new FakeConfirmService(false);

    TestBed.configureTestingModule({
      providers: [
        provideHasUnsavedData({
          confirmService: {provide: HasUnsavedDataConfirmService, useValue: confirm},
        }),
      ],
    });

    expect(runGuard(new CheckedComponent())).toBeFalse();
  });

  it('awaits async confirmations', async () => {
    const confirm = new FakeConfirmService(Promise.resolve(false));

    TestBed.configureTestingModule({
      providers: [
        provideHasUnsavedData({
          confirmService: {provide: HasUnsavedDataConfirmService, useValue: confirm},
        }),
      ],
    });

    await expectAsync(Promise.resolve(runGuard(new CheckedComponent()))).toBeResolvedTo(false);
  });

  it('merges defaults with static component overrides', () => {
    const confirm = new FakeConfirmService(true);

    TestBed.configureTestingModule({
      providers: [
        provideHasUnsavedData({
          title: 'Provider title',
          message: 'Provider message',
          ok: 'Provider ok',
          cancel: 'Provider cancel',
          confirmService: {provide: HasUnsavedDataConfirmService, useValue: confirm},
        }),
      ],
    });

    runGuard(new OverriddenComponent());

    expect(confirm.calls).toEqual([
      {
        title: 'Custom title',
        message: 'Custom message',
        ok: 'Provider ok',
        cancel: 'Provider cancel',
      },
    ]);
  });

  it('resolves function overrides lazily', () => {
    const confirm = new FakeConfirmService(true);

    TestBed.configureTestingModule({
      providers: [
        provideHasUnsavedData({
          confirmService: {provide: HasUnsavedDataConfirmService, useValue: confirm},
        }),
      ],
    });

    runGuard(new LazyOverriddenComponent());

    expect(confirm.calls).toEqual([
      {
        title: 'Unsaved changes',
        message: 'Lazy message',
        ok: 'Leave',
        cancel: 'Stay',
      },
    ]);
  });

  it('instantiates a confirm service class', () => {
    class ClassConfirmService extends HasUnsavedDataConfirmService {
      static instances = 0;

      constructor() {
        super();
        ClassConfirmService.instances++;
      }

      override confirm(): boolean {
        return false;
      }
    }

    TestBed.configureTestingModule({
      providers: [provideHasUnsavedData({confirmService: ClassConfirmService})],
    });

    expect(runGuard(new CheckedComponent())).toBeFalse();
    expect(ClassConfirmService.instances).toBe(1);
  });

  it('falls back to window.confirm and default texts', () => {
    TestBed.configureTestingModule({});

    const nativeConfirm = spyOn(window, 'confirm').and.returnValue(false);

    expect(runGuard(new CheckedComponent())).toBeFalse();
    expect(nativeConfirm).toHaveBeenCalledWith(
      'Unsaved changes\n\nYou have unsaved changes. Are you sure you want to leave this page?',
    );
  });

  it('resolves the confirm service from DI', () => {
    const confirm = new FakeConfirmService(true);

    TestBed.configureTestingModule({
      providers: [
        provideHasUnsavedData({
          confirmService: {provide: HasUnsavedDataConfirmService, useValue: confirm},
        }),
      ],
    });

    expect(TestBed.inject(HasUnsavedDataConfirmService)).toBe(confirm);
  });
});
