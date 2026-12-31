import { useState, useEffect } from "react";
import { getProductById, getProducts, getRelatedProducts } from "../services/firebase/products";

export const useProducts = (filters = {}) => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState(null);

  const key = JSON.stringify(filters);

  useEffect(() => {
    setLoading(true);
    getProducts(filters)
      .then(setProducts)
      .catch((err) => {
        console.error("[Villaanova] Error cargando productos:", err);
        setError(err);
      })
      .finally(() => setLoading(false));
  }, [key]);

  return { products, loading, error };
};

export const useProduct = (id) => {
  const [estado, setEstado] = useState({ product: null, loading: true, error: null });

  useEffect(() => {
    getProductById(id)
      .then((product) => setEstado({ product, loading: false, error: null }))
      .catch((error) => {
        console.error("[Vilanova] Error cargando el producto:", error);
        setEstado({ product: null, loading: false, error });
      });
  }, [id]);

  return estado;
};

export const useRelatedProducts = (category, excludeId) => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading]   = useState(true);

  useEffect(() => {
    if (!category || !excludeId) return;
    setLoading(true);
    getRelatedProducts(category, excludeId)
      .then(setProducts)
      .catch((err) => console.error("[Vilanova] Error cargando recomendados:", err))
      .finally(() => setLoading(false));
  }, [category, excludeId]);

  return { products, loading };
};
