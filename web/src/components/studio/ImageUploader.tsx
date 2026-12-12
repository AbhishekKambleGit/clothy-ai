import React, { useRef, useState } from 'react';
import { APP_CONFIG } from '../../config/env';
import { Button } from '../ui/Primitives';
import { createPersonPortraitSvgDataUrl } from '../../assets/garmentSilhouettes';

export interface ImageUploaderProps {
  selectedFile: File | null;
  previewUrl: string | null;
  error: string | null;
  onFileSelected: (file: File | null, previewUrl: string | null, error?: string | null) => void;
  disabled?: boolean;
}

export function validateImageFileClientSide(file: File): string | null {
  const allowed = APP_CONFIG.supportedImageMimeTypes as readonly string[];
  if (!allowed.includes(file.type)) {
    return `Unsupported file format (${file.type || 'unknown'}). Please upload a JPEG, PNG, or WEBP photograph.`;
  }
  if (file.size > APP_CONFIG.maxUploadFileSizeBytes) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
    return `File size (${sizeMb} MB) exceeds the 10 MB maximum studio limit. Please choose a smaller photograph.`;
  }
  if (file.size === 0) {
    return 'Selected image file is empty (0 bytes).';
  }
  return null;
}

export const ImageUploader: React.FC<ImageUploaderProps> = ({
  selectedFile,
  previewUrl,
  error,
  onFileSelected,
  disabled = false,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [mediaStream, setMediaStream] = useState<MediaStream | null>(null);

  const processFile = (file: File) => {
    const validationErr = validateImageFileClientSide(file);
    if (validationErr) {
      onFileSelected(null, null, validationErr);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      onFileSelected(file, typeof reader.result === 'string' ? reader.result : null, null);
    };
    reader.onerror = () => {
      onFileSelected(null, null, 'Could not read the selected image file.');
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (disabled) return;
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  };

  const startCamera = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Camera capture is not supported by this browser or device.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 900 }, height: { ideal: 1200 } },
      });
      setMediaStream(stream);
      setCameraOpen(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 100);
    } catch {
      setCameraError('Camera permission was denied or no camera device was found.');
    }
  };

  const stopCamera = () => {
    if (mediaStream) {
      mediaStream.getTracks().forEach((track) => track.stop());
    }
    setMediaStream(null);
    setCameraOpen(false);
  };

  const captureCameraFrame = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth || 600;
    canvas.height = videoRef.current.videoHeight || 800;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const capturedFile = new File([blob], `camera-portrait-${Date.now()}.jpg`, {
          type: 'image/jpeg',
        });
        const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
        onFileSelected(capturedFile, dataUrl, null);
        stopCamera();
      },
      'image/jpeg',
      0.92
    );
  };

  const loadSampleStudioPortrait = () => {
    const svgDataUrl = createPersonPortraitSvgDataUrl('source');
    const svgContent = decodeURIComponent(svgDataUrl.replace('data:image/svg+xml;utf8,', ''));
    const blob = new Blob([svgContent], { type: 'image/png' });
    const sampleFile = new File([blob], 'studio-customer-portrait.png', { type: 'image/png' });
    onFileSelected(sampleFile, svgDataUrl, null);
  };

  return (
    <div className="space-y-4">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleFileChange}
        className="sr-only"
        aria-label="Upload customer photograph"
        data-testid="photo-file-input"
      />

      {!previewUrl ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`flex flex-col items-center justify-center rounded-[6px] border-2 border-dashed p-8 text-center transition-colors duration-200 ${
            isDragging
              ? 'border-[#A85238] bg-[#FBEAE1]/50'
              : 'border-[#EAE1D7] bg-[#FFFFFF] hover:border-[#A85238]/70'
          }`}
        >
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-[#EAE1D7] bg-[#F5F0E9] text-lg font-semibold text-[#A85238]">
            ↑
          </div>
          <h3 className="typo-card-heading">
            Upload Your Full or Upper-Body Photograph
          </h3>
          <p className="typo-secondary mt-1.5 max-w-md text-xs">
            Drag and drop your portrait here, or browse from your device. Supported formats:
            <strong className="text-[#40382F]"> JPEG, PNG, WEBP</strong> (up to{' '}
            <strong className="text-[#40382F]">10 MB</strong>).
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <Button
              type="button"
              variant="primary"
              disabled={disabled}
              onClick={() => fileInputRef.current?.click()}
            >
              Choose Photograph File
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={disabled}
              onClick={startCamera}
            >
              Use Device Camera
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={disabled}
              onClick={loadSampleStudioPortrait}
              data-testid="load-sample-portrait-btn"
            >
              Use Studio Test Portrait
            </Button>
          </div>
        </div>
      ) : (
        <div className="animate-page-enter studio-surface-card grid gap-6 p-5 md:grid-cols-[200px_1fr] md:items-center">
          <div className="overflow-hidden rounded-[5px] border border-[#EAE1D7] bg-[#F5F0E9]">
            <img
              src={previewUrl}
              alt="Uploaded customer preview"
              className="aspect-garment w-full object-cover"
            />
          </div>
          <div className="min-w-0 space-y-3">
            <div className="inline-flex flex-wrap items-center gap-2 rounded-[4px] border border-[#EAE1D7] bg-[#F5F0E9] px-2.5 py-1 text-xs font-medium text-[#756B61]">
              <span>Selected File:</span>
              <strong className="font-mono-code truncate text-[#40382F]">
                {selectedFile?.name || 'portrait.jpg'}
              </strong>
              {selectedFile && (
                <span className="tabular-nums">
                  ({Math.max(1, Math.round(selectedFile.size / 1024))} KB)
                </span>
              )}
            </div>
            <h4 className="typo-section-heading">
              Photograph Staged for Studio Analysis
            </h4>
            <p className="typo-secondary text-xs">
              Ensure your shoulders and torso are clearly visible, arms rest naturally at your
              sides, and lighting is balanced without harsh backlight.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={disabled}
                onClick={() => fileInputRef.current?.click()}
              >
                Replace Photograph
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={disabled}
                onClick={() => onFileSelected(null, null, null)}
              >
                Remove Photograph
              </Button>
            </div>
          </div>
        </div>
      )}

      {cameraOpen && (
        <div className="animate-modal-enter rounded-[6px] border border-[#EAE1D7] bg-[#F5F0E9] p-4 text-[#40382F]">
          <div className="flex items-center justify-between pb-3">
            <span className="text-xs font-semibold uppercase tracking-wider">Live Camera Capture</span>
            <Button variant="ghost" size="sm" onClick={stopCamera} className="text-white">
              Cancel Camera
            </Button>
          </div>
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="mx-auto max-h-80 rounded-[5px] border border-[#756B61]"
          />
          <div className="mt-3 flex justify-center">
            <Button variant="primary" onClick={captureCameraFrame}>
              Capture Frame
            </Button>
          </div>
        </div>
      )}

      {cameraError && (
        <p role="alert" className="text-xs font-medium text-[#94631B]">
          {cameraError}
        </p>
      )}

      {error && (
        <div
          role="alert"
          data-testid="upload-error-banner"
          className="rounded-[5px] border border-[#E9B8BE] bg-[#FCEEEF] px-4 py-3 text-xs font-medium text-[#B42335]"
        >
          {error}
        </div>
      )}
    </div>
  );
};
