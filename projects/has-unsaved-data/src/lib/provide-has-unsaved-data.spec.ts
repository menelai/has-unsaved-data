import {TestBed} from '@angular/core/testing';

import {HasUnsavedDataConfirmService} from './confirm-service';
import {provideHasUnsavedData} from './provide-has-unsaved-data';
import {DEFAULT_UNSAVED_DATA_CONFIG, UNSAVED_DATA_CONFIG} from './unsaved-data-config';

describe('provideHasUnsavedData', () => {
  it('keeps the defaults when nothing is passed', () => {
    TestBed.configureTestingModule({
      providers: [provideHasUnsavedData()],
    });

    expect(TestBed.inject(UNSAVED_DATA_CONFIG)).toEqual(DEFAULT_UNSAVED_DATA_CONFIG);
  });

  it('merges partial config with the defaults', () => {
    TestBed.configureTestingModule({
      providers: [provideHasUnsavedData({message: 'Custom message'})],
    });

    expect(TestBed.inject(UNSAVED_DATA_CONFIG)).toEqual({
      ...DEFAULT_UNSAVED_DATA_CONFIG,
      message: 'Custom message',
    });
  });

  it('provides a confirm service class for the abstract token', () => {
    class CustomConfirmService extends HasUnsavedDataConfirmService {
      override confirm(): boolean {
        return true;
      }
    }

    TestBed.configureTestingModule({
      providers: [provideHasUnsavedData({confirmService: CustomConfirmService})],
    });

    expect(TestBed.inject(HasUnsavedDataConfirmService)).toBeInstanceOf(CustomConfirmService);
  });

  it('accepts a raw provider for the confirm service', () => {
    const instance = {confirm: (): boolean => true};

    TestBed.configureTestingModule({
      providers: [
        provideHasUnsavedData({
          confirmService: {provide: HasUnsavedDataConfirmService, useValue: instance},
        }),
      ],
    });

    expect(TestBed.inject(HasUnsavedDataConfirmService)).toBe(instance);
  });
});
