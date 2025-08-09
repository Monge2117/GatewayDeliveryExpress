import express from 'express';
import dotenv from 'dotenv';
import { loadRoutesFromAPI } from './config/loader';
import { setupProxies } from './proxy/setup';

dotenv.config();
const app = express();

(async () => {
  const routes = await loadRoutesFromAPI();
  setupProxies(app, routes);
})();

app.listen(3000, () => console.log('Gateway activo en puerto 3000'));
