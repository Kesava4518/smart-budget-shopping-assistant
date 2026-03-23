import React, { useEffect, useRef, useState, useCallback } from 'react';
import { CameraSlashIcon, CheckCircleIcon } from './icons';

interface BarcodeScannerProps {
  onScanSuccess: (barcode: string) => void;
  onClose: () => void;
}

const BarcodeScanner: React.FC<BarcodeScannerProps> = ({ onScanSuccess, onClose }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [scanSuccess, setScanSuccess] = useState(false);
  const isScanningRef = useRef(true);

  const cleanupCamera = useCallback(() => {
    isScanningRef.current = false;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
  }, []);

  useEffect(() => {
    let intervalId: number;

    if (!('BarcodeDetector' in window)) {
      setError('Barcode scanning is not supported on this browser.');
      isScanningRef.current = false;
      return;
    }

    const detector = new (window as any).BarcodeDetector({ formats: ['ean_13', 'upc_a', 'upc_e', 'code_128', 'qr_code'] });

    const startCamera = async () => {
      if (streamRef.current) return;
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(e => console.error("Video play failed:", e));
        }
      } catch (err: any) {
        console.error("Camera access error:", err);
        let errorMessage = 'Could not access the camera. Please ensure it is not being used by another application.';
        if (err.name === 'NotAllowedError') {
            errorMessage = 'Camera access was denied. Please enable camera permissions for this site in your browser settings to use the scanner.';
        } else if (err.name === 'NotFoundError') {
            errorMessage = 'No camera found on this device. Please ensure a camera is connected and enabled.';
        }
        setError(errorMessage);
        isScanningRef.current = false;
      }
    };

    const detectBarcode = async () => {
      if (videoRef.current && videoRef.current.readyState >= 3 && isScanningRef.current) {
        try {
          const barcodes = await detector.detect(videoRef.current);
          if (barcodes.length > 0 && isScanningRef.current) {
            isScanningRef.current = false;
            setScanSuccess(true);
            setTimeout(() => {
              onScanSuccess(barcodes[0].rawValue);
            }, 800);
          }
        } catch (e) {
          console.error('Barcode detection failed:', e);
        }
      }
    };

    startCamera();
    intervalId = window.setInterval(detectBarcode, 200);

    return () => {
      clearInterval(intervalId);
      cleanupCamera();
    };
  }, [onScanSuccess, cleanupCamera]);

  const reticleColor = scanSuccess ? 'border-primary' : 'border-white/80';

  return (
    <div className="relative w-full aspect-square bg-gray-900 rounded-lg overflow-hidden">
      <video
        ref={videoRef}
        className="w-full h-full object-cover"
        playsInline
        muted
        aria-label="Camera feed for barcode scanning"
      />
      
      {!error && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="relative w-[80%] h-[50%]">
            <div className={`absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 ${reticleColor} rounded-tl-lg transition-colors duration-300`}></div>
            <div className={`absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 ${reticleColor} rounded-tr-lg transition-colors duration-300`}></div>
            <div className={`absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 ${reticleColor} rounded-bl-lg transition-colors duration-300`}></div>
            <div className={`absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 ${reticleColor} rounded-br-lg transition-colors duration-300`}></div>

            {!scanSuccess && (
              <div className="absolute top-0 left-0 w-full h-full overflow-hidden rounded-lg">
                  <div className="absolute w-full h-1 bg-red-500/80 shadow-[0_0_10px_rgba(239,68,68,0.7)] animate-scan-line"></div>
              </div>
            )}
            
            {scanSuccess && (
                <div className="absolute inset-0 flex items-center justify-center bg-primary/20 rounded-lg">
                    <CheckCircleIcon className="h-24 w-24 text-primary" />
                </div>
            )}
          </div>
        </div>
      )}

      {!scanSuccess && !error && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 p-2 bg-black/50 rounded-lg text-white text-sm">
          Point camera at a barcode
        </div>
      )}
      
      {error && (
        <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center text-center p-6">
            <CameraSlashIcon className="h-16 w-16 text-red-400 mb-4" />
            <h3 className="text-xl font-bold text-white mb-2">Camera Error</h3>
            <p className="text-red-200">{error}</p>
            <button onClick={onClose} className="mt-6 bg-primary text-white font-bold py-2 px-5 rounded-lg hover:bg-secondary transition-colors">
              Close Scanner
            </button>
        </div>
      )}
    </div>
  );
};

export default BarcodeScanner;