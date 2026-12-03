import { getCloudinaryConfig, createCloudinaryFolderRest } from '../services/cloudinaryService';

export async function handleCloudinaryConfigRoute(_req: any, res: any) {
  const cfg = getCloudinaryConfig();
  return res.json({
    configured: cfg.configured,
    cloudName: cfg.config?.cloudName || process.env.CLOUDINARY_CLOUD_NAME || null,
    apiKeySet: !!process.env.CLOUDINARY_API_KEY
  });
}

export async function handleCloudinaryCreateFolderRoute(req: any, res: any) {
  const cfg = getCloudinaryConfig();
  if (!cfg.configured || !cfg.config) {
    return res.status(503).json({
      error: 'CLOUDINARY_CREDENTIALS_MISSING',
      message: cfg.reason || 'Cloudinary credentials not configured'
    });
  }

  try {
    const { folderName } = req.body || {};
    if (!folderName || typeof folderName !== 'string') {
      return res.status(400).json({ error: 'Folder name is required' });
    }

    const cleanFolder = folderName.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '-');
    const result = await createCloudinaryFolderRest(cleanFolder, cfg.config);

    return res.json({
      success: true,
      folder: cleanFolder,
      result
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || 'Failed to create remote folder' });
  }
}
