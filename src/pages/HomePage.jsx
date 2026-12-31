import { useEffect } from "react";
import HeroCarousel from "../components/home/HeroCarousel";
import FeaturedProduct from "../components/home/FeaturedProduct";
import CategoryBanner from "../components/home/CategoryBanner";
import AboutSection from "../components/home/AboutSection";
import ProductGrid from "../components/products/ProductGrid";
import TrustBanner from "../components/home/TrustBanner";
import SocialSection from "../components/home/SocialSection";
import FaqSection from "../components/home/FaqSection";
import WholesaleBanner from "../components/home/WholesaleBanner";
import ReviewsSection from "../components/home/ReviewsSection";
import { usePosicion } from "../hooks/usePosicion";
import { useProducts } from "../hooks/useProducts";
import { cerrarCarga } from "../utils/carga";

const HomePage = () => {
  const { products, loading } = useProducts({ limit: 8 });
  usePosicion(!loading);
  useEffect(() => { cerrarCarga(); }, []);

  return (
    <>
      <HeroCarousel />
      <ProductGrid
        products={products}
        loading={loading}
        title="Más vendidos"
        subtitle="Lo más elegido"
        seguirMirando
      />
      <TrustBanner />
      <FeaturedProduct />
      <ReviewsSection />
      <CategoryBanner />
      <AboutSection />
      <SocialSection />
      <FaqSection />
      <WholesaleBanner />
    </>
  );
};

export default HomePage;

