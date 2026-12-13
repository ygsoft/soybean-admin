<script setup lang="ts">
import { computed } from 'vue';
import { storeToRefs } from 'pinia';
import { $t } from '@/locales';
import { useThemeStore } from '@/store/modules/theme';
import SettingItem from '../../../components/setting-item.vue';

defineOptions({
  name: 'ThemeColor'
});

const themeStore = useThemeStore();

// 用 storeToRefs 取出来再在模板里用：新版 tsgo 类型检查在模板里直接访问 themeStore.xxx 时会推断错类型
const { recommendColor, isInfoFollowPrimary, themeColors } = storeToRefs(themeStore);

const colorKeys = computed(() => Object.keys(themeColors.value) as App.Theme.ThemeColorKey[]);

function colorLabel(key: App.Theme.ThemeColorKey) {
  return $t(`theme.appearance.themeColor.${key}` as App.I18n.I18nKey);
}

function handleUpdateColor(color: string, key: App.Theme.ThemeColorKey) {
  themeStore.updateThemeColors(key, color);
}

const swatches: string[] = [
  '#3b82f6',
  '#6366f1',
  '#8b5cf6',
  '#a855f7',
  '#0ea5e9',
  '#06b6d4',
  '#f43f5e',
  '#ef4444',
  '#ec4899',
  '#d946ef',
  '#f97316',
  '#f59e0b',
  '#eab308',
  '#84cc16',
  '#22c55e',
  '#10b981'
];
</script>

<template>
  <NDivider>{{ $t('theme.appearance.themeColor.title') }}</NDivider>
  <div class="flex-col-stretch gap-12px">
    <SettingItem key="recommend-color" :label="$t('theme.appearance.recommendColor')">
      <template #suffix>
        <IconTooltip>
          <p>
            <span class="pr-12px">{{ $t('theme.appearance.recommendColorDesc') }}</span>
            <br />
            <NButton
              text
              tag="a"
              href="https://uicolors.app/create"
              target="_blank"
              rel="noopener noreferrer"
              class="text-gray"
            >
              https://uicolors.app/create
            </NButton>
          </p>
        </IconTooltip>
      </template>
      <NSwitch v-model:value="recommendColor" />
    </SettingItem>

    <SettingItem v-for="key in colorKeys" :key="key" :label="colorLabel(key)">
      <template v-if="key === 'info'" #suffix>
        <NCheckbox v-model:checked="isInfoFollowPrimary">
          {{ $t('theme.appearance.themeColor.followPrimary') }}
        </NCheckbox>
      </template>
      <div class="w-90px">
        <NColorPicker
          :value="themeColors[key]"
          :disabled="key === 'info' && isInfoFollowPrimary"
          :show-alpha="false"
          :swatches="swatches"
          @update:value="handleUpdateColor($event, key)"
        />
      </div>
    </SettingItem>
  </div>
</template>

<style scoped></style>
