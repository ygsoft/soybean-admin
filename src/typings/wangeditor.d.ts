/**
 * @wangeditor/editor-for-vue 的 package.json 里 exports 没有声明 types，
 * TypeScript（moduleResolution: bundler）因此找不到它自带的类型，这里补一份最小声明。
 */
declare module '@wangeditor/editor-for-vue' {
  import type { DefineComponent } from 'vue';
  import type { IDomEditor, IEditorConfig, IToolbarConfig } from '@wangeditor/editor';

  export const Editor: DefineComponent<{
    modelValue?: string;
    defaultConfig?: Partial<IEditorConfig>;
    mode?: 'default' | 'simple';
    defaultContent?: unknown[];
    defaultHtml?: string;
    onOnCreated?: (editor: IDomEditor) => void;
    onOnChange?: (editor: IDomEditor) => void;
    'onUpdate:modelValue'?: (value: string) => void;
  }>;

  export const Toolbar: DefineComponent<{
    editor?: IDomEditor;
    defaultConfig?: Partial<IToolbarConfig>;
    mode?: 'default' | 'simple';
  }>;
}
