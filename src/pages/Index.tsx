import { Layout } from '@/components/layout/Layout';
import { HeroSection } from '@/components/home/HeroSection';
import { FeaturedSection } from '@/components/home/FeaturedSection';
import { RecentlyAdded } from '@/components/home/RecentlyAdded';
import { RequestCTA } from '@/components/home/RequestCTA';
import { SponsorBanner } from '@/components/home/SponsorBanner';

const Index = () => {
  return (
    <Layout>
      <SponsorBanner />
      <HeroSection />
      <FeaturedSection />
      <RecentlyAdded />
      <RequestCTA />
    </Layout>
  );
};

export default Index;
