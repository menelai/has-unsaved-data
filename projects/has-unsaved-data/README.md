# @kovalenko/has-unsaved-data

Angular guard, decorator and `beforeunload` protection against losing unsaved data.

See the [root README](../../README.md) for the full documentation.

## Install

```shell
npm i @kovalenko/has-unsaved-data
```

## Usage

```typescript
import {CheckUnsavedData, hasUnsavedDataGuard, provideHasUnsavedData} from '@kovalenko/has-unsaved-data';

// Optional: configure defaults and/or a custom confirm dialog
providers: [
  provideHasUnsavedData({
    title: 'Unsaved changes',
    message: 'Leave the editor?',
    ok: 'Leave',
    cancel: 'Stay',
  }),
];

// Route
{path: 'editor', component: EditorComponent, canDeactivate: [hasUnsavedDataGuard]};

// Component
@CheckUnsavedData()
hasUnsavedData(): boolean {
  return this.editorForm().dirty();
}
```

## API

| Export | Description |
| ------ | ----------- |
| `hasUnsavedDataGuard` | `CanDeactivateFn` that confirms navigation away from unsaved data. |
| `CheckUnsavedData(overrides?)` | Marks a component method as the unsaved-data checker and manages the `beforeunload` listener. |
| `provideHasUnsavedData(options?)` | Provides default texts and an optional confirm service. |
| `HasUnsavedDataConfirmService` | Abstract confirmation service (`boolean \| Promise<boolean> \| Observable<boolean>`). |
| `NativeHasUnsavedDataConfirmService` | `window.confirm` fallback, used when nothing else is provided. |
| `UNSAVED_DATA_CONFIG` | Injection token with the default config. |
| `getUnsavedDataCheck(component)` | Returns the checker of a decorated component, or `null`. |

Types: `UnsavedDataConfig`, `UnsavedDataConfirmOptions`, `UnsavedDataConfirmation`,
`UnsavedDataOverrides`, `UnsavedDataCheck`, `ProvideHasUnsavedDataOptions`.

## License

MIT
