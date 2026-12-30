import { Tag, Truck } from "lucide-react";
import calle from "../../assets/hero-calle.webp";
import tabla from "../../assets/hero-tabla.webp";
import calleMobile from "../../assets/banner_mobile1.webp";
import tablaMobile from "../../assets/banner_mobile3.webp";

export const SLIDES = [
  {
    id: "coleccion",
    eyebrow: "Stock limitado, invierno '26",
    title: ["Nueva", "colección"],
    nota: { icon: Truck, text: "Envíos a todo el país" },
    link: "/categoria/camperas",
    image: calle,
    imageMobile: calleMobile,
  },
  {
    id: "marcas",
    eyebrow: "Todas las remeras disponibles",
    title: ["Marcas", "urbanas"],
    nota: { icon: Tag, text: "10% off pago en efectivo" },
    link: "/categoria/remeras",
    image: tabla,
    imageMobile: tablaMobile,
  },
  {
    id: "precios",
    eyebrow: "Primeras marcas, streetwear '26",
    title: ["Precios", "accesibles"],
    nota: { icon: Truck, text: "Envío express disponible" },
    link: "/categoria/pantalones",
    olas: true,
  },
];

export const DURACION = 6500;
