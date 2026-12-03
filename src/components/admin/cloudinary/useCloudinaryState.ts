import { useState, useRef, useEffect } from 'react';
import { StoreDatabase, UploadedImage } from '../../../types';
import { CloudinaryTabProps } from './types';
import { generateMediaId, generateRawUuid } from '../../../utils/idGenerator';
import { ConfigService } from '../../../services/configService';
import { canUseAdminCamera, isAdminCameraEnabled } from '../../../utils/adminCameraAccess';

export function useCloudinaryState({
  db,
  onSaveDb,
  triggerStatus,
  t
}: CloudinaryTabProps) {
  const [activeMediaConsoleSubTab, setActiveMediaConsoleSubTab] = useState<'cloudinary' | 'unsplash' | 'external_links'>('cloudinary');
  const [activeMediaFolder, setActiveMediaFolder] = useState<string>('All Assets');
  const [showCreateFolderModal, setShowCreateFolderModal] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [editingImage, setEditingImage] = useState<UploadedImage | null>(null);
  const [imageSortBy, setImageSortBy] = useState<'newest' | 'oldest' | 'name'>('newest');
  const [imageFilterStatus, setImageFilterStatus] = useState<'all' | 'in_use' | 'unused'>('all');
  const [isTranslatingImageName, setIsTranslatingImageName] = useState(false);
  const [imageSearchQuery, setImageSearchQuery] = useState('');

  // Unsplash sample bank states
  const [unsplashPage, setUnsplashPage] = useState<number>(1);
  const [unsplashPageSize] = useState<number>(10);
  const [expandedUnsplashId, setExpandedUnsplashId] = useState<string | null>(null);
  const [unsplashSearchQuery, setUnsplashSearchQuery] = useState('');
  const [unsplashFilterCategory, setUnsplashFilterCategory] = useState('all');

  // Camera states
  const [mediaCameraActive, setMediaCameraActive] = useState(false);
  const [mediaCameraStreamActive, setMediaCameraStreamActive] = useState(false);
  const [capturedImageBase64, setCapturedImageBase64] = useState<string | null>(null);
  const [capturedNameInput, setCapturedNameInput] = useState('');
  const mediaVideoRef = useRef<HTMLVideoElement | null>(null);
  const mediaCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Uploading state
  const [isUploading, setIsUploading] = useState<boolean>(false);

  const adminCameraSettingEnabled = isAdminCameraEnabled(db?.config);
  const adminCameraAuthorized = canUseAdminCamera(db?.config);

  const stopMediaCamera = () => {
    if (mediaVideoRef.current && mediaVideoRef.current.srcObject) {
      const stream = mediaVideoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      mediaVideoRef.current.srcObject = null;
    }
    setMediaCameraActive(false);
    setMediaCameraStreamActive(false);
    setCapturedImageBase64(null);
  };

  useEffect(() => {
    if (!adminCameraAuthorized) {
      stopMediaCamera();
    }
  }, [adminCameraAuthorized]);

  useEffect(() => {
    return () => {
      if (mediaVideoRef.current && mediaVideoRef.current.srcObject) {
        const stream = mediaVideoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach(track => track.stop());
        mediaVideoRef.current.srcObject = null;
      }
    };
  }, []);

  const toggleAdminCamera = (enabled: boolean) => {
    const updatedConfig = {
      ...db.config,
      enableAdminCamera: enabled
    };
    if (!enabled) {
      stopMediaCamera();
    }
    ConfigService.saveStoreConfig(updatedConfig).catch(e => {
      console.warn('[ConfigService] Camera setting save fallback:', e?.message);
    });
    onSaveDb({ ...db, config: updatedConfig });
    triggerStatus(
      enabled
        ? 'Camera capture enabled for media content.'
        : 'Camera capture disabled.',
      'success'
    );
  };

  const startMediaCamera = () => {
    if (!canUseAdminCamera(db?.config)) {
      stopMediaCamera();
      triggerStatus('Camera access is disabled. Enable Camera Access first to capture media assets.', 'error');
      return;
    }
    setMediaCameraActive(true);
    setMediaCameraStreamActive(false);
    setCapturedImageBase64(null);
    setCapturedNameInput(`Captured_Image_${generateRawUuid().split('-')[0]}`);
  };

  const activateMediaCameraStream = async () => {
    if (!canUseAdminCamera(db?.config)) {
      stopMediaCamera();
      triggerStatus('Camera access is disabled. Only an authenticated admin who enabled camera access can start the camera.', 'error');
      return;
    }
    try {
      setMediaCameraStreamActive(true);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false
      });
      setTimeout(() => {
        if (mediaVideoRef.current) {
          mediaVideoRef.current.srcObject = stream;
          mediaVideoRef.current.play();
        }
      }, 100);
    } catch (err: any) {
      console.error('Failed to open media camera:', err);
      triggerStatus(t('cld_camera_perm_err') || 'Could not access camera. Please check permissions.', 'error');
      setMediaCameraStreamActive(false);
    }
  };

  const captureMediaPhoto = () => {
    if (!mediaVideoRef.current || !mediaCanvasRef.current) return;
    const video = mediaVideoRef.current;
    const canvas = mediaCanvasRef.current;
    const context = canvas.getContext('2d');
    if (context) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      const base64Data = canvas.toDataURL('image/jpeg');
      setCapturedImageBase64(base64Data);
      if (mediaVideoRef.current && mediaVideoRef.current.srcObject) {
        const stream = mediaVideoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach(track => track.stop());
        mediaVideoRef.current.srcObject = null;
      }
    }
  };

  const isImageNameDuplicate = (newName: string, excludeId?: string): boolean => {
    const cleanNewName = newName.trim().toLowerCase();
    const existingImages = db.config.uploadedImages || [];
    return existingImages.some(img => {
      if (excludeId && img.id === excludeId) return false;
      if (typeof img.name === 'string') {
        return img.name.trim().toLowerCase() === cleanNewName;
      } else if (img.name) {
        return (img.name.en || '').trim().toLowerCase() === cleanNewName ||
               (img.name.si || '').trim().toLowerCase() === cleanNewName ||
               (img.name.ta || '').trim().toLowerCase() === cleanNewName;
      }
      return false;
    });
  };

  const getMediaStorageStats = () => {
    const images = db.config.uploadedImages || [];
    const count = images.length;
    const getDeterministicSize = (url: string, id: string) => {
      let hash = 0;
      const str = url + id;
      for (let i = 0; i < str.length; i++) hash = str.charCodeAt(i) + ((hash << 5) - hash);
      const min = 150 * 1024;
      const max = 650 * 1024;
      return min + (Math.abs(hash) % (max - min));
    };

    let totalBytes = 0;
    images.forEach(img => {
      totalBytes += img.fileSize ? img.fileSize : getDeterministicSize(img.url, img.id);
    });

    const limitBytes = 100 * 1024 * 1024;
    const remainingBytes = Math.max(0, limitBytes - totalBytes);
    const percentage = Math.min(100, (totalBytes / limitBytes) * 100);

    return { count, totalBytes, limitBytes, remainingBytes, percentage };
  };

  const handleMediaConsoleUploadSubmit = async (base64Data: string, originalName: string, targetFolder: string, capturedAt?: string) => {
    try {
      setIsUploading(true);
      const folderName = targetFolder === 'All Assets' ? 'web-1-sample-content' : targetFolder;
      const token = sessionStorage.getItem('csrlmpToken');
      const response = await fetch('/api/upload', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        credentials: 'include',
        body: JSON.stringify({
          image: base64Data,
          folder: folderName,
          name: originalName.split('.')[0] || `img_${generateRawUuid().split('-')[0]}`
        })
      });
      const result = await response.json();
      if (response.ok && result.success && result.url) {
        const cleanName = originalName.split('.')[0] || `Image_${generateRawUuid().split('-')[0]}`;
        let fileSizeInBytes: number | undefined = undefined;
        try {
          const base64Length = base64Data.length - (base64Data.indexOf(',') + 1);
          fileSizeInBytes = Math.ceil(base64Length * 0.75);
        } catch (err) {}

        const newUploadedImg: UploadedImage = {
          id: generateMediaId(),
          name: { en: cleanName, si: '', ta: '' },
          url: result.url,
          public_id: result.public_id,
          uploadedAt: new Date().toISOString(),
          folder: folderName,
          capturedAt,
          fileSize: fileSizeInBytes
        };

        const updatedConfig = { ...db.config };
        if (!updatedConfig.uploadedImages) updatedConfig.uploadedImages = [];
        updatedConfig.uploadedImages.push(newUploadedImg);

        onSaveDb({ ...db, config: updatedConfig });
        triggerStatus(t('cld_upload_success'), 'success');
      } else {
        triggerStatus(`${t('cld_upload_failed_prefix')} ${result.message || result.error || t('cld_remote_rejected')}`, 'error');
      }
    } catch (err: any) {
      triggerStatus(`${t('cld_server_err_prefix')} ${err.message}`, 'error');
    } finally {
      setIsUploading(false);
    }
  };

  const handleSaveImageMetadata = () => {
    if (!editingImage) return;
    const newNameEn = typeof editingImage.name === 'string' ? editingImage.name : editingImage.name?.en || '';
    const newNameSi = typeof editingImage.name === 'string' ? '' : editingImage.name?.si || '';
    const newNameTa = typeof editingImage.name === 'string' ? '' : editingImage.name?.ta || '';

    if (
      (newNameEn && isImageNameDuplicate(newNameEn, editingImage.id)) ||
      (newNameSi && isImageNameDuplicate(newNameSi, editingImage.id)) ||
      (newNameTa && isImageNameDuplicate(newNameTa, editingImage.id))
    ) {
      triggerStatus(t('image_already_exists') || t('cld_image_exists_err'), 'error');
      return;
    }

    const updatedImages = (db.config.uploadedImages || []).map(img => {
      if (img.id === editingImage.id) {
        return { ...img, name: editingImage.name, folder: editingImage.folder };
      }
      return img;
    });

    onSaveDb({ ...db, config: { ...db.config, uploadedImages: updatedImages } });
    setEditingImage(null);
    triggerStatus(t('cld_metadata_saved'), 'success');
  };

  const handleDeleteUploadedImage = async (img: UploadedImage) => {
    if (!window.confirm(t('confirm_delete'))) return;
    try {
      if (img.public_id) {
        const token = sessionStorage.getItem('csrlmpToken');
        const res = await fetch('/api/cloudinary/delete', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {})
          },
          credentials: 'include',
          body: JSON.stringify({ public_id: img.public_id, url: img.url })
        });
        const result = await res.json();
        if (!res.ok || !result.success) {
          triggerStatus(`${t('cld_delete_failed_prefix')} ${result.message || result.error || t('cld_server_err_short')}`, 'error');
          return;
        }
      }
      const updatedImages = (db.config.uploadedImages || []).filter(i => i.id !== img.id);
      onSaveDb({ ...db, config: { ...db.config, uploadedImages: updatedImages } });
      triggerStatus(t('cld_asset_deleted'), 'success');
    } catch (err: any) {
      triggerStatus(`${t('cld_delete_failed_prefix')} ${err.message}`, 'error');
    }
  };

  return {
    activeMediaConsoleSubTab, setActiveMediaConsoleSubTab,
    activeMediaFolder, setActiveMediaFolder,
    showCreateFolderModal, setShowCreateFolderModal,
    newFolderName, setNewFolderName,
    editingImage, setEditingImage,
    imageSortBy, setImageSortBy,
    imageFilterStatus, setImageFilterStatus,
    isTranslatingImageName, setIsTranslatingImageName,
    imageSearchQuery, setImageSearchQuery,
    unsplashPage, setUnsplashPage,
    unsplashPageSize,
    expandedUnsplashId, setExpandedUnsplashId,
    unsplashSearchQuery, setUnsplashSearchQuery,
    unsplashFilterCategory, setUnsplashFilterCategory,
    isAdminCameraEnabled: adminCameraSettingEnabled,
    toggleAdminCamera,
    mediaCameraActive, setMediaCameraActive,
    mediaCameraStreamActive,
    capturedImageBase64, setCapturedImageBase64,
    capturedNameInput, setCapturedNameInput,
    mediaVideoRef, mediaCanvasRef,
    isUploading, setIsUploading,
    startMediaCamera, activateMediaCameraStream, stopMediaCamera, captureMediaPhoto,
    isImageNameDuplicate, getMediaStorageStats,
    handleMediaConsoleUploadSubmit, handleSaveImageMetadata,
    handleDeleteUploadedImage
  };
}
