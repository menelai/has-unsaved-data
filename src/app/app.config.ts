import {ApplicationConfig, provideZoneChangeDetection} from '@angular/core';
import {provideRouter} from '@angular/router';
import {provideHasUnsavedData} from '@kovalenko/has-unsaved-data';

import {routes} from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({eventCoalescing: true}),
    provideRouter(routes),
    provideHasUnsavedData({
      title: 'Unsaved changes',
      message: 'Your changes will be lost if you leave the editor.',
      ok: 'Leave',
      cancel: 'Keep editing',
    }),
  ],
};
