import { Layout } from '@/components/layout/Layout';
import { RequestForm } from '@/components/request/RequestForm';

export default function Request() {
  return (
    <Layout>
      <div className="container mx-auto px-4 py-12">
        <RequestForm />
      </div>
    </Layout>
  );
}
