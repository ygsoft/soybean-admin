<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import type { FormInst, FormItemRule, FormRules } from 'naive-ui';
import { fetchChangePassword, fetchGetProfile, fetchUpdateAvatar, fetchUpdateProfile } from '@/service/api';
import { $t } from '@/locales';
import { useAuthStore } from '@/store/modules/auth';

defineOptions({ name: 'UserCenter' });

const router = useRouter();
const route = useRoute();
const authStore = useAuthStore();

const tab = ref<'profile' | 'password'>(
  route.query.tab === 'password' || authStore.userInfo.pwdReset ? 'password' : 'profile'
);
const profile = ref<Api.Profile.Profile | null>(null);

// ---------------- 基本资料 ----------------
const profileForm = ref<FormInst | null>(null);
const profileModel = reactive<Api.Profile.ProfileEdit>({
  nickName: '',
  userGender: null,
  userPhone: '',
  userEmail: ''
});
const profileSaving = ref(false);

const profileRules = computed<FormRules>(() => ({
  nickName: [{ max: 64, message: $t('page.userCenter.ruleNickName'), trigger: 'blur' }],
  userPhone: [{ pattern: /^$|^1[3-9]\d{9}$/, message: $t('page.userCenter.rulePhone'), trigger: 'blur' }],
  userEmail: [{ type: 'email', message: $t('page.userCenter.ruleEmail'), trigger: 'blur' }]
}));

async function load() {
  const { data, error } = await fetchGetProfile();
  if (error) return;
  profile.value = data;
  Object.assign(profileModel, {
    nickName: data.nickName ?? '',
    userGender: data.userGender,
    userPhone: data.userPhone ?? '',
    userEmail: data.userEmail ?? ''
  });
}

async function saveProfile() {
  try {
    await profileForm.value?.validate();
  } catch {
    return;
  }
  profileSaving.value = true;
  const { error } = await fetchUpdateProfile(profileModel);
  profileSaving.value = false;
  if (!error) {
    window.$message?.success($t('common.updateSuccess'));
    await authStore.reloadUserInfo();
    load();
  }
}

// ---------------- 头像 ----------------
const fileInput = ref<HTMLInputElement | null>(null);
const avatarSaving = ref(false);
const AVATAR_SIZE = 200;

/** 居中裁成正方形、缩放到 200x200，转成 jpeg base64（一般 10~30KB） */
function compressAvatar(file: File) {
  return new Promise<string>((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.addEventListener(
      'load',
      () => {
        const side = Math.min(img.width, img.height);
        const canvas = document.createElement('canvas');
        canvas.width = AVATAR_SIZE;
        canvas.height = AVATAR_SIZE;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('canvas not supported'));
          return;
        }
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, AVATAR_SIZE, AVATAR_SIZE);
        ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, AVATAR_SIZE, AVATAR_SIZE);
        URL.revokeObjectURL(url);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      },
      { once: true }
    );
    img.addEventListener(
      'error',
      () => {
        URL.revokeObjectURL(url);
        reject(new Error('invalid image'));
      },
      { once: true }
    );
    img.src = url;
  });
}

async function saveAvatar(avatar: string | null) {
  avatarSaving.value = true;
  const { error } = await fetchUpdateAvatar(avatar);
  avatarSaving.value = false;
  if (!error) {
    window.$message?.success($t('common.updateSuccess'));
    await authStore.reloadUserInfo();
    load();
  }
}

async function onFileChange(e: Event) {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  if (!file.type.startsWith('image/')) {
    window.$message?.error($t('page.userCenter.avatarTypeError'));
    return;
  }
  if (file.size > 10 * 1024 * 1024) {
    window.$message?.error($t('page.userCenter.avatarTooLarge'));
    return;
  }
  try {
    await saveAvatar(await compressAvatar(file));
  } catch {
    window.$message?.error($t('page.userCenter.avatarTypeError'));
  }
}

// ---------------- 修改密码 ----------------
const pwdForm = ref<FormInst | null>(null);
const pwdModel = reactive({ oldPassword: '', newPassword: '', confirmPassword: '' });
const pwdSaving = ref(false);

const pwdRules = computed<FormRules>(() => ({
  oldPassword: [{ required: true, message: $t('page.userCenter.formOldPassword'), trigger: 'blur' }],
  newPassword: [
    { required: true, message: $t('page.userCenter.formNewPassword'), trigger: 'blur' },
    { min: 6, max: 64, message: $t('page.userCenter.rulePassword'), trigger: 'blur' }
  ],
  confirmPassword: [
    { required: true, message: $t('page.userCenter.formConfirmPassword'), trigger: 'blur' },
    {
      trigger: ['blur', 'input'],
      validator: (_rule: FormItemRule, value: string) =>
        value === pwdModel.newPassword || new Error($t('page.userCenter.ruleConfirm'))
    }
  ]
}));

async function changePassword() {
  try {
    await pwdForm.value?.validate();
  } catch {
    return;
  }
  pwdSaving.value = true;
  const { data, error } = await fetchChangePassword(pwdModel.oldPassword, pwdModel.newPassword);
  pwdSaving.value = false;
  if (!error && data) {
    authStore.updateToken(data);
    Object.assign(pwdModel, { oldPassword: '', newPassword: '', confirmPassword: '' });
    pwdForm.value?.restoreValidation();
    window.$message?.success($t('page.userCenter.passwordChanged'));
    // 强制改密码的情况：改完刷新用户信息，回到首页
    if (authStore.userInfo.pwdReset) {
      await authStore.reloadUserInfo();
      router.push('/');
    }
  }
}

onMounted(load);
</script>

<template>
  <div class="flex gap-16px lt-md:flex-col">
    <NCard :bordered="false" size="small" class="card-wrapper w-320px shrink-0 lt-md:w-full">
      <div class="flex-col-center gap-12px py-12px">
        <NAvatar v-if="profile?.avatar" :src="profile.avatar" round :size="96" />
        <div v-else class="size-96px flex-center rounded-full bg-primary/10">
          <icon-ph-user-circle class="text-72px text-primary" />
        </div>
        <NSpace :size="8">
          <NButton size="small" type="primary" ghost :loading="avatarSaving" @click="fileInput?.click()">
            {{ $t('page.userCenter.changeAvatar') }}
          </NButton>
          <NButton v-if="profile?.avatar" size="small" :loading="avatarSaving" @click="saveAvatar(null)">
            {{ $t('page.userCenter.removeAvatar') }}
          </NButton>
        </NSpace>
        <input ref="fileInput" type="file" accept="image/*" class="hidden" @change="onFileChange" />
        <div class="text-18px font-600">{{ profile?.nickName || profile?.userName }}</div>
      </div>
      <NDescriptions :column="1" label-placement="left" size="small" class="mt-8px">
        <NDescriptionsItem :label="$t('page.userCenter.userName')">{{ profile?.userName }}</NDescriptionsItem>
        <NDescriptionsItem :label="$t('page.userCenter.dept')">{{ profile?.deptName ?? '-' }}</NDescriptionsItem>
        <NDescriptionsItem :label="$t('page.userCenter.posts')">
          {{ profile?.postNames?.length ? profile.postNames.join('、') : '-' }}
        </NDescriptionsItem>
        <NDescriptionsItem :label="$t('page.userCenter.roles')">
          <NSpace :size="4">
            <NTag v-for="r in profile?.roleNames ?? []" :key="r" size="small" type="info">{{ r }}</NTag>
          </NSpace>
        </NDescriptionsItem>
        <NDescriptionsItem :label="$t('page.userCenter.createTime')">{{ profile?.createTime }}</NDescriptionsItem>
      </NDescriptions>
      <NButton block class="mt-16px" @click="router.push('/message')">
        <template #icon>
          <icon-mdi-bell-outline />
        </template>
        {{ $t('page.userCenter.myMessages') }}
      </NButton>
    </NCard>

    <NCard :bordered="false" size="small" class="card-wrapper min-w-0 flex-1">
      <NAlert
        v-if="authStore.userInfo.pwdReset"
        type="warning"
        :title="$t('page.userCenter.pwdResetTitle')"
        class="mb-12px"
      >
        {{ $t('page.userCenter.pwdResetTip') }}
      </NAlert>
      <NTabs v-model:value="tab" type="line" animated>
        <NTabPane name="profile" :tab="$t('page.userCenter.tabProfile')">
          <NForm
            ref="profileForm"
            :model="profileModel"
            :rules="profileRules"
            label-placement="left"
            :label-width="80"
            class="max-w-480px pt-12px"
          >
            <NFormItem :label="$t('page.userCenter.nickName')" path="nickName">
              <NInput v-model:value="profileModel.nickName" maxlength="64" />
            </NFormItem>
            <NFormItem :label="$t('page.userCenter.gender')" path="userGender">
              <DictSelect v-model:value="profileModel.userGender" dict="user_gender" mode="radio" />
            </NFormItem>
            <NFormItem :label="$t('page.userCenter.phone')" path="userPhone">
              <NInput v-model:value="profileModel.userPhone" maxlength="11" />
            </NFormItem>
            <NFormItem :label="$t('page.userCenter.email')" path="userEmail">
              <NInput v-model:value="profileModel.userEmail" maxlength="128" />
            </NFormItem>
            <NFormItem :show-label="false">
              <NButton type="primary" :loading="profileSaving" class="ml-80px" @click="saveProfile">
                {{ $t('common.confirm') }}
              </NButton>
            </NFormItem>
          </NForm>
        </NTabPane>
        <NTabPane name="password" :tab="$t('page.userCenter.tabPassword')">
          <NForm
            ref="pwdForm"
            :model="pwdModel"
            :rules="pwdRules"
            label-placement="left"
            :label-width="100"
            class="max-w-480px pt-12px"
          >
            <NFormItem :label="$t('page.userCenter.oldPassword')" path="oldPassword">
              <NInput v-model:value="pwdModel.oldPassword" type="password" show-password-on="click" />
            </NFormItem>
            <NFormItem :label="$t('page.userCenter.newPassword')" path="newPassword">
              <NInput v-model:value="pwdModel.newPassword" type="password" show-password-on="click" />
            </NFormItem>
            <NFormItem :label="$t('page.userCenter.confirmPassword')" path="confirmPassword">
              <NInput v-model:value="pwdModel.confirmPassword" type="password" show-password-on="click" />
            </NFormItem>
            <NFormItem :show-label="false">
              <div class="ml-100px">
                <NButton type="primary" :loading="pwdSaving" @click="changePassword">
                  {{ $t('common.confirm') }}
                </NButton>
                <div class="mt-8px text-12px text-#999">{{ $t('page.userCenter.passwordTip') }}</div>
              </div>
            </NFormItem>
          </NForm>
        </NTabPane>
      </NTabs>
    </NCard>
  </div>
</template>

<style scoped></style>
