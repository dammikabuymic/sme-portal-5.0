import { LocalizedString } from '../../types';

export interface IndustryPolicyItem {
  id: string;
  title: LocalizedString;
  text: LocalizedString;
  icon: string;
}

export interface SectorCopyTuple {
  subBandHeadline: LocalizedString;
  subBandSubtext: LocalizedString;
  subBandCta: LocalizedString;
  newsletterTitle: LocalizedString;
  newsletterDesc: LocalizedString;
  contactHubTitle: LocalizedString;
  policies: [IndustryPolicyItem, IndustryPolicyItem, IndustryPolicyItem];
  glossaryTitle: LocalizedString;
  glossaryDesc: LocalizedString;
  slide1Title: LocalizedString;
  slide1Sub: LocalizedString;
  slide1Cta: LocalizedString;
  slide2Title: LocalizedString;
  slide2Sub: LocalizedString;
  slide2Cta: LocalizedString;
}
