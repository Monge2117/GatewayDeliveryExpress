export interface ProxyConfig {
  target: string;
  changeOrigin?: boolean;
  pathRewrite?: Record<string, string>;
}

export interface RouteConfig {
  url: string;
  proxy: ProxyConfig;
  roles?: string[];
}
