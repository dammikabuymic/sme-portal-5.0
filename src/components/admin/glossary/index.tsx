import React from 'react';
import { GlossaryTabProps } from './types';
import { useGlossaryState } from './useGlossaryState';
import { GlossaryHeader } from './components/GlossaryHeader';
import { DictionarySection } from './components/DictionarySection';
import { BotanicalSection } from './components/BotanicalSection';
import { OverridesSection } from './components/OverridesSection';
import { HitlCacheSection } from './components/HitlCacheSection';
import { CrawlerSection } from './components/CrawlerSection';
import { CtsSection } from './components/CtsSection';

export default function GlossaryTab(props: GlossaryTabProps) {
  const state = useGlossaryState(props);

  const overrideCount = Array.isArray(props.db.translationGlossary) ? props.db.translationGlossary.length : 0;
  const industryCount = Array.isArray(props.db.glossary) ? props.db.glossary.length : 0;
  const dictCount = Object.keys((props.db.config as any)?.dictionary || {}).length;
  const cacheCount = state.translationCacheLogs.length;

  return (
    <div className="space-y-6 pb-12">
      <GlossaryHeader
        glossarySubTab={state.glossarySubTab}
        setGlossarySubTab={state.setGlossarySubTab}
        ctsOnline={state.ctsOnline}
        counts={{
          overrides: overrideCount,
          botanical: industryCount,
          dictionary_db: dictCount,
          hitl: cacheCount
        }}
        t={props.t}
      />

      {state.glossarySubTab === 'overrides' && (
        <OverridesSection
          db={props.db}
          isBusy={state.isBusy}
          isTranslating={state.isTranslating}
          onSaveOverride={state.saveTermOverride}
          onDeleteOverride={state.deleteTermOverride}
          onTestTranslation={state.testTranslationPipeline}
          renderLocal={props.renderLocal}
          t={props.t}
        />
      )}

      {state.glossarySubTab === 'botanical' && (
        <BotanicalSection
          db={props.db}
          isBusy={state.isBusy}
          onSaveIndustryGlossary={state.saveIndustryGlossary}
          t={props.t}
          renderLocal={props.renderLocal}
        />
      )}

      {state.glossarySubTab === 'dictionary_db' && (
        <DictionarySection
          db={props.db}
          isBusy={state.isBusy}
          dictSearchQuery={state.dictSearchQuery}
          setDictSearchQuery={state.setDictSearchQuery}
          onSaveDictionary={state.saveDictionaryEntry}
          t={props.t}
        />
      )}

      {state.glossarySubTab === 'hitl' && (
        <HitlCacheSection
          logs={state.translationCacheLogs}
          isBusy={state.isBusy}
          onUpdateCache={state.updateCacheEntry}
          onDeleteCache={state.deleteCacheEntry}
          onPromoteToGlossary={state.saveTermOverride}
          onRefresh={state.fetchTranslationCache}
          t={props.t}
        />
      )}

      {state.glossarySubTab === 'crawler' && (
        <CrawlerSection
          db={props.db}
          isTranslating={state.isTranslating}
          onRunCatalogCrawl={state.runCatalogCrawl}
          onRunCmsCrawl={state.runCmsCrawl}
          t={props.t}
        />
      )}

      {state.glossarySubTab === 'cts' && (
        <CtsSection
          db={props.db}
          ctsOnline={state.ctsOnline}
          isSyncing={state.isSyncingCts}
          onCheckHealth={state.checkCtsHealth}
          onSyncNow={state.triggerCtsSync}
          t={props.t}
        />
      )}
    </div>
  );
}

