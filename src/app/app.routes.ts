import {Routes} from '@angular/router';
import {hasUnsavedDataGuard} from '@kovalenko/has-unsaved-data';

import {HomePageComponent} from './home-page.component';

export const routes: Routes = [
  {
    path: '',
    component: HomePageComponent,
    title: 'HasUnsavedData',
  },
  {
    path: 'editor',
    loadComponent: () => import('./editor-page.component').then(m => m.EditorPageComponent),
    canDeactivate: [hasUnsavedDataGuard],
    title: 'Editor',
  },
  {
    path: '**',
    redirectTo: '',
  },
];
