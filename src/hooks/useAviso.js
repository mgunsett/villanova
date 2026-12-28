import { useEffect, useState } from "react";

export const useAviso = (total, ms = 4000) => {
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = setTimeout(() => setI((n) => (n + 1) % total), ms);
    return () => clearTimeout(id);
  }, [i, total, ms]);
  return i;
};
