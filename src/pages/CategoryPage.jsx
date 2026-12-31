import { useLayoutEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Box, Flex, Image, SimpleGrid, Spinner, Text } from "@chakra-ui/react";
import CategoriaVacia from "../components/products/CategoriaVacia";
import Filtros from "../components/products/Filtros";
import OtrasCategorias from "../components/products/OtrasCategorias";
import ProductCard from "../components/products/ProductCard";
import ProductModal from "../components/products/ProductModal";
import Ola from "../components/ui/Ola";
import { useEntrada } from "../hooks/useEntrada";
import { useListado } from "../hooks/useListado";
import { useProducts } from "../hooks/useProducts";
import { CATEGORIES } from "../utils/categories";
import { CATEGORY_PHOTOS } from "../utils/categoryPhotos";
import NotFoundPage from "./NotFoundPage";

// Qué parte de cada foto se ve en la portada.
const ENCUADRE = { remeras: "50% 52%", pantalones: "50% 58%", camperas: "50% 13%", accesorios: "50% 36%" };
const contar = (n) => (n === 1 ? "1 producto" : `${n} productos`);

// Portada azul con la foto de la categoría, filtros y las tarjetas de productos.
const Categoria = ({ cat }) => {
  const { products, loading, error } = useProducts({ category: cat.slug });
  const [elegido, setElegido] = useState(null);
  const l = useListado(products);
  const ref = useEntrada(!loading && products.length > 0);

  // Los enlaces a otras categorías están al final: la nueva tiene que abrir desde arriba.
  useLayoutEffect(() => { window.scrollTo({ top: 0, behavior: "instant" }); }, []);

  let contenido;
  if (loading) contenido = <Flex py={20} justify="center"><Spinner size="lg" color="brand.ocean" thickness="3px" /></Flex>;
  else if (error) contenido = <Text role="alert" py={20} textAlign="center" fontSize="18px" color="brand.dark">No pudimos cargar los productos. Recargá la página para probar de nuevo.</Text>;
  else if (!products.length) contenido = <CategoriaVacia cat={cat} />;
  else contenido = (
    <Box maxW="1300px" mx="auto">
      <Filtros l={l} />
      <SimpleGrid columns={{ base: 2, md: 3, lg: 4 }} columnGap={{ base: 4, md: 6, lg: 8 }} rowGap={{ base: 7, md: 10 }}>
        {l.lista.map((p) => <Box key={p.id} data-entra><ProductCard product={p} onClick={() => setElegido(p)} /></Box>)}
        <OtrasCategorias total={l.lista.length} cat={cat} />
      </SimpleGrid>
    </Box>
  );

  return (
    <Box ref={ref} bg="brand.light">
      <Box as="header" position="relative" overflow="hidden" bg="brand.deep" color="white" h={{ base: "300px", md: "400px" }}>
        <Image src={CATEGORY_PHOTOS[cat.slug]} alt="" position="absolute" top={0} right={0} w={{ base: "100%", md: "56%" }} h="100%" objectFit="cover" objectPosition={ENCUADRE[cat.slug]} />
        <Box aria-hidden position="absolute" inset={0} bg={{ base: "linear-gradient(0deg, rgba(13,71,161,.95) 12%, rgba(13,71,161,.25) 75%)", md: "linear-gradient(90deg, #0D47A1 44%, rgba(13,71,161,.55) 62%, rgba(13,71,161,0) 85%)" }} />
        <Flex position="relative" h="100%" maxW="1364px" mx="auto" px={{ base: 4, md: 8 }} pb={{ base: "44px", md: "24px" }} direction="column" justify={{ base: "flex-end", md: "center" }}>
          <Text as="h1" fontFamily="heading" fontWeight={400} fontSize={{ base: "68px", md: "124px", xl: "148px" }} lineHeight={0.88}>{cat.label}</Text>
          {products.length > 0 && <Text fontSize={{ base: "17px", md: "20px" }} fontWeight={500} mt={{ base: 2, md: 3 }}>{contar(products.length)}</Text>}
        </Flex>
        <Ola color="brand.light" alto={{ base: "24px", md: "36px" }} dur={55} />
      </Box>
      <Box px={{ base: 4, md: 8 }} pt={{ base: 5, md: 8 }} pb={{ base: 14, md: 24 }}>{contenido}</Box>
      {elegido && <ProductModal product={elegido} isOpen onClose={() => setElegido(null)} />}
    </Box>
  );
};

const CategoryPage = () => {
  const { slug } = useParams();
  const cat = CATEGORIES.find((c) => c.slug === slug);
  // La clave reinicia los filtros al cambiar de categoría.
  return cat ? <Categoria key={slug} cat={cat} /> : <NotFoundPage />;
};

export default CategoryPage;
