import Modal from './Modal';
import Button from './Button';
import useUiStore from '../../store/uiStore';

export default function ConfirmDialog() {
  const confirm = useUiStore((s) => s.confirm);
  const close = useUiStore((s) => s.closeConfirm);

  if (!confirm) return null;

  const { title = 'Confirmar', message = '¿Estás seguro?', resolve } = confirm;

  const handleCancel = () => {
    resolve(false);
    close();
  };

  const handleConfirm = () => {
    resolve(true);
    close();
  };

  return (
    <Modal isOpen={true} onClose={handleCancel} title={title}>
      <p className="mb-4">{message}</p>
      <div className="flex justify-end gap-3">
        <Button variant="secondary" onClick={handleCancel}>Cancelar</Button>
        <Button variant="danger" onClick={handleConfirm}>Confirmar</Button>
      </div>
    </Modal>
  );
}
