import {UnsavedDataConfig} from './unsaved-data-config';

/**
 * Prototype key that stores the name of the method decorated with `@CheckUnsavedData()`.
 */
export const UNSAVED_DATA_CHECKER = Symbol('UNSAVED_DATA_CHECKER');

/**
 * Prototype key that stores per-component overrides passed to `@CheckUnsavedData()`.
 */
export const UNSAVED_DATA_OPTIONS = Symbol('UNSAVED_DATA_OPTIONS');

const UNSAVED_DATA_HOOKS = Symbol('UNSAVED_DATA_HOOKS');
const UNSAVED_DATA_BEFORE_UNLOAD = Symbol('UNSAVED_DATA_BEFORE_UNLOAD');

/**
 * A method that reports whether the component currently holds unsaved data.
 */
export type UnsavedDataCheck<T extends object = object> = (this: T) => boolean;

/**
 * Per-component overrides for the confirmation texts.
 *
 * A function is resolved lazily, when the user actually tries to leave the page,
 * which makes it convenient for translation (`translate.instant(...)`).
 */
export type UnsavedDataOverrides<T extends object = object> =
  | Partial<UnsavedDataConfig>
  | ((component: T) => Partial<UnsavedDataConfig> | null | undefined);

/**
 * Internal shape shared by decorated components.
 */
export interface UnsavedDataComponent {
  [UNSAVED_DATA_CHECKER]?: string | symbol;
  [UNSAVED_DATA_OPTIONS]?: UnsavedDataOverrides;
}

/**
 * Marks a component method as the source of truth for "has unsaved data".
 *
 * The decorated method is called without arguments and must return `true` when the component
 * should block navigation and page unload.
 *
 * Only one checker per component class is allowed. The decorator registers the `beforeunload`
 * listener when the component is initialized and removes it when the component is destroyed.
 *
 * @example
 * ```ts
 * @Component({...})
 * export class EditPageComponent {
 *   readonly form = inject(FormBuilder).nonNullable.group({name: ['']});
 *
 *   @CheckUnsavedData()
 *   hasUnsavedData(): boolean {
 *     return this.form.dirty;
 *   }
 * }
 * ```
 *
 * @example Per-component texts, resolved lazily for i18n
 * ```ts
 * @CheckUnsavedData<EditPageComponent>(page => ({
 *   message: page.translate.instant('UNSAVED_CHANGES'),
 * }))
 * hasUnsavedData(): boolean {
 *   return this.form.dirty;
 * }
 * ```
 */
export function CheckUnsavedData<T extends object = object>(
  overrides?: UnsavedDataOverrides<T>,
): MethodDecorator {
  return (target, propertyKey, descriptor) => {
    if (typeof descriptor?.value !== 'function') {
      throw new TypeError(
        `@CheckUnsavedData() can only decorate a method, but "${String(propertyKey)}" is not one`,
      );
    }

    const prototype = target as UnsavedDataComponent;

    if (Object.prototype.hasOwnProperty.call(prototype, UNSAVED_DATA_CHECKER)) {
      throw new Error(
        `@CheckUnsavedData() is already applied to ${target.constructor.name}. Only one checker per component is allowed`,
      );
    }

    defineHidden(prototype, UNSAVED_DATA_CHECKER, propertyKey);

    if (overrides !== undefined) {
      defineHidden(prototype, UNSAVED_DATA_OPTIONS, overrides);
    }

    installLifecycleHooks(prototype);

    return descriptor;
  };
}

/**
 * Returns the checker of a decorated component, or `null` when the component is not decorated.
 */
export function getUnsavedDataCheck<T extends object>(component: T | null | undefined): UnsavedDataCheck<T> | null {
  const propertyKey = (component as UnsavedDataComponent | null | undefined)?.[UNSAVED_DATA_CHECKER];

  if (propertyKey === undefined) {
    return null;
  }

  const check = (component as unknown as Record<string | symbol, unknown>)[propertyKey];

  return typeof check === 'function' ? (check as UnsavedDataCheck<T>) : null;
}

/**
 * @deprecated Use `CheckUnsavedData()` instead. Kept as an alias for migration from v5.
 */
export const UnsavedDataChecker = CheckUnsavedData;

function defineHidden(target: object, key: PropertyKey, value: unknown): void {
  Object.defineProperty(target, key, {
    value,
    configurable: true,
    enumerable: false,
    writable: true,
  });
}

/**
 * Wraps `ngOnInit`/`ngOnDestroy` on the component prototype to install and remove
 * the `beforeunload` listener. Existing lifecycle methods are preserved.
 */
function installLifecycleHooks(prototype: object): void {
  if (Object.prototype.hasOwnProperty.call(prototype, UNSAVED_DATA_HOOKS)) {
    return;
  }

  defineHidden(prototype, UNSAVED_DATA_HOOKS, true);

  const originalOnInit = (prototype as Record<string, unknown>)['ngOnInit'];
  const originalOnDestroy = (prototype as Record<string, unknown>)['ngOnDestroy'];

  defineHidden(prototype, 'ngOnInit', function (this: object): void {
    if (typeof originalOnInit === 'function') {
      (originalOnInit as (this: object) => void).call(this);
    }

    registerBeforeUnload(this);
  });

  defineHidden(prototype, 'ngOnDestroy', function (this: object): void {
    unregisterBeforeUnload(this);

    if (typeof originalOnDestroy === 'function') {
      (originalOnDestroy as (this: object) => void).call(this);
    }
  });
}

function registerBeforeUnload(component: object): void {
  if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') {
    return;
  }

  const host = component as {[UNSAVED_DATA_BEFORE_UNLOAD]?: (event: BeforeUnloadEvent) => void};

  if (host[UNSAVED_DATA_BEFORE_UNLOAD]) {
    return;
  }

  const listener = (event: BeforeUnloadEvent): void => {
    const check = getUnsavedDataCheck(component);

    if (check?.call(component)) {
      event.preventDefault();
      event.returnValue = '';
    }
  };

  defineHidden(host, UNSAVED_DATA_BEFORE_UNLOAD, listener);
  window.addEventListener('beforeunload', listener);
}

function unregisterBeforeUnload(component: object): void {
  const host = component as {[UNSAVED_DATA_BEFORE_UNLOAD]?: (event: BeforeUnloadEvent) => void};
  const listener = host[UNSAVED_DATA_BEFORE_UNLOAD];

  if (!listener) {
    return;
  }

  delete host[UNSAVED_DATA_BEFORE_UNLOAD];

  if (typeof window !== 'undefined') {
    window.removeEventListener('beforeunload', listener);
  }
}
