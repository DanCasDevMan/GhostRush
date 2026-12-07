import { Routes } from '@angular/router';
import { Home } from './pages/home';
import { Play } from './pages/play';

export const routes: Routes = [
  { path: '', component: Home, title: 'Ghost Rush' },
  { path: 'play/:id', component: Play, title: 'Ghost Rush' },
  { path: '**', redirectTo: '' },
];
