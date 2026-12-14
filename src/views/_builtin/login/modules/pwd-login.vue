<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { fetchGetCaptcha } from '@/service/api';
import { $t } from '@/locales';
import { useAuthStore } from '@/store/modules/auth';
import { useFormRules, useNaiveForm } from '@/hooks/common/form';

defineOptions({
  name: 'PwdLogin'
});

const authStore = useAuthStore();
const { formRef, validate } = useNaiveForm();

interface FormModel {
  userName: string;
  password: string;
}

const isDev = import.meta.env.DEV;

const model: FormModel = reactive({
  userName: isDev ? 'Super' : '',
  password: isDev ? '123456' : ''
});

const rules = computed<Record<keyof FormModel, App.Global.FormRule[]>>(() => {
  // inside computed to make locale reactive, if not apply i18n, you can define it without computed
  const { formRules } = useFormRules();

  return {
    userName: formRules.userName,
    password: formRules.pwd
  };
});

// ---------------- 图形验证码（系统参数 sys.login.captchaEnabled 控制） ----------------
const captcha = ref<Api.Auth.Captcha>({ enabled: false, captchaId: null, image: null });
const captchaCode = ref('');

async function refreshCaptcha() {
  captchaCode.value = '';
  const { data, error } = await fetchGetCaptcha();
  if (!error) captcha.value = data;
}

function captchaInput(): Api.Auth.CaptchaInput | undefined {
  return captcha.value.enabled ? { captchaId: captcha.value.captchaId, captchaCode: captchaCode.value } : undefined;
}

async function doLogin(userName: string, password: string) {
  if (captcha.value.enabled && !captchaCode.value.trim()) {
    window.$message?.warning($t('page.login.pwdLogin.captchaPlaceholder'));
    return;
  }
  const ok = await authStore.login(userName, password, true, captchaInput());
  // 验证码只能用一次，失败后换一张
  if (!ok && captcha.value.enabled) refreshCaptcha();
}

async function handleSubmit() {
  await validate();
  await doLogin(model.userName, model.password);
}

onMounted(refreshCaptcha);

type AccountKey = 'super' | 'admin' | 'user';

interface Account {
  key: AccountKey;
  label: string;
  userName: string;
  password: string;
}

const accounts = computed<Account[]>(() => [
  {
    key: 'super',
    label: $t('page.login.pwdLogin.superAdmin'),
    userName: 'Super',
    password: '123456'
  },
  {
    key: 'admin',
    label: $t('page.login.pwdLogin.admin'),
    userName: 'Admin',
    password: '123456'
  },
  {
    key: 'user',
    label: $t('page.login.pwdLogin.user'),
    userName: 'User',
    password: '123456'
  }
]);

async function handleAccountLogin(account: Account) {
  await doLogin(account.userName, account.password);
}
</script>

<template>
  <NForm ref="formRef" :model="model" :rules="rules" size="large" :show-label="false" @keyup.enter="handleSubmit">
    <NFormItem path="userName">
      <NInput v-model:value="model.userName" :placeholder="$t('page.login.common.userNamePlaceholder')" />
    </NFormItem>
    <NFormItem path="password">
      <NInput
        v-model:value="model.password"
        type="password"
        show-password-on="click"
        :placeholder="$t('page.login.common.passwordPlaceholder')"
      />
    </NFormItem>
    <NFormItem v-if="captcha.enabled">
      <div class="w-full flex gap-12px">
        <NInput
          v-model:value="captchaCode"
          maxlength="6"
          class="flex-1"
          :placeholder="$t('page.login.pwdLogin.captchaPlaceholder')"
        />
        <img
          v-if="captcha.image"
          :src="captcha.image"
          :title="$t('page.login.pwdLogin.captchaRefresh')"
          class="h-40px w-120px shrink-0 cursor-pointer rounded"
          @click="refreshCaptcha"
        />
      </div>
    </NFormItem>
    <NSpace vertical :size="24">
      <NButton type="primary" size="large" round block :loading="authStore.loginLoading" @click="handleSubmit">
        {{ $t('common.confirm') }}
      </NButton>
      <!-- 快捷账号只在开发环境显示 -->
      <NDivider v-if="isDev" class="text-14px text-#666 !m-0">
        {{ $t('page.login.pwdLogin.otherAccountLogin') }}
      </NDivider>
      <div v-if="isDev" class="flex-center gap-12px">
        <NButton v-for="item in accounts" :key="item.key" type="primary" @click="handleAccountLogin(item)">
          {{ item.label }}
        </NButton>
      </div>
    </NSpace>
  </NForm>
</template>

<style scoped></style>
