import React from 'react';
import { CloudinaryTabProps } from './types';
import { useCloudinaryState } from './useCloudinaryState';
import { CloudinaryHeader } from './components/CloudinaryHeader';
import { CloudinaryFolders } from './components/CloudinaryFolders';
import { CloudinaryGrid } from './components/CloudinaryGrid';
import { UnsplashSection } from './components/UnsplashSection';
import { ExternalLinksSection } from './components/ExternalLinksSection';
import { CameraModal } from './components/CameraModal';
import { EditImageModal } from './components/EditImageModal';
import { CreateFolderModal } from './components/CreateFolderModal';

export default function CloudinaryTab(props: CloudinaryTabProps) {
  const state = useCloudinaryState(props);
  const mediaFolders = props.db.config.mediaFolders || ['web-1-sample-content', 'products', 'categories', 'banners', 'others'];
  const stats = state.getMediaStorageStats();

  const t = props.t;

  const handleCreateFolderSubmit = async () => {
    if (!state.newFolderName.trim()) {
      props.triggerStatus(t('cld_folder_empty_err'), 'error');
      return;
    }
    const cleanFolderName = state.newFolderName.trim().toLowerCase().replace(/[^a-z0-9-_]/g, '-');
    const currentFolders = props.db.config.mediaFolders || ['web-1-sample-content', 'products', 'categories', 'banners', 'others'];
    if (!currentFolders.includes(cleanFolderName)) {
      props.onSaveDb({
        ...props.db,
        config: { ...props.db.config, mediaFolders: [...currentFolders, cleanFolderName] }
      });
      props.triggerStatus(`${t('cld_folder_registered_prefix')} "${cleanFolderName}" ${t('cld_folder_registered_suffix')}`, 'success');
    }
    state.setNewFolderName('');
    state.setShowCreateFolderModal(false);
  };

  const handleUploadFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (state.isImageNameDuplicate(file.name.split('.')[0] || '')) {
      props.triggerStatus(t('cld_image_exists_err'), 'error');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      await state.handleMediaConsoleUploadSubmit(reader.result as string, file.name, state.activeMediaFolder);
    };
    reader.readAsDataURL(file);
  };

  const handleAddExternalLink = (url: string, name: string) => {
    state.handleMediaConsoleUploadSubmit(url, name, state.activeMediaFolder);
  };

  const handleImportUnsplash = (url: string, title: string) => {
    state.handleMediaConsoleUploadSubmit(url, title, state.activeMediaFolder);
  };

  return (
    <div className="space-y-6 pb-12">
      <CloudinaryHeader
        stats={stats}
        activeMediaConsoleSubTab={state.activeMediaConsoleSubTab}
        setActiveMediaConsoleSubTab={state.setActiveMediaConsoleSubTab}
        isAdminCameraEnabled={state.isAdminCameraEnabled}
        onToggleAdminCamera={state.toggleAdminCamera}
        onStartCamera={state.startMediaCamera}
        onUploadFile={handleUploadFile}
        isUploading={state.isUploading}
        t={t}
      />

      {state.activeMediaConsoleSubTab === 'cloudinary' && (
        <>
          <CloudinaryFolders
            mediaFolders={mediaFolders}
            activeMediaFolder={state.activeMediaFolder}
            setActiveMediaFolder={state.setActiveMediaFolder}
            onOpenCreateFolderModal={() => state.setShowCreateFolderModal(true)}
            totalAssetsCount={stats.count}
            t={t}
          />
          <CloudinaryGrid
            images={props.db.config.uploadedImages || []}
            activeMediaFolder={state.activeMediaFolder}
            imageSearchQuery={state.imageSearchQuery}
            setImageSearchQuery={state.setImageSearchQuery}
            imageFilterStatus={state.imageFilterStatus}
            setImageFilterStatus={state.setImageFilterStatus}
            imageSortBy={state.imageSortBy}
            setImageSortBy={state.setImageSortBy}
            onEditImage={state.setEditingImage}
            onDeleteImage={state.handleDeleteUploadedImage}
            triggerStatus={props.triggerStatus}
            renderLocal={props.renderLocal}
            t={t}
          />
        </>
      )}

      {state.activeMediaConsoleSubTab === 'unsplash' && (
        <UnsplashSection
          unsplashSearchQuery={state.unsplashSearchQuery}
          setUnsplashSearchQuery={state.setUnsplashSearchQuery}
          unsplashFilterCategory={state.unsplashFilterCategory}
          setUnsplashFilterCategory={state.setUnsplashFilterCategory}
          onImportUnsplash={handleImportUnsplash}
          triggerStatus={props.triggerStatus}
          renderLocal={props.renderLocal}
          t={t}
        />
      )}

      {state.activeMediaConsoleSubTab === 'external_links' && (
        <ExternalLinksSection onAddExternalLink={handleAddExternalLink} triggerStatus={props.triggerStatus} t={t} />
      )}

      <CameraModal
        mediaCameraActive={state.mediaCameraActive}
        mediaCameraStreamActive={state.mediaCameraStreamActive}
        capturedImageBase64={state.capturedImageBase64}
        capturedNameInput={state.capturedNameInput}
        setCapturedNameInput={state.setCapturedNameInput}
        mediaVideoRef={state.mediaVideoRef}
        mediaCanvasRef={state.mediaCanvasRef}
        onActivateStream={state.activateMediaCameraStream}
        onCapture={state.captureMediaPhoto}
        onRetake={() => state.setCapturedImageBase64(null)}
        onSaveCaptured={() => state.capturedImageBase64 && state.handleMediaConsoleUploadSubmit(state.capturedImageBase64, state.capturedNameInput, state.activeMediaFolder)}
        onClose={state.stopMediaCamera}
        isUploading={state.isUploading}
        t={t}
      />

      <EditImageModal
        editingImage={state.editingImage}
        setEditingImage={state.setEditingImage}
        mediaFolders={mediaFolders}
        onSave={state.handleSaveImageMetadata}
        onClose={() => state.setEditingImage(null)}
        renderLocal={props.renderLocal}
        t={t}
      />

      <CreateFolderModal
        showCreateFolderModal={state.showCreateFolderModal}
        newFolderName={state.newFolderName}
        setNewFolderName={state.setNewFolderName}
        onCreateFolder={handleCreateFolderSubmit}
        onClose={() => state.setShowCreateFolderModal(false)}
        t={t}
      />
    </div>
  );
}
