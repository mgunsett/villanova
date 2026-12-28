import { Button, Divider, Drawer, DrawerBody, DrawerCloseButton, DrawerContent, DrawerOverlay, HStack, Text, VStack } from "@chakra-ui/react";
import { CATEGORIES } from "../../utils/categories";

// Menú lateral en celular y tablet.
const MenuMobile = ({ isOpen, onClose, irA, irASeccion }) => {
  const cerrarY = (fn) => () => { onClose(); fn(); };
  return (
    <Drawer isOpen={isOpen} onClose={onClose} placement="right">
      <DrawerOverlay />
      <DrawerContent bg="brand.white">
        <DrawerCloseButton size="lg" />
        <DrawerBody pt={16}>
          <VStack align="stretch" spacing={2}>
            <Text fontSize="sm" fontWeight={700} color="brand.ocean">Categorías</Text>
            {CATEGORIES.map((cat) => (
              <Button key={cat.slug} variant="ghost" color="brand.dark" h="52px" px={0} justifyContent="flex-start" fontFamily="heading" fontWeight={400} fontSize="28px" letterSpacing="0.02em" onClick={cerrarY(() => irA(`/categoria/${cat.slug}`))}>
                <HStack spacing={3}><cat.icon size={22} color="var(--chakra-colors-brand-ocean)" /><span>{cat.label}</span></HStack>
              </Button>
            ))}
            <Divider my={2} />
            {[["Nosotros", () => irASeccion("about")], ["¿Cómo comprar?", () => irA("/como-comprar")], ["Contacto", () => irASeccion("contacto")]].map(([t, fn]) => (
              <Button key={t} variant="ghost" color="brand.dark" h="48px" px={0} justifyContent="flex-start" fontSize="md" textTransform="none" letterSpacing="normal" onClick={cerrarY(fn)}>{t}</Button>
            ))}
          </VStack>
        </DrawerBody>
      </DrawerContent>
    </Drawer>
  );
};

export default MenuMobile;
