import {Component} from '@angular/core';
import {TestBed} from '@angular/core/testing';
import {provideRouter, Router} from '@angular/router';
import {RouterTestingHarness} from '@angular/router/testing';

import {CheckUnsavedData} from './check-unsaved-data';
import {HasUnsavedDataConfirmService} from './confirm-service';
import {hasUnsavedDataGuard} from './has-unsaved-data.guard';

@Component({
  selector: 'lib-home-test',
  template: '',
})
class HomeTestComponent {}

@Component({
  selector: 'lib-editor-test',
  template: '',
})
class EditorTestComponent {
  dirty = false;

  @CheckUnsavedData()
  hasUnsavedData(): boolean {
    return this.dirty;
  }
}

describe('hasUnsavedDataGuard (router integration)', () => {
  function configure(confirmed: boolean): jasmine.SpyObj<HasUnsavedDataConfirmService> {
    const confirm = jasmine.createSpyObj<HasUnsavedDataConfirmService>('confirm', ['confirm']);
    confirm.confirm.and.returnValue(confirmed);

    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          {path: '', component: HomeTestComponent},
          {path: 'editor', component: EditorTestComponent, canDeactivate: [hasUnsavedDataGuard]},
        ]),
        {provide: HasUnsavedDataConfirmService, useValue: confirm},
      ],
    });

    return confirm;
  }

  it('keeps the user on the editor when they cancel the confirmation', async () => {
    const confirm = configure(false);
    const harness = await RouterTestingHarness.create();
    const editor = await harness.navigateByUrl('/editor', EditorTestComponent);

    editor.dirty = true;

    await harness.navigateByUrl('/');

    expect(confirm.confirm).toHaveBeenCalled();
    expect(TestBed.inject(Router).url).toBe('/editor');
  });

  it('leaves the editor when the confirmation is accepted', async () => {
    configure(true);
    const harness = await RouterTestingHarness.create();
    const editor = await harness.navigateByUrl('/editor', EditorTestComponent);

    editor.dirty = true;

    expect(await harness.navigateByUrl('/')).not.toBeNull();
    expect(TestBed.inject(Router).url).toBe('/');
  });

  it('leaves without confirmation when there is no unsaved data', async () => {
    const confirm = configure(false);
    const harness = await RouterTestingHarness.create();

    await harness.navigateByUrl('/editor', EditorTestComponent);

    expect(await harness.navigateByUrl('/')).not.toBeNull();
    expect(confirm.confirm).not.toHaveBeenCalled();
  });
});
