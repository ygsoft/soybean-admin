<script setup lang="ts">
import { onBeforeUnmount, shallowRef } from 'vue';
import type { IDomEditor, IEditorConfig, IToolbarConfig } from '@wangeditor/editor';
import { Editor, Toolbar } from '@wangeditor/editor-for-vue';
import '@wangeditor/editor/dist/css/style.css';
import { $t } from '@/locales';

defineOptions({ name: 'RichEditor' });

interface Props {
  placeholder?: string;
  height?: number;
  /** 单张图片上限（字节），图片转成 base64 存进正文 */
  maxImageSize?: number;
}

const props = withDefaults(defineProps<Props>(), { placeholder: '', height: 360, maxImageSize: 500 * 1024 });

const html = defineModel<string>('value', { default: '' });

const editorRef = shallowRef<IDomEditor>();

const toolbarConfig: Partial<IToolbarConfig> = {
  // 视频不支持；全屏在抽屉里体验不好
  excludeKeys: ['group-video', 'fullScreen']
};

function readAsDataURL(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener('load', () => resolve(reader.result as string), { once: true });
    reader.addEventListener('error', () => reject(reader.error), { once: true });
    reader.readAsDataURL(file);
  });
}

const editorConfig: Partial<IEditorConfig> = {
  placeholder: props.placeholder,
  MENU_CONF: {
    uploadImage: {
      async customUpload(file: File, insertFn: (url: string, alt: string, href: string) => void) {
        if (file.size > props.maxImageSize) {
          window.$message?.error($t('page.notice.imageTooLarge', { name: file.name }));
          return;
        }
        insertFn(await readAsDataURL(file), file.name, '');
      }
    }
  }
};

function handleCreated(editor: IDomEditor) {
  editorRef.value = editor;
}

onBeforeUnmount(() => {
  editorRef.value?.destroy();
});
</script>

<template>
  <div class="w-full overflow-hidden border border-#e5e7eb rounded-6px dark:border-#3a3a3a">
    <Toolbar :editor="editorRef" :default-config="toolbarConfig" mode="default" class="border-b border-#e5e7eb" />
    <Editor
      v-model="html"
      :default-config="editorConfig"
      mode="default"
      :style="{ height: `${height}px`, overflowY: 'hidden' }"
      @on-created="handleCreated"
    />
  </div>
</template>

<style scoped></style>
