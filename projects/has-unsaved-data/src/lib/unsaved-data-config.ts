import {InjectionToken} from '@angular/core';

/**
 * User-facing texts shown when a component with unsaved data is about to be left.
 *
 * Every field is optional: missing values are filled from `DEFAULT_UNSAVED_DATA_CONFIG`.
 */
export interface UnsavedDataConfig {
  /** Dialog title. Not every confirm implementation renders it. */
  title?: string;
  /** Main question of the confirmation. */
  message?: string;
  /** Label of the "leave" button. */
  ok?: string;
  /** Label of the "stay" button. */
  cancel?: string;
}

/**
 * Fully resolved options passed to `HasUnsavedDataConfirmService.confirm()`.
 */
export interface UnsavedDataConfirmOptions {
  title?: string;
  message: string;
  ok: string;
  cancel: string;
}

/**
 * Default texts used when nothing else is configured.
 */
export const DEFAULT_UNSAVED_DATA_CONFIG: UnsavedDataConfirmOptions = {
  title: 'Unsaved changes',
  message: 'You have unsaved changes. Are you sure you want to leave this page?',
  ok: 'Leave',
  cancel: 'Stay',
};

/**
 * Defaults for every guarded component.
 *
 * It has a root factory, so the guard works even without `provideHasUnsavedData()`.
 */
export const UNSAVED_DATA_CONFIG = new InjectionToken<UnsavedDataConfig>('UNSAVED_DATA_CONFIG', {
  providedIn: 'root',
  factory: (): UnsavedDataConfig => ({...DEFAULT_UNSAVED_DATA_CONFIG}),
});
