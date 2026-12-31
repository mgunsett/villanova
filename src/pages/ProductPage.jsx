import { useEffect } from "react";
import { Box, Button, Flex, Grid, Image, Spinner, Text } from "@chakra-ui/react";
import { Share2 } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import DatosCompra from "../components/products/DatosCompra";
import FotosDeslizables from "../components/products/FotosDeslizables";
import Opciones from "../components/products/Opciones";
import { BotonComprar, Precio } from "../components/products/PiezasCompra";
import Recomendados from "../components/products/Recomendados";
import { useCompra } from "../hooks/useCompra";
import { usePosicion } from "../hooks/usePosicion";
import { useProduct } from "../hooks/useProducts";
import { useVisto } from "../hooks/useVisto";
import { foco } from "../utils/bloques";
import { CATEGORIES } from "../utils/categories";
import { formatPrice } from "../utils/formatters";
import NotFoundPage from "./NotFoundPage";

// Fotos grandes a la izquierda y la compra fija a la derecha.
const Ficha = ({ product }) => {
  const c = useCompra(product);
  const cat = CATEGORIES.find((x) => x.slug === product.category) || { slug: product.category, label: "Productos" };
  const fotos = product.images;
  // La barra de celular aparece cuando el botón quedó arriba, y se va al llegar al pie de página.
  const [boton, botonVisto] = useVisto("0px 0px 100000px 0px");
  const [fin, finVisto] = useVisto("100000px 0px 0px 0px");
  const barra = botonVisto === false && finVisto === false;

  useEffect(() => {
    document.title = `${product.name} · Vilanova Surf & Skate`;
    return () => { document.title = "Vilanova · Surf & Skate"; };
  }, [product.name]);

  const compartir = async () => {
    const url = `${location.origin}/producto/${product.id}`;
    if (navigator.share) { try { await navigator.share({ title: product.name, url }); } catch { /* cerró el menú */ } return; }
    try { await navigator.clipboard.writeText(url); toast.success("Enlace copiado"); } catch { toast(url); }
  };
  const agregar = () => {
    if (!c.talle || (c.colores.length && !c.color)) boton.current.scrollIntoView({ block: "center" });
    c.comprar();
  };
  return (
    <Box bg="white" color="brand.dark">
      <Box maxW="1364px" mx="auto" px={{ base: 4, md: 8 }} pt={{ base: 4, md: 8 }} pb={{ base: 14, md: 20 }}>
        <Flex as="nav" aria-label="Ruta" gap={2} fontSize="16px" color="brand.muted" mb={{ base: 4, md: 6 }} whiteSpace="nowrap">
          <Box as={Link} to="/" _hover={{ color: "brand.ocean" }} _focusVisible={foco}>Inicio</Box><span aria-hidden>/</span>
          <Box as={Link} to={`/categoria/${product.category}`} _hover={{ color: "brand.ocean" }} _focusVisible={foco}>{cat.label}</Box><span aria-hidden>/</span>
          <Text color="brand.dark" fontWeight={600} isTruncated>{product.name}</Text>
        </Flex>
        <Grid templateColumns={{ base: "minmax(0,1fr)", lg: "minmax(0,1.35fr) minmax(0,1fr)" }} columnGap={14} rowGap={6} alignItems="start">
          <FotosDeslizables display={{ base: "block", lg: "none" }} mx={{ base: -4, md: 0 }} fotos={fotos} alt={product.name} alto={{ base: "440px", md: "640px" }} />
          <Grid display={{ base: "none", lg: "grid" }} templateColumns="1fr 1fr" gap={3}>
            {fotos.map((f, i) => { const ancha = fotos.length % 2 === 1 && i === 0; return <Image key={f} src={f} alt={i ? `${product.name}, foto ${i + 1}` : product.name} gridColumn={ancha ? "1 / -1" : "auto"} w="100%" h={ancha ? "680px" : fotos.length === 2 ? "560px" : "440px"} objectFit="cover" borderRadius="lg" bg="brand.sand" />; })}
          </Grid>
          <Flex direction="column" gap={6} position={{ lg: "sticky" }} top="134px">
            <Box>
              <Text as="h1" fontFamily="heading" fontWeight={400} fontSize={{ base: "50px", md: "72px" }} lineHeight={0.92}>{product.name}</Text>
              {product.description && <Text fontSize="18px" lineHeight={1.55} color="brand.muted" mt={3} whiteSpace="pre-line">{product.description}</Text>}
            </Box>
            <Precio product={product} />
            <Opciones titulo="Talle" opciones={c.talles} valor={c.talle} onChange={c.elegirTalle} />
            {c.colores.length > 0 && <Opciones titulo="Color" opciones={c.colores} valor={c.color} onChange={c.elegirColor} />}
            <Box ref={boton}>
              <BotonComprar compra={c} />
              <Button onClick={compartir} variant="unstyled" display="inline-flex" alignItems="center" h="44px" leftIcon={<Share2 size={19} />} fontSize="16px" fontWeight={700} letterSpacing="normal" textTransform="none" color="brand.ocean" _hover={{ textDecoration: "underline" }} _focusVisible={foco}>Compartir</Button>
            </Box>
            <DatosCompra />
          </Flex>
        </Grid>
      </Box>
      <Recomendados product={product} cat={cat} />
      <Box ref={fin} aria-hidden h="1px" mt="-1px" />
      {/* En celular, al pasar el botón de compra, queda una barra corta para volver a elegir. */}
      <Flex display={{ base: "flex", lg: "none" }} position="fixed" left={0} right={0} bottom={0} zIndex={998} align="center" justify="space-between" gap={3} pl={4} pr={{ base: "88px", md: "216px" }} py={3} minH="90px" bg="white" boxShadow="0 -6px 24px rgba(13,71,161,.16)" transform={barra ? "none" : "translateY(110%)"} visibility={barra ? "visible" : "hidden"} transition="transform .25s cubic-bezier(.23,1,.32,1), visibility .25s">
        <Box minW={0}><Text fontSize="15px" isTruncated>{product.name}</Text><Text fontSize="19px" fontWeight={700}>{formatPrice(product.salePrice || product.price)}</Text></Box>
        <Button flexShrink={0} h="50px" px={5} bg="brand.ocean" color="white" fontSize="16px" fontWeight={700} letterSpacing="normal" textTransform="none" borderRadius="md" isDisabled={c.agotado} _hover={{ bg: "brand.deep" }} onClick={agregar}>Agregar</Button>
      </Flex>
    </Box>
  );
};

const Producto = ({ id }) => {
  const { product, loading, error } = useProduct(id);
  usePosicion(!loading);
  if (loading) return <Flex bg="white" minH="80vh" py={20} justify="center"><Spinner size="lg" color="brand.ocean" thickness="3px" /></Flex>;
  if (error) return <Text role="alert" py={32} px={4} textAlign="center" fontSize="18px" color="brand.dark">No pudimos cargar el producto. Recargá la página para probar de nuevo.</Text>;
  // Los productos dados de baja tampoco se muestran con un enlace viejo.
  return product?.active ? <Ficha product={product} /> : <NotFoundPage />;
};

const ProductPage = () => {
  const { id } = useParams();
  return <Producto key={id} id={id} />;
};

export default ProductPage;
