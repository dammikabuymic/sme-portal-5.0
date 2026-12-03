import React, { useState, useRef, useEffect, Dispatch, SetStateAction } from 'react';
import { StoreDatabase, UploadedImage } from '../../../../types';
import { validateImageFile } from '../../../../utils/image/imagePlaceholder';
import { generateMediaId, generateRawUuid } from '../../../../utils/idGenerator';
import { ConfigService } from '../../../../services/configService';
import { canUseAdminCamera, isAdminCameraEnabled } from '../../../../utils/adminCameraAccess';

export interface PendingCropSession {
  src: string;
  slotIndex: number;
  folder: 'web-1-sample-product' | 'web-1-sample-content';
  mode: 'product' | 'category';
  slotLabel: string;
}

interface UseProductImageMediaProps {
  db: StoreDatabase;
  onSaveDb: (db: StoreDatabase) => void;
  triggerStatus: (msg: string, type: 'success' | 'error') => void;
  productImages: (string | null)[];
  setProductImages: Dispatch<SetStateAction<(string | null)[]>>;
  productImageIds: (string | null)[];
  setProductImageIds: Dispatch<SetStateAction<(string | null)[]>>;
  setCategoryImage: Dispatch<SetStateAction<string>>;
}

export function useProductImageMedia({
  db,
  onSaveDb,
  triggerStatus,
  productImages,
  setProductImages,
  productImageIds,
  setProductImageIds,
  setCategoryImage
}: UseProductImageMediaProps) {
  const [isUploading, setIsUploading] = useState<number | null>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [isCameraStreamActive, setIsCameraStreamActive] = useState(false);
  const [activeCameraIndex, setActiveCameraIndex] = useState<number | null>(null);
  const [pendingCropSession, setPendingCropSession] = useState<PendingCropSession | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRefs = [
    useRef<HTMLInputElement | null>(null),
    useRef<HTMLInputElement | null>(null),
    useRef<HTMLInputElement | null>(null),
    useRef<HTMLInputElement | null>(null),
    useRef<HTMLInputElement | null>(null),
    useRef<HTMLInputElement | null>(null),
    useRef<HTMLInputElement | null>(null),
    useRef<HTMLInputElement | null>(null),
    useRef<HTMLInputElement | null>(null),
    useRef<HTMLInputElement | null>(null)
  ];
  const categoryFileInputRef = useRef<HTMLInputElement | null>(null);

  const adminCameraSettingEnabled = isAdminCameraEnabled(db?.config);
  const adminCameraAuthorized = canUseAdminCamera(db?.config);

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
    setIsCameraStreamActive(false);
    setActiveCameraIndex(null);
  };

  useEffect(() => {
    if (!adminCameraAuthorized) {
      stopCamera();
    }
  }, [adminCameraAuthorized]);

  useEffect(() => {
    return () => {
      if (videoRef.current && videoRef.current.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach(track => track.stop());
        videoRef.current.srcObject = null;
      }
    };
  }, []);

  const toggleAdminCamera = (enabled: boolean) => {
    const updatedConfig = {
      ...db.config,
      enableAdminCamera: enabled
    };
    if (!enabled) {
      stopCamera();
    }
    ConfigService.saveStoreConfig(updatedConfig).catch(e => {
      console.warn('[ConfigService] Camera setting save fallback:', e?.message);
    });
    onSaveDb({ ...db, config: updatedConfig });
    triggerStatus(
      enabled
        ? 'Camera capture enabled for product and store media.'
        : 'Camera capture disabled across product and store media.',
      'success'
    );
  };

  const startCamera = (index: number) => {
    if (!canUseAdminCamera(db?.config)) {
      stopCamera();
      triggerStatus('Camera access is disabled. Enable Camera Access first to capture product images.', 'error');
      return;
    }
    setActiveCameraIndex(index);
    setIsCameraActive(true);
    setIsCameraStreamActive(false);
  };

  const activateCameraStream = async () => {
    if (!canUseAdminCamera(db?.config)) {
      stopCamera();
      triggerStatus('Camera access is disabled. Only an authenticated admin who enabled camera access can start the camera.', 'error');
      return;
    }
    try {
      setIsCameraStreamActive(true);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
    } catch (err: any) {
      console.error('Failed to open camera:', err);
      triggerStatus('Could not access camera. Please check permissions.', 'error');
      setIsCameraStreamActive(false);
    }
  };

  const handleImageUpload = async (base64Data: string, index: number, folder: 'web-1-sample-product' | 'web-1-sample-content') => {
    try {
      setIsUploading(index);
      const token = typeof window !== 'undefined'
        ? (sessionStorage.getItem('csrlmpToken') || sessionStorage.getItem('adminToken') || null)
        : null;
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch('/api/upload', {
        method: 'POST',
        credentials: 'include',
        headers,
        body: JSON.stringify({
          image: base64Data,
          folder,
          name: `img_${generateRawUuid().split('-')[0]}_${index}`
        })
      });

      const result = await response.json();
      if (result.success) {
        const newUploadedImg: UploadedImage = {
          id: generateMediaId(),
          name: folder === 'web-1-sample-product' ? `Product Image ${index + 1}` : 'Category Banner Image',
          url: result.url,
          public_id: result.public_id,
          uploadedAt: new Date().toISOString()
        };

        const updatedConfig = { ...db.config };
        if (!updatedConfig.uploadedImages) updatedConfig.uploadedImages = [];
        updatedConfig.uploadedImages.push(newUploadedImg);

        const updatedDb = { ...db, config: updatedConfig };

        if (folder === 'web-1-sample-product') {
          const imgs = [...productImages];
          imgs[index] = result.url;
          setProductImages(imgs);

          const ids = [...productImageIds];
          ids[index] = result.public_id;
          setProductImageIds(ids);
        } else {
          setCategoryImage(result.url);
        }

        onSaveDb(updatedDb);
        triggerStatus('Cropped & resized image uploaded successfully!', 'success');
      } else {
        triggerStatus('Upload failed: ' + (result.error || result.message || 'Server error'), 'error');
      }
    } catch (err) {
      console.error(err);
      triggerStatus('Error communicating with upload server.', 'error');
    } finally {
      setIsUploading(null);
    }
  };

  const capturePhoto = async () => {
    if (activeCameraIndex === null || !videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');
    const slotIdx = activeCameraIndex;

    if (context) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      const base64Data = canvas.toDataURL('image/jpeg', 0.92);
      stopCamera();
      setPendingCropSession({
        src: base64Data,
        slotIndex: slotIdx,
        folder: 'web-1-sample-product',
        mode: 'product',
        slotLabel: `Product Slot ${slotIdx + 1}`
      });
    }
  };

  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>, index: number, folder: 'web-1-sample-product' | 'web-1-sample-content') => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const validation = validateImageFile(file);
    if (!validation.valid) {
      triggerStatus(validation.error || 'Invalid image file.', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      const base64Data = reader.result as string;
      if (file.type === 'image/svg+xml') {
        await handleImageUpload(base64Data, index, folder);
        return;
      }
      setPendingCropSession({
        src: base64Data,
        slotIndex: index,
        folder,
        mode: folder === 'web-1-sample-content' ? 'category' : 'product',
        slotLabel: folder === 'web-1-sample-content' ? 'Category Banner' : `Product Slot ${index + 1}`
      });
    };
    reader.onerror = () => {
      triggerStatus('Failed to read image file.', 'error');
    };
    reader.readAsDataURL(file);
  };

  const openCropForExistingSlot = (
    src: string,
    slotIndex: number,
    folder: 'web-1-sample-product' | 'web-1-sample-content' = 'web-1-sample-product'
  ) => {
    if (!src) return;
    setPendingCropSession({
      src,
      slotIndex,
      folder,
      mode: folder === 'web-1-sample-content' ? 'category' : 'product',
      slotLabel: folder === 'web-1-sample-content' ? 'Category Banner' : `Product Slot ${slotIndex + 1}`
    });
  };

  const confirmCroppedUpload = async (croppedDataUrl: string) => {
    if (!pendingCropSession) return;
    const { slotIndex, folder } = pendingCropSession;
    setPendingCropSession(null);
    await handleImageUpload(croppedDataUrl, slotIndex, folder);
  };

  const cancelCropSession = () => {
    setPendingCropSession(null);
  };

  const removeProductImageSlot = (index: number) => {
    const imgs = [...productImages];
    imgs[index] = null;
    setProductImages(imgs);

    const ids = [...productImageIds];
    ids[index] = null;
    setProductImageIds(ids);
    triggerStatus('Slot cleared. Save product details to persist changes.', 'success');
  };

  return {
    isUploading,
    setIsUploading,
    isAdminCameraEnabled: adminCameraSettingEnabled,
    toggleAdminCamera,
    isCameraActive,
    isCameraStreamActive,
    activeCameraIndex,
    videoRef,
    canvasRef,
    fileInputRefs,
    categoryFileInputRef,
    startCamera,
    activateCameraStream,
    stopCamera,
    capturePhoto,
    handleImageFileChange,
    pendingCropSession,
    openCropForExistingSlot,
    confirmCroppedUpload,
    cancelCropSession,
    removeProductImageSlot
  };
}
