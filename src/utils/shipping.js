import { NEARBY_CITIES, SHIPPING_COSTS } from "./constants";

const normalizeCity = (city = "") =>
  city.trim().toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

export const isNearbyCity = (city) => NEARBY_CITIES.includes(normalizeCity(city));

/* Costo de envío. Lo usan la tienda y el servidor */
export const getShippingCost = (method, city) => {
  if (method === "local") return SHIPPING_COSTS.local;
  return isNearbyCity(city) ? SHIPPING_COSTS.nearby : SHIPPING_COSTS.far;
};
