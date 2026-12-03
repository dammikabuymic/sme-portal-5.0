export function getLoc(val: any, lang: 'en' | 'si' | 'ta' = 'en'): string {
  if (!val) return '';
  if (typeof val === 'string') return lang === 'en' ? val : '';
  return val[lang] || '';
}

export function setLoc(current: any, newText: string, lang: 'en' | 'si' | 'ta' = 'en') {
  if (typeof current === 'string') {
    return {
      en: lang === 'en' ? newText : current,
      si: lang === 'si' ? newText : '',
      ta: lang === 'ta' ? newText : ''
    };
  }
  return {
    en: current?.en || '',
    si: current?.si || '',
    ta: current?.ta || '',
    [lang]: newText
  };
}
