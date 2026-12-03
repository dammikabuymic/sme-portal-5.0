import React from 'react';
import { ConfigurationTab as ConfigurationTabModular } from './configuration';
import { ConfigurationTabProps } from './configuration/types';

export type { ConfigurationTabProps };

export function ConfigurationTab(props: ConfigurationTabProps) {
  return <ConfigurationTabModular {...props} />;
}

export default ConfigurationTab;

