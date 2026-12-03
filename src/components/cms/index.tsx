import React from 'react';
import { CmsTabProps } from './types';
import { useCmsState } from './useCmsState';
import { CmsHeader } from './components/CmsHeader';
import { CmsHeaderSection } from './components/CmsHeaderSection';
import { CmsHomeSection } from './components/CmsHomeSection';
import { CmsShopSection } from './components/CmsShopSection';
import { CmsAboutSection } from './components/CmsAboutSection';
import { CmsContactSection } from './components/CmsContactSection';
import { CmsFooterSection } from './components/CmsFooterSection';
import { CmsImagesSection } from './components/CmsImagesSection';
import { CmsSectionsManager } from './components/CmsSectionsManager';
import { CmsPreloaderSection } from './components/CmsPreloaderSection';

export default function CmsTab(props: CmsTabProps) {
  const state = useCmsState(props);

  return (
    <div className="space-y-6 pb-12 max-w-full overflow-x-clip">
      <CmsHeader
        cmsTab={state.cmsTab}
        setCmsTab={state.setCmsTab}
        isTranslatingAll={state.isTranslatingAll}
        onTranslateAll={state.translateAllCmsFields}
        onViewStorefront={props.onViewStorefront}
        t={props.t}
      />

      {state.cmsTab === 'sections' && (
        <CmsSectionsManager
          db={props.db}
          onSaveDb={props.onSaveDb}
          triggerStatus={props.triggerStatus}
        />
      )}

      {state.cmsTab === 'header' && (
        <CmsHeaderSection
          db={props.db}
          onSaveDb={props.onSaveDb}
          getLocalVal={props.getLocalVal}
          cmsExpandOtherLangs={props.cmsExpandOtherLangs}
          onTranslateField={state.translateField}
          translatingFields={state.translatingFields}
        />
      )}

      {state.cmsTab === 'preloader' && (
        <CmsPreloaderSection
          db={props.db}
          onSaveDb={props.onSaveDb}
          triggerStatus={props.triggerStatus}
          cmsExpandOtherLangs={props.cmsExpandOtherLangs}
          activeLanguage={props.activeLanguage}
          t={props.t}
        />
      )}

      {state.cmsTab === 'home' && (
        <CmsHomeSection
          db={props.db}
          onSaveDb={props.onSaveDb}
          cmsExpandOtherLangs={props.cmsExpandOtherLangs}
          onTranslateField={state.translateField}
          translatingFields={state.translatingFields}
        />
      )}

      {state.cmsTab === 'shop' && (
        <CmsShopSection db={props.db} onSaveDb={props.onSaveDb} />
      )}

      {state.cmsTab === 'about' && (
        <CmsAboutSection
          db={props.db}
          onSaveDb={props.onSaveDb}
          onTranslateField={state.translateField}
          translatingFields={state.translatingFields}
        />
      )}

      {state.cmsTab === 'contact' && (
        <CmsContactSection db={props.db} onSaveDb={props.onSaveDb} />
      )}

      {state.cmsTab === 'footer' && (
        <CmsFooterSection 
          db={props.db} 
          onSaveDb={props.onSaveDb} 
          triggerStatus={props.triggerStatus}
          activeLanguage={props.activeLanguage}
        />
      )}

      {state.cmsTab === 'images' && (
        <CmsImagesSection
          db={props.db}
          imageCategoryFilter={state.imageCategoryFilter}
          setImageCategoryFilter={state.setImageCategoryFilter}
          imageSearch={state.imageSearch}
          setImageSearch={state.setImageSearch}
          triggerStatus={props.triggerStatus}
        />
      )}
    </div>
  );
}
