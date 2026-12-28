import { Badge, Box, Button, HStack, IconButton } from "@chakra-ui/react";
import { Menu as MenuIcon, ShoppingBag, User } from "lucide-react";

const estilo = { variant: "ghost", color: "inherit", minW: "44px", h: "44px", _hover: { bg: "rgba(66,165,245,0.18)", color: "inherit" }, _focusVisible: { boxShadow: "0 0 0 3px var(--chakra-colors-brand-sky)" } };

const NavbarIconos = ({ nav, corte = "lg" }) => (
  <HStack spacing={1}>
    <Box position="relative">
      <IconButton {...estilo} icon={<ShoppingBag size={23} strokeWidth={1.7} />} aria-label={`Carrito, ${nav.totalItems} productos`} onClick={() => nav.irA("/carrito")} />
      {nav.totalItems > 0 && (
        <Badge pointerEvents="none" position="absolute" top="1px" right="0" bg="brand.ocean" color="white" borderRadius="full" minW="19px" h="19px" display="flex" alignItems="center" justifyContent="center" fontSize="11px" fontWeight={700}>
          {nav.totalItems}
        </Badge>
      )}
    </Box>
    <IconButton {...estilo} icon={<User size={23} strokeWidth={1.7} />} aria-label="Mi cuenta" onClick={nav.irACuenta} />
    {nav.isAdmin && <Button variant="outline" size="sm" fontSize="xs" color="inherit" borderColor="currentColor" onClick={() => nav.irA("/admin")}>Admin</Button>}
    <IconButton {...estilo} display={{ base: "inline-flex", [corte]: "none" }} icon={<MenuIcon size={25} strokeWidth={1.7} />} aria-label="Menú" onClick={nav.menu.onOpen} />
  </HStack>
);

export default NavbarIconos;
