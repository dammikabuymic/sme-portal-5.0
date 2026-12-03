import { TranslationApi } from './TranslationApi';
import { SystemConfig } from './SystemConfig';
import { generateQueueId } from '../utils/idGenerator';

export interface QueuedSubmission {
  id: string;
  text: string;
  translatedText: string;
  fromLang: string;
  toLang: string;
  source: string;
  confidence: number;
  retries: number;
  createdAt: string;
}

export class TranslationQueue {
  /**
   * Add translation suggestion to submission queue
   */
  public static queueSubmission(
    text: string,
    translatedText: string,
    fromLang: string,
    toLang: string,
    source: string,
    confidence: number,
    db: any
  ): void {
    if (!db.translationQueue) {
      db.translationQueue = [];
    }

    const item: QueuedSubmission = {
      id: generateQueueId(),
      text,
      translatedText,
      fromLang,
      toLang,
      source,
      confidence,
      retries: 0,
      createdAt: new Date().toISOString(),
    };

    db.translationQueue.push(item);
    console.log(`[Translation Queue] Queued submission for: "${text.substring(0, 20)}..."`);
  }

  /**
   * Process all queued submissions (Background Job)
   */
  public static async processQueue(db: any, saveDbCallback: () => void): Promise<void> {
    if (!db.translationQueue || db.translationQueue.length === 0) {
      return;
    }

    console.log(`[Translation Queue] Processing ${db.translationQueue.length} queued submissions...`);
    const remaining: QueuedSubmission[] = [];
    const maxRetries = SystemConfig.getNumber(db, 'CTS_RETRY_COUNT', 2);

    for (const item of db.translationQueue) {
      try {
        const success = await TranslationApi.submitTranslation(
          item.text,
          item.translatedText,
          item.fromLang,
          item.toLang,
          item.source,
          item.confidence,
          db
        );

        if (success) {
          console.log(`[Translation Queue] Successfully submitted: "${item.text.substring(0, 20)}..."`);
        } else {
          item.retries += 1;
          if (item.retries <= maxRetries) {
            remaining.push(item);
            console.log(`[Translation Queue] Queued submission deferred for retry (${item.retries}/${maxRetries}): "${item.text.substring(0, 20)}..."`);
          } else {
            console.log(`[Translation Queue] Queued submission archived after max retries: "${item.text.substring(0, 20)}..."`);
          }
        }
      } catch {
        item.retries += 1;
        if (item.retries <= maxRetries) {
          remaining.push(item);
        }
      }
    }

    db.translationQueue = remaining;
    saveDbCallback();
  }
}
