import { AlertTriangle, CheckCircle, XCircle, Loader2 } from 'lucide-react';
import Modal from './Modal';
import Button from './Button';

/**
 * ConfirmDialog que acepta props tradicionales (sin store de UI)
 * Usado cuando se necesita controlar el estado desde el componente padre
 */
export default function ConfirmDialogWithProps({ 
  isOpen, 
  onClose, 
  onConfirm, 
  title = 'Confirmar', 
  message = '¿Estás seguro?',
  confirmText = 'Confirmar',
  cancelText = 'Cancelar',
  confirmColor = 'red', // 'red', 'green', 'blue'
  isLoading = false
}) {
  if (!isOpen) return null;

  const handleCancel = () => {
    if (isLoading) return; // No permitir cerrar durante carga
    onClose();
  };

  const handleConfirm = () => {
    if (isLoading) return; // No permitir confirmar durante carga
    onConfirm();
  };

  // Determinar el icono según el color
  const getIcon = () => {
    switch (confirmColor) {
      case 'green':
        return <CheckCircle className="h-6 w-6 text-green-600" />;
      case 'blue':
        return <CheckCircle className="h-6 w-6 text-blue-600" />;
      case 'red':
      default:
        return <AlertTriangle className="h-6 w-6 text-red-600" />;
    }
  };

  // Determinar el variant del botón según el color
  const getButtonVariant = () => {
    switch (confirmColor) {
      case 'green':
        return 'success';
      case 'blue':
        return 'primary';
      case 'red':
      default:
        return 'danger';
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={handleCancel} title={title} maxWidth="max-w-lg">
      <div className="space-y-4">
        <div className="flex items-start gap-3">
          <div className="flex-shrink-0 mt-0.5">
            {getIcon()}
          </div>
          <div className="flex-1 text-slate-700">
            {typeof message === 'string' ? (
              <p>{message}</p>
            ) : (
              message
            )}
          </div>
        </div>
        
        <div className="flex justify-end gap-3 pt-4 border-t">
          <Button 
            variant="secondary" 
            onClick={handleCancel}
            disabled={isLoading}
          >
            {cancelText}
          </Button>
          <Button 
            variant={getButtonVariant()} 
            onClick={handleConfirm}
            disabled={isLoading}
          >
            {isLoading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            {confirmText}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
