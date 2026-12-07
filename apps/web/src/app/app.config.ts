import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withHashLocation } from '@angular/router';
import { APP_GATEWAY } from './core/gateways/app.gateway';
import { DesktopIpcAppGateway } from './core/gateways/desktop-ipc-app.gateway';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withHashLocation()),
    { provide: APP_GATEWAY, useClass: DesktopIpcAppGateway },
  ],
};
