import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, X } from 'lucide-react';
import Button from './Button';

export default function BarcodeScanner({ onScan, onClose }) {
  const scannerRef = useRef(null);
  const [isScanning, setIsScanning] = useState(false);
  const [error, setError] = useState(null);
  const scannerInstance = useRef(null);
  const scannedRef = useRef(false);
  const isStarting = useRef(false);
  const isStopping = useRef(false);
  const [cameraDevices, setCameraDevices] = useState([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState('');

  useEffect(() => {
    let mounted = true;

    const waitForElement = async (attempts = 5, delay = 100) => {
      for (let i = 0; i < attempts; i++) {
        if (scannerRef.current) return scannerRef.current;
        await new Promise((r) => setTimeout(r, delay));
      }
      return scannerRef.current;
    };

    const stopScanner = async () => {
      if (!scannerInstance.current) return;
      if (isStopping.current) return;
      isStopping.current = true;
      try {
        await scannerInstance.current.stop();
      } catch (err) {
        // stop may fail if already stopping; log and continue
        console.warn('stopScanner: stop() failed or was already stopping', err);
      }
      try {
        await scannerInstance.current.clear();
      } catch (err) {
        console.warn('stopScanner: clear() failed', err);
      }
      scannerInstance.current = null;
      isStopping.current = false;
      if (mounted) setIsScanning(false);
    };

    const startScannerWithDevice = async (deviceId) => {
      if (isStarting.current) return;
      isStarting.current = true;
      try {
        await stopScanner();

        const el = await waitForElement();
        if (!el) {
          throw new Error('Elemento del scanner no disponible en DOM');
        }

        const html5Qrcode = new Html5Qrcode(el.id || el);
        scannerInstance.current = html5Qrcode;

        const config = { fps: 10, qrbox: { width: 250, height: 250 } };

        await html5Qrcode.start(
          deviceId,
          config,
          async (decodedText) => {
            // prevent duplicate callbacks if decoder fires multiple times
            if (scannedRef.current) return;
            scannedRef.current = true;
            try {
              await stopScanner();
            } catch (err) {
              console.warn('Error stopping after decode', err);
            }
            // normalize scanned value so all consumers receive same format
            const raw = String(decodedText || '').trim();
            // remove extra whitespace and non-printable characters
            const normalized = raw.replace(/\s+/g, '').replace(/[^\x20-\x7E]/g, '');
            console.debug('BarcodeScanner decoded:', { raw, normalized });
            if (mounted) onScan(normalized);
          },
          (errorMessage) => {
            if (!errorMessage.includes('NotFoundException')) {
              console.warn('Error de escaneo:', errorMessage);
            }
          }
        );

        if (mounted) {
          setIsScanning(true);
          setError(null);
        }
      } catch (err) {
        console.error('Error al inicializar scanner:', err);
        if (mounted) setError('No se pudo acceder a la cámara. Verifica los permisos del navegador.');
      } finally {
        isStarting.current = false;
      }
    };

    const init = async () => {
      try {
        const devices = await Html5Qrcode.getCameras();
        if (!mounted) return;
        setCameraDevices(devices || []);
        const deviceIdToUse = selectedDeviceId || (devices && devices.length ? (devices.find(d => /back|rear|environment/i.test(d.label))?.id || devices[0].id) : '');
        if (deviceIdToUse) {
          await startScannerWithDevice(deviceIdToUse);
        } else {
          setError('No se encontraron cámaras disponibles');
        }
      } catch (err) {
        console.error('Init scanner error', err);
        if (mounted) setError('No se pudo inicializar el escáner de cámara');
      }
    };

    init();

    return () => {
      mounted = false;
      stopScanner().catch(() => {});
      scannedRef.current = false;
    };
  }, [onScan, selectedDeviceId]);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4">
        <div className="flex justify-between items-center p-4 border-b">
          <div className="flex items-center gap-2">
            <Camera className="w-5 h-5 text-primary" />
            <h3 className="text-lg font-semibold">Escanear Código de Barras</h3>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          {error && (
            <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-800 font-medium">⚠️ {error}</p>
              <p className="text-xs text-red-700 mt-2">
                Asegúrate de:
              </p>
              <ul className="text-xs text-red-700 mt-1 ml-4 list-disc">
                <li>Estar usando Chrome, Firefox o Edge</li>
                <li>Permitir acceso a la cámara cuando el navegador lo solicite</li>
                <li>Tener una cámara conectada y funcionando</li>
                <li>En localhost no se requiere HTTPS</li>
              </ul>
            </div>
          )}

          <div className="mb-4">
            <div className="flex items-center gap-3 mb-2">
              <label className="text-sm font-medium text-slate-700">Cámara:</label>
              <select
                value={selectedDeviceId}
                onChange={(e) => setSelectedDeviceId(e.target.value)}
                className="rounded-md border-slate-300 p-2"
              >
                <option value="">(Seleccionar cámara)</option>
                {cameraDevices.map((d) => (
                  <option key={d.id} value={d.id}>{d.label || `Cámara ${d.id}`}</option>
                ))}
              </select>
            </div>
            <div id="barcode-scanner" ref={scannerRef}></div>
          </div>
          
          <div className="mt-4 p-4 bg-blue-50 rounded-lg">
            <p className="text-sm text-blue-800">
              <strong>Instrucciones:</strong>
            </p>
            <ul className="text-sm text-blue-700 mt-2 space-y-1 ml-4 list-disc">
              <li>Permite el acceso a la cámara cuando te lo solicite</li>
              <li>Coloca el código de barras frente a la cámara</li>
              <li>Mantén estable hasta que se detecte</li>
              <li>Compatible con EAN-13, UPC-A, Code-128 y más</li>
              <li>La cámara puede tardar unos segundos en iniciar</li>
            </ul>
          </div>

          <div className="mt-4 flex justify-end">
            <Button variant="secondary" onClick={onClose}>
              Cancelar
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
