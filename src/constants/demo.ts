import { $t } from '@/locales';

export const productCategoryRecord: Record<Api.Demo.ProductCategory, App.I18n.I18nKey> = {
  '1': 'page.demo.product.categoryDigital',
  '2': 'page.demo.product.categoryClothing',
  '3': 'page.demo.product.categoryFood'
};

export const productStatusRecord: Record<Api.Demo.ProductStatus, App.I18n.I18nKey> = {
  '1': 'page.demo.product.statusOn',
  '2': 'page.demo.product.statusOff'
};

/** record -> naive select options (label translated at call time, call it inside computed for i18n switch) */
export function toTranslatedOptions<T extends string>(record: Record<T, App.I18n.I18nKey>) {
  return (Object.keys(record) as T[]).map(value => ({ value, label: $t(record[value]) }));
}
