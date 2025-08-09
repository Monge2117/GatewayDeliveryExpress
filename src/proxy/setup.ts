import { Express } from 'express';
import { createProxyMiddleware } from 'http-proxy-middleware';
import { RouteConfig } from '../types/routes';
import { authMiddleware } from '../middleware/auth';

export const setupProxies = (app: Express, routes: RouteConfig[]) => {
  routes.forEach(route => {
    if (route.roles?.length) {
      app.use(route.url, authMiddleware(route.roles));
    }

    app.use(route.url, createProxyMiddleware({
      target: route.proxy.target,
      changeOrigin: route.proxy.changeOrigin ?? true,
      pathRewrite: route.proxy.pathRewrite ?? {}
    }));
  });
};
