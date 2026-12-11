import {inject} from '@angular/core';
import {CanDeactivateFn} from '@angular/router';

import {
  getUnsavedDataCheck,
  UNSAVED_DATA_OPTIONS,
  UnsavedDataComponent,
} from './check-unsaved-data';
import {HasUnsavedDataConfirmService, NativeHasUnsavedDataConfirmService} from './confirm-service';
import {
  DEFAULT_UNSAVED_DATA_CONFIG,
  UNSAVED_DATA_CONFIG,
  UnsavedDataConfig,
  UnsavedDataConfirmOptions,
} from './unsaved-data-config';

/**
 * Router guard that asks the user for confirmation before leaving a component with unsaved data.
 *
 * The component must have a method decorated with `@CheckUnsavedData()`.
 * When that method returns `true`, the configured `HasUnsavedDataConfirmService` is called
 * and its result decides whether navigation is allowed.
 *
 * @example
 * ```ts
 * const routes: Routes = [
 *   {
 *     path: 'edit',
 *     component: EditPageComponent,
 *     canDeactivate: [hasUnsavedDataGuard],
 *   },
 * ];
 * ```
 */
export const hasUnsavedDataGuard: CanDeactivateFn<object> = (component) => {
  const check = getUnsavedDataCheck(component);

  if (!check || !check.call(component)) {
    return true;
  }

  const config = inject(UNSAVED_DATA_CONFIG);
  const confirm = inject(HasUnsavedDataConfirmService, {optional: true})
    ?? inject(NativeHasUnsavedDataConfirmService);

  return confirm.confirm(resolveOptions(component, config));
};

function resolveOptions(component: object, defaults: UnsavedDataConfig): UnsavedDataConfirmOptions {
  return mergeOptions(defaults, resolveOverrides(component));
}

function resolveOverrides(component: object): Partial<UnsavedDataConfig> | null {
  const overrides = (component as UnsavedDataComponent)[UNSAVED_DATA_OPTIONS];

  if (typeof overrides === 'function') {
    return overrides(component) ?? null;
  }

  return overrides ?? null;
}

function mergeOptions(
  defaults: UnsavedDataConfig,
  overrides: Partial<UnsavedDataConfig> | null,
): UnsavedDataConfirmOptions {
  return {
    title: overrides?.title ?? defaults.title ?? DEFAULT_UNSAVED_DATA_CONFIG.title,
    message: overrides?.message ?? defaults.message ?? DEFAULT_UNSAVED_DATA_CONFIG.message,
    ok: overrides?.ok ?? defaults.ok ?? DEFAULT_UNSAVED_DATA_CONFIG.ok,
    cancel: overrides?.cancel ?? defaults.cancel ?? DEFAULT_UNSAVED_DATA_CONFIG.cancel,
  };
}
