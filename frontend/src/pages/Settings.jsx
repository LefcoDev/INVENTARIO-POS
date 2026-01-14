import { useState } from 'react';
import Layout from '../components/layout/Layout';
import Button from '../components/common/Button';
import BusinessSettingsPanel from './BusinessSettingsPanel';
import UsersPanel from './UsersPanel';
import SidebarOrderPanel from './SidebarOrderPanel';

export default function Settings() {
  const [active, setActive] = useState('business');

  return (
    <Layout>
      <div className="p-6">
        <h1 className="text-2xl font-semibold mb-4">Configuración</h1>

        <div className="flex gap-2 mb-6">
          <Button
            variant={active === 'business' ? 'primary' : 'ghost'}
            onClick={() => setActive('business')}
          >
            Negocio
          </Button>
          <Button
            variant={active === 'users' ? 'primary' : 'ghost'}
            onClick={() => setActive('users')}
          >
            Usuarios
          </Button>
          <Button
            variant={active === 'order' ? 'primary' : 'ghost'}
            onClick={() => setActive('order')}
          >
            Ordenar Panel
          </Button>
        </div>

        <div>
          {active === 'business' && <BusinessSettingsPanel />}
          {active === 'users' && <UsersPanel />}
          {active === 'order' && <SidebarOrderPanel />}
        </div>
      </div>
    </Layout>
  );
}
