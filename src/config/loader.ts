import axios from 'axios';
import { RouteConfig } from '../types/routes';

export const loadRoutesFromAPI = async (): Promise<RouteConfig[]> => {
  const { data } = await axios.get(process.env.CONFIG_API_URL!);
  return data.routes;
};
