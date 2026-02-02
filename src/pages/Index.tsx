import { Layout } from '@/components/layout/Layout';
import { HeroSection } from '@/components/home/HeroSection';
import { FeaturedSection } from '@/components/home/FeaturedSection';
import { RequestCTA } from '@/components/home/RequestCTA';

const Index = () => {
  return (
    <Layout>
      <HeroSection />
      <FeaturedSection />
      <RequestCTA />
    </Layout>
  );
};

export default Index;
