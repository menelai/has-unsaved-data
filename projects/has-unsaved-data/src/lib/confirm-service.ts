import {Injectable} from '@angular/core';
import {Observable} from 'rxjs';

import {UnsavedDataConfirmOptions} from './unsaved-data-config';

/**
 * Result of a confirmation.
 *
 * `true` allows leaving, `false` keeps the user on the page. Async results are awaited by the guard.
 */
export type UnsavedDataConfirmation = boolean | Promise<boolean> | Observable<boolean>;

/**
 * Abstraction over a confirmation dialog (Material dialog, Bootstrap modal, native `window.confirm`, ...).
 *
 * Provide your own implementation to `provideHasUnsavedData()` or directly for this class.
 */
export abstract class HasUnsavedDataConfirmService {
  abstract confirm(options: Readonly<UnsavedDataConfirmOptions>): UnsavedDataConfirmation;
}

/**
 * Fallback implementation based on the native `window.confirm`.
 *
 * It is used when no other `HasUnsavedDataConfirmService` is provided.
 * The title is prepended to the message, because `window.confirm` has no separate title.
 */
@Injectable({providedIn: 'root'})
export class NativeHasUnsavedDataConfirmService extends HasUnsavedDataConfirmService {
  override confirm({title, message}: Readonly<UnsavedDataConfirmOptions>): boolean {
    if (typeof window === 'undefined' || typeof window.confirm !== 'function') {
      return true;
    }

    return window.confirm(title ? `${title}\n\n${message}` : message);
  }
}
