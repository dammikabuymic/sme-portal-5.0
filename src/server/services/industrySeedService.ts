import type {
  IndustrySeedTemplateRecord,
  IndustrySwitchPreview,
  IndustrySwitchOptions,
  IndustrySwitchResult
} from './industry-seed/industrySeedTypes';
import {
  getIndustryTemplate,
  listIndustryTemplates,
  getIndustrySwitchPreview,
  validateSampleBatch
} from './industry-seed/industryTemplateQueries';
import { executeIndustrySwitch } from './industry-seed/industrySwitchExecutor';
import {
  getReferencedProductIdsInOrders,
  purgeTestEphemeralFixtures,
  previewSampleCleanup,
  removeSampleData
} from './industry-seed/industrySampleCleanup';
import {
  restoreSampleData,
  sweepDuplicateOrOrphanedData,
  createRestorationRequest,
  listRestorationRequests,
  reviewRestorationRequest,
  getTrialEntitlement,
  getSampleDataStatus
} from './industry-seed/industryGovernanceService';

export type {
  IndustrySeedTemplateRecord,
  IndustrySwitchPreview,
  IndustrySwitchOptions,
  IndustrySwitchResult
};

export class IndustrySeedService {
  static getTemplate(industryId: string) {
    return getIndustryTemplate(industryId);
  }

  static listTemplates() {
    return listIndustryTemplates();
  }

  static getSwitchPreview(tenantId: string = 'default-tenant', targetIndustryId: string) {
    return getIndustrySwitchPreview(tenantId, targetIndustryId);
  }

  static executeSwitch(options: IndustrySwitchOptions) {
    return executeIndustrySwitch(options);
  }

  static validateSampleBatch(industryId: string, products: any[]) {
    return validateSampleBatch(industryId, products);
  }

  static getReferencedProductIdsInOrders(tenantId: string = 'default-tenant') {
    return getReferencedProductIdsInOrders(tenantId);
  }

  static purgeTestEphemeralFixtures() {
    return purgeTestEphemeralFixtures();
  }

  static previewSampleCleanup(tenantId: string = 'default-tenant') {
    return previewSampleCleanup(tenantId);
  }

  static removeSampleData(tenantId: string = 'default-tenant', options?: { authorizedBySuperAdmin?: boolean }) {
    return removeSampleData(tenantId, options);
  }

  static restoreSampleData(
    tenantId: string = 'default-tenant',
    targetIndustryId?: string,
    options?: { authorizedBySuperAdmin?: boolean }
  ) {
    return restoreSampleData(tenantId, targetIndustryId, options);
  }

  static sweepDuplicateOrOrphanedData(tenantId: string = 'default-tenant', options?: { authorizedBySuperAdmin?: boolean }) {
    return sweepDuplicateOrOrphanedData(tenantId, options);
  }

  static createRestorationRequest(params: {
    tenantId: string;
    industryId: string;
    requester: string;
    reason: string;
    installationIdentity?: string;
    authorizedBySuperAdmin?: boolean;
  }) {
    return createRestorationRequest(params);
  }

  static listRestorationRequests(tenantId?: string) {
    return listRestorationRequests(tenantId);
  }

  static reviewRestorationRequest(params: {
    requestId: string;
    approved: boolean;
    reviewer: string;
    comments?: string;
  }) {
    return reviewRestorationRequest(params);
  }

  static getTrialEntitlement(tenantId: string = 'default-tenant') {
    return getTrialEntitlement(tenantId);
  }

  static getSampleDataStatus(tenantId: string = 'default-tenant') {
    return getSampleDataStatus(tenantId);
  }
}
