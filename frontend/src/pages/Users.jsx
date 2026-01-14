import { useState, useEffect } from 'react';
import { UserPlus, Edit, Trash2, Lock } from 'lucide-react';
import Layout from '../components/layout/Layout';
import Table from '../components/common/Table';
import Button from '../components/common/Button';
import Modal from '../components/common/Modal';
import Input from '../components/common/Input';
import toast from 'react-hot-toast';
import api from '../api/axios';

export default function Users() {
  const [users, setUsers] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSecurityModalOpen, setIsSecurityModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [securityPasswordData, setSecurityPasswordData] = useState({
    newPassword: '',
    confirmPassword: ''
  });
  const [formData, setFormData] = useState({
    import Layout from '../components/layout/Layout';
    import UsersPanel from './UsersPanel';

    export default function Users() {
      return (
        <Layout>
          <div className="p-6">
            <UsersPanel />
          </div>
        </Layout>
      );
    }
              variant="secondary" 
              onClick={() => {
                setIsSecurityModalOpen(false);
                setSecurityPasswordData({ newPassword: '', confirmPassword: '' });
              }}
            >
              Cancelar
            </Button>
            <Button type="submit">
              Guardar
            </Button>
          </div>
        </form>
      </Modal>
    </Layout>
  );
}
