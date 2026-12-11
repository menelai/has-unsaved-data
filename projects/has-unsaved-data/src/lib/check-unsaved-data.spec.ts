import {Component} from '@angular/core';
import {ComponentFixture, TestBed} from '@angular/core/testing';

import {CheckUnsavedData, getUnsavedDataCheck} from './check-unsaved-data';

@Component({
  selector: 'lib-decorated-test',
  template: '',
})
class DecoratedTestComponent {
  dirty = false;

  lifecycle: string[] = [];

  @CheckUnsavedData()
  hasUnsavedData(): boolean {
    return this.dirty;
  }

  ngOnInit(): void {
    this.lifecycle.push('ngOnInit');
  }

  ngOnDestroy(): void {
    this.lifecycle.push('ngOnDestroy');
  }
}

@Component({
  selector: 'lib-plain-test',
  template: '',
})
class PlainTestComponent {}

describe('CheckUnsavedData', () => {
  describe('metadata', () => {
    it('resolves the decorated method', () => {
      const component = new DecoratedTestComponent();

      expect(getUnsavedDataCheck(component)).toBe(component.hasUnsavedData);
    });

    it('returns null for a component without a checker', () => {
      expect(getUnsavedDataCheck(new PlainTestComponent())).toBeNull();
      expect(getUnsavedDataCheck(null)).toBeNull();
      expect(getUnsavedDataCheck(undefined)).toBeNull();
    });

    it('rejects a second checker on the same class', () => {
      expect(() => {
        class DuplicateComponent {
          @CheckUnsavedData()
          first(): boolean {
            return false;
          }

          @CheckUnsavedData()
          second(): boolean {
            return false;
          }
        }

        void DuplicateComponent;
      }).toThrowError(/already applied/);
    });

    it('allows a subclass to override the checker', () => {
      class ChildComponent extends DecoratedTestComponent {
        @CheckUnsavedData()
        override hasUnsavedData(): boolean {
          return false;
        }
      }

      const component = new ChildComponent();

      expect(getUnsavedDataCheck(component)).toBe(component.hasUnsavedData);
    });
  });

  describe('beforeunload', () => {
    let fixture: ComponentFixture<DecoratedTestComponent>;
    let component: DecoratedTestComponent;
    let addEventListenerSpy: jasmine.Spy;
    let destroyed: boolean;

    beforeEach(() => {
      destroyed = false;
      addEventListenerSpy = spyOn(window, 'addEventListener').and.callThrough();
      fixture = TestBed.createComponent(DecoratedTestComponent);
      component = fixture.componentInstance;
      fixture.detectChanges();
    });

    afterEach(() => {
      destroyFixture();
    });

    function destroyFixture(): void {
      if (!destroyed) {
        destroyed = true;
        fixture.destroy();
      }
    }

    function beforeUnloadListeners(): EventListener[] {
      return addEventListenerSpy.calls
        .allArgs()
        .filter(([type]) => type === 'beforeunload')
        .map(([, listener]) => listener as EventListener);
    }

    function fireBeforeUnload(): Event {
      const event = new Event('beforeunload', {cancelable: true});

      for (const listener of beforeUnloadListeners()) {
        listener(event);
      }

      return event;
    }

    it('keeps the original lifecycle methods', () => {
      expect(component.lifecycle).toEqual(['ngOnInit']);

      destroyFixture();

      expect(component.lifecycle).toEqual(['ngOnInit', 'ngOnDestroy']);
    });

    it('registers a listener on init', () => {
      expect(beforeUnloadListeners().length).toBe(1);
    });

    it('does not block unload without unsaved data', () => {
      expect(fireBeforeUnload().defaultPrevented).toBeFalse();
    });

    it('blocks unload with unsaved data', () => {
      component.dirty = true;

      expect(fireBeforeUnload().defaultPrevented).toBeTrue();
    });

    it('removes the listener on destroy', () => {
      const removeEventListenerSpy = spyOn(window, 'removeEventListener').and.callThrough();
      const [listener] = beforeUnloadListeners();

      destroyFixture();

      expect(removeEventListenerSpy).toHaveBeenCalledWith('beforeunload', listener);
    });
  });
});
