import Layout from '../components/layout/Layout';
import BusinessSettingsPanel from './BusinessSettingsPanel';

export default function BusinessSettings() {
  return (
    <Layout>
      <div className="p-6">
        <BusinessSettingsPanel />
      </div>
    </Layout>
  );
}
