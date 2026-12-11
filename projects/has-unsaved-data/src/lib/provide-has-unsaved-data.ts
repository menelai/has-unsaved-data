import {EnvironmentProviders, makeEnvironmentProviders, Provider, Type} from '@angular/core';

import {HasUnsavedDataConfirmService} from './confirm-service';
import {DEFAULT_UNSAVED_DATA_CONFIG, UNSAVED_DATA_CONFIG, UnsavedDataConfig} from './unsaved-data-config';

/**
 * Options accepted by `provideHasUnsavedData()`.
 */
export interface ProvideHasUnsavedDataOptions extends UnsavedDataConfig {
  /**
   * Custom confirmation implementation.
   *
   * Either an injectable class that implements `HasUnsavedDataConfirmService`,
   * or a DI provider for it (for example `{provide: HasUnsavedDataConfirmService, useExisting: MatDialogConfirm}`).
   */
  confirmService?: Type<HasUnsavedDataConfirmService> | Provider;
}

/**
 * Configures default texts and the confirmation service for the unsaved data guard.
 *
 * The whole provider is optional: without it the native `window.confirm` is used with English defaults.
 *
 * @example
 * ```ts
 * bootstrapApplication(AppComponent, {
 *   providers: [
 *     provideRouter(routes),
 *     provideHasUnsavedData({
 *       title: 'Unsaved changes',
 *       message: 'Your changes will be lost. Leave?',
 *       ok: 'Leave',
 *       cancel: 'Stay',
 *       confirmService: MyMaterialConfirmService,
 *     }),
 *   ],
 * });
 * ```
 */
export function provideHasUnsavedData(options: ProvideHasUnsavedDataOptions = {}): EnvironmentProviders {
  const {confirmService, ...config} = options;

  const providers: Provider[] = [
    {
      provide: UNSAVED_DATA_CONFIG,
      useValue: {...DEFAULT_UNSAVED_DATA_CONFIG, ...config},
    },
  ];

  if (confirmService) {
    providers.push(
      typeof confirmService === 'function'
        ? {provide: HasUnsavedDataConfirmService, useClass: confirmService}
        : confirmService,
    );
  }

  return makeEnvironmentProviders(providers);
}
