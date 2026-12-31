import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/auth/auth.guards';
import { AppShellComponent } from './shared/ui/app-shell.component';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/login.component').then((m) => m.LoginComponent),
  },
  {
    path: '',
    component: AppShellComponent,
    canActivate: [authGuard],
    children: [
      { path: '', redirectTo: 'incidents', pathMatch: 'full' },
      {
        path: 'incidents',
        loadComponent: () =>
          import('./features/incidents/incidents.component').then(
            (m) => m.IncidentsComponent
          ),
      },
      {
        path: 'sla-policies',
        loadComponent: () =>
          import('./features/sla-policies/sla-policies.component').then(
            (m) => m.SlaPoliciesComponent
          ),
      },
    ],
  },
  { path: '**', redirectTo: 'incidents' },
];