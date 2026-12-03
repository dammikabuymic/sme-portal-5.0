import { validateSecrets } from './secrets';
import { getCloudinaryConfig } from '../services/cloudinaryService';

export function validateEnvironmentConfig(): { valid: boolean; warnings: string[]; errors: string[]; missingKeys: string[] } {
  const result = validateSecrets();
  return {
    valid: result.valid,
    warnings: result.warnings,
    errors: result.errors,
    missingKeys: result.missingKeys
  };
}

export function configureCloudinary(): boolean {
  return getCloudinaryConfig().configured;
}
