# @kovalenko/has-unsaved-data

Angular guard, decorator and `beforeunload` protection against losing unsaved data.

- Blocks router navigation via `CanDeactivateFn` until the user confirms.
- Blocks page reload / tab close via a per-component `beforeunload` listener.
- Works with standalone components, signals and signal forms.
- Confirmation UI is pluggable: native `window.confirm` by default, or your own Material / Bootstrap / custom dialog.
- Fully typed, SSR-safe, zero dependencies besides Angular and RxJS types.

## Demo

The repository contains a runnable demo (`npm start`) built with standalone components and signal forms:

| Home | Editor |
| ---- | ------ |
| ![Home page](https://raw.githubusercontent.com/menelai/has-unsaved-data/main/docs/screenshots/home.png) | ![Editor page](https://raw.githubusercontent.com/menelai/has-unsaved-data/main/docs/screenshots/editor.png) |

## Requirements

- Angular `>= 22`
- `rxjs >= 7.8` (type-only dependency for async confirmations)

## Install

```shell
npm i @kovalenko/has-unsaved-data
```

## Quick start

### 1. Configure the defaults

`provideHasUnsavedData()` is optional — without it the native `window.confirm` is used with English
defaults. Add it to the application config to customise the texts or the confirmation dialog:

```typescript
// app.config.ts
import {ApplicationConfig} from '@angular/core';
import {provideRouter} from '@angular/router';
import {provideHasUnsavedData} from '@kovalenko/has-unsaved-data';

import {routes} from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes),
    provideHasUnsavedData({
      title: 'Unsaved changes',
      message: 'Your changes will be lost if you leave the editor.',
      ok: 'Leave',
      cancel: 'Keep editing',
    }),
  ],
};
```

### 2. Decorate the checker method

The decorated method is the single source of truth. It is called without arguments and must return
`true` while the component holds unsaved data.

```typescript
import {ChangeDetectionStrategy, Component, signal} from '@angular/core';
import {form, FormField, FormRoot} from '@angular/forms/signals';
import {CheckUnsavedData} from '@kovalenko/has-unsaved-data';

@Component({
  selector: 'app-editor',
  imports: [FormField, FormRoot],
  template: `
    <form [formRoot]="projectForm">
      <input [formField]="projectForm.name" />
    </form>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EditorComponent {
  readonly draft = signal({name: '', description: ''});

  readonly projectForm = form(this.draft);

  @CheckUnsavedData()
  hasUnsavedData(): boolean {
    return this.projectForm().dirty();
  }
}
```

The decorator also registers the `beforeunload` listener when the component is initialised and
removes it when the component is destroyed.

### 3. Add the guard to the route

```typescript
import {Routes} from '@angular/router';
import {hasUnsavedDataGuard} from '@kovalenko/has-unsaved-data';

import {EditorComponent} from './editor.component';
import {HomeComponent} from './home.component';

export const routes: Routes = [
  {path: '', component: HomeComponent},
  {
    path: 'editor',
    component: EditorComponent,
    canDeactivate: [hasUnsavedDataGuard],
  },
];
```

That's it: navigating away from `/editor` with unsaved data asks for confirmation, and reloading or
closing the tab triggers the browser's leave-page prompt.

## Reactive / template-driven forms

The decorator does not care where the state comes from:

```typescript
import {Component, inject} from '@angular/core';
import {FormBuilder} from '@angular/forms';

@Component({/* ... */})
export class ProfileComponent {
  readonly form = inject(FormBuilder).nonNullable.group({
    name: [''],
    bio: [''],
  });

  @CheckUnsavedData()
  hasUnsavedData(): boolean {
    return this.form.dirty;
  }
}
```

```typescript
@Component({/* ... */})
export class SettingsComponent {
  @ViewChild('form') form!: NgForm;

  @CheckUnsavedData()
  hasUnsavedData(): boolean {
    return this.form.dirty;
  }
}
```

## Per-component texts and i18n

Pass a partial config or a resolver function to the decorator. The function is resolved lazily, when
the user actually tries to leave, so `translate.instant(...)` sees the current language:

```typescript
@CheckUnsavedData<EditorComponent>(component => ({
  title: component.translate.instant('UNSAVED.TITLE'),
  message: component.translate.instant('UNSAVED.MESSAGE', {name: component.draft().name}),
  ok: component.translate.instant('UNSAVED.LEAVE'),
  cancel: component.translate.instant('UNSAVED.STAY'),
}))
hasUnsavedData(): boolean {
  return this.projectForm().dirty();
}
```

Merge order: **component overrides → provider config → library defaults**.

## Custom confirmation dialog

Implement `HasUnsavedDataConfirmService` and register it. The result may be a `boolean`, a
`Promise<boolean>` or an `Observable<boolean>`.

```typescript
import {Injectable, inject} from '@angular/core';
import {MatDialog} from '@angular/material/dialog';
import {firstValueFrom} from 'rxjs';
import {
  HasUnsavedDataConfirmService,
  UnsavedDataConfirmOptions,
} from '@kovalenko/has-unsaved-data';

@Injectable({providedIn: 'root'})
export class MaterialConfirmService extends HasUnsavedDataConfirmService {
  readonly #dialog = inject(MatDialog);

  confirm(options: Readonly<UnsavedDataConfirmOptions>): Promise<boolean> {
    return firstValueFrom(
      this.#dialog
        .open(UnsavedDataDialogComponent, {data: options})
        .afterClosed(),
    ).then(Boolean);
  }
}
```

```typescript
provideHasUnsavedData({
  confirmService: MaterialConfirmService,
});
```

A raw DI provider works as well:

```typescript
provideHasUnsavedData({
  confirmService: {
    provide: HasUnsavedDataConfirmService,
    useExisting: MaterialConfirmService,
  },
});
```

`MatDialog` is only an example — the library has no UI dependency.

## API

### `hasUnsavedDataGuard`

`CanDeactivateFn<object>` — put it into `canDeactivate` of a route whose component has a
`@CheckUnsavedData()` method.

```typescript
{path: 'editor', component: EditorComponent, canDeactivate: [hasUnsavedDataGuard]}
```

### `@CheckUnsavedData(overrides?)`

`MethodDecorator` that marks a method as the unsaved-data checker.

| Parameter    | Type                                                  | Description                                               |
| ------------ | ----------------------------------------------------- | --------------------------------------------------------- |
| `overrides`  | `Partial<UnsavedDataConfig> \| ((component) => ... )`  | Optional per-component confirmation texts or a resolver. |

Rules:

- Only one checker per class. A subclass may override it with its own decorated method.
- The decorated member must be a **method** on the component prototype (not a class field arrow function).
- The method is called with the component as `this`; its return value is coerced by the caller, so
  return a boolean.

### `provideHasUnsavedData(options?)`

Provides the default config and, optionally, a confirm service. Returns `EnvironmentProviders`.

```typescript
interface ProvideHasUnsavedDataOptions extends UnsavedDataConfig {
  confirmService?: Type<HasUnsavedDataConfirmService> | Provider;
}
```

### `HasUnsavedDataConfirmService`

```typescript
abstract class HasUnsavedDataConfirmService {
  abstract confirm(options: Readonly<UnsavedDataConfirmOptions>): UnsavedDataConfirmation;
}

type UnsavedDataConfirmation = boolean | Promise<boolean> | Observable<boolean>;
```

### `NativeHasUnsavedDataConfirmService`

Root-provided fallback used when no other confirm service is registered. Calls `window.confirm` and
prepends the title to the message. Returns `true` during SSR.

### `UNSAVED_DATA_CONFIG`

`InjectionToken<UnsavedDataConfig>` with root defaults. Can be overridden manually if you prefer
plain DI over `provideHasUnsavedData()`.

### `DEFAULT_UNSAVED_DATA_CONFIG`

```typescript
{
  title: 'Unsaved changes',
  message: 'You have unsaved changes. Are you sure you want to leave this page?',
  ok: 'Leave',
  cancel: 'Stay',
}
```

### Other exports

| Export                         | Description                                                    |
| ------------------------------ | -------------------------------------------------------------- |
| `getUnsavedDataCheck(component)` | Returns the checker function of a decorated component or `null`. Useful for custom guards. |
| `UNSAVED_DATA_CHECKER`         | Symbol key under which the decorated method name is stored.    |
| `UNSAVED_DATA_OPTIONS`         | Symbol key under which component overrides are stored.         |
| `UnsavedDataConfig`            | Partial confirmation texts.                                    |
| `UnsavedDataConfirmOptions`    | Fully resolved options passed to `confirm()`.                  |
| `UnsavedDataCheck`             | `(this: T) => boolean`.                                        |
| `UnsavedDataOverrides`         | Per-component overrides type.                                  |
| `UnsavedDataComponent`         | Shape of a decorated component prototype.                      |

## How it works

1. `@CheckUnsavedData()` stores the method name and overrides on the component prototype and wraps
   the component's `ngOnInit` / `ngOnDestroy` (existing lifecycle methods are preserved).
2. On init, the component registers a `beforeunload` listener that calls the checker and calls
   `preventDefault()` when it returns `true`. On destroy, the listener is removed.
3. `hasUnsavedDataGuard` runs on `canDeactivate`, calls the checker and then
   `HasUnsavedDataConfirmService.confirm()` with the merged options.

## Caveats

- `beforeunload` is controlled by the browser: it cannot show custom text or a custom dialog. Use the
  router guard for a custom confirmation; `beforeunload` only protects against reload / tab close.
- Browsers show the leave-page prompt only after the user has interacted with the page.
- The checker is intentionally not reactive: it is evaluated only when the user tries to leave.
- `ngOnInit`/`ngOnDestroy` are patched on the prototype, so lifecycle hooks must be methods. Class
  fields such as `ngOnInit = () => {}` shadow the patched hook.
- The guard only sees the routed component. Place it on the route whose component owns the state.

## Migration from `5.x`

| v5                                                         | v6 / current                                                        |
| ---------------------------------------------------------- | ------------------------------------------------------------------- |
| `HasUnsavedDataModule.config({confirmService, ...})`       | `provideHasUnsavedData({confirmService, ...})`                      |
| `@CheckUnsavedData()` / `UnsavedDataChecker()`             | `@CheckUnsavedData()`                                               |
| `HasUnsavedDataConfirmService.confirm(message, title, ok, cancel)` | `confirm(options: Readonly<UnsavedDataConfirmOptions>)`      |
| `ModuleConfig`                                             | `ProvideHasUnsavedDataOptions`                                      |
| Mutable object injected via `UNSAVED_DATA_CONFIG`          | Read-only config token; use decorator overrides or re-provide        |
| `HasUnsavedDataModule`                                     | Not needed — standalone providers and functional guard               |

## Development

```shell
npm install
npm start                  # demo app
npm run test:ci            # library tests, headless Chrome
npm run test:app           # demo app tests, headless Chrome
npm run lint               # ESLint with @kovalenko/eslint
npm run has-unsaved-data:prod   # build the library into dist/has-unsaved-data
npm run pack               # copy README / CHANGELOG / LICENSE into the dist package
```

### Releasing

The published version is taken from `projects/has-unsaved-data/package.json` and is currently pinned
to **6.0.0**. On every push to `main` (or on a manual `workflow_dispatch` run) the release workflow
runs both test suites, builds `dist/has-unsaved-data`, copies the docs into the package and publishes
that exact version to npm.

A version that already exists on npm is skipped, so re-running the workflow is safe. The workflow expects an `NPM_TOKEN` repository secret with publish access. To release a
new version, update `version` in `projects/has-unsaved-data/package.json`, add a `CHANGELOG.md` entry and
push to `main`. To publish manually:

```shell
npm run has-unsaved-data:prod
npm run pack
npm run has-unsaved-data:publish
```

## License

MIT
