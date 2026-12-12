<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import type { FormInst, FormRules } from 'naive-ui';
import { productCategoryRecord, productStatusRecord, toTranslatedOptions } from '@/constants/demo';
import { fetchCreateProduct, fetchUpdateProduct } from '@/service/api';
import { $t } from '@/locales';

defineOptions({ name: 'ProductOperateDrawer' });

interface Props {
  /** the type of operation */
  operateType: NaiveUI.TableOperateType;
  /** the edit row data */
  rowData?: Api.Demo.Product | null;
}

const props = defineProps<Props>();

interface Emits {
  (e: 'submitted'): void;
}

const emit = defineEmits<Emits>();

const visible = defineModel<boolean>('visible', { default: false });

const formRef = ref<FormInst | null>(null);
const submitting = ref(false);

const title = computed(() =>
  props.operateType === 'add' ? $t('page.demo.product.addProduct') : $t('page.demo.product.editProduct')
);

const categoryOptions = computed(() => toTranslatedOptions(productCategoryRecord));
const statusOptions = computed(() => toTranslatedOptions(productStatusRecord));

function createDefaultModel(): Api.Demo.ProductEdit {
  return {
    productName: '',
    category: null,
    price: null,
    stock: 0,
    status: '1',
    remark: ''
  };
}

const model = ref<Api.Demo.ProductEdit>(createDefaultModel());

/** 前端校验与后端 @Valid 规则保持一致 */
const rules = computed<FormRules>(() => ({
  productName: [
    { required: true, message: $t('page.demo.product.formProductName'), trigger: 'blur' },
    { max: 100, message: $t('page.demo.product.ruleNameMax'), trigger: 'input' }
  ],
  category: [{ required: true, message: $t('page.demo.product.formCategory'), trigger: 'change' }],
  price: [{ required: true, type: 'number', message: $t('page.demo.product.formPrice'), trigger: ['blur', 'change'] }],
  stock: [{ required: true, type: 'number', message: $t('page.demo.product.formStock'), trigger: ['blur', 'change'] }],
  remark: [{ max: 500, message: $t('page.demo.product.ruleRemarkMax'), trigger: 'input' }]
}));

function handleInitModel() {
  model.value = createDefaultModel();

  if (props.operateType === 'edit' && props.rowData) {
    const { productName, category, price, stock, status, remark } = props.rowData;
    model.value = { productName, category, price, stock, status, remark: remark ?? '' };
  }
}

function closeDrawer() {
  visible.value = false;
}

async function handleSubmit() {
  try {
    await formRef.value?.validate();
  } catch {
    return;
  }

  submitting.value = true;
  const { error } =
    props.operateType === 'edit' && props.rowData
      ? await fetchUpdateProduct(props.rowData.id, model.value)
      : await fetchCreateProduct(model.value);
  submitting.value = false;

  if (!error) {
    window.$message?.success(props.operateType === 'add' ? $t('common.addSuccess') : $t('common.updateSuccess'));
    closeDrawer();
    emit('submitted');
  }
}

watch(visible, () => {
  if (visible.value) {
    handleInitModel();
    formRef.value?.restoreValidation();
  }
});
</script>

<template>
  <NDrawer v-model:show="visible" display-directive="show" :width="420">
    <NDrawerContent :title="title" :native-scrollbar="false" closable>
      <NForm ref="formRef" :model="model" :rules="rules" label-placement="top">
        <NFormItem :label="$t('page.demo.product.productName')" path="productName">
          <NInput
            v-model:value="model.productName"
            maxlength="100"
            show-count
            :placeholder="$t('page.demo.product.formProductName')"
          />
        </NFormItem>
        <NFormItem :label="$t('page.demo.product.category')" path="category">
          <NSelect
            v-model:value="model.category"
            :options="categoryOptions"
            :placeholder="$t('page.demo.product.formCategory')"
          />
        </NFormItem>
        <NFormItem :label="$t('page.demo.product.price')" path="price">
          <NInputNumber
            v-model:value="model.price"
            :min="0"
            :max="99999999.99"
            :precision="2"
            class="w-full"
            :placeholder="$t('page.demo.product.formPrice')"
          />
        </NFormItem>
        <NFormItem :label="$t('page.demo.product.stock')" path="stock">
          <NInputNumber
            v-model:value="model.stock"
            :min="0"
            :max="99999999"
            :precision="0"
            class="w-full"
            :placeholder="$t('page.demo.product.formStock')"
          />
        </NFormItem>
        <NFormItem :label="$t('page.demo.product.status')" path="status">
          <NRadioGroup v-model:value="model.status">
            <NRadio v-for="item in statusOptions" :key="item.value" :value="item.value" :label="item.label" />
          </NRadioGroup>
        </NFormItem>
        <NFormItem :label="$t('page.demo.product.remark')" path="remark">
          <NInput
            v-model:value="model.remark"
            type="textarea"
            :rows="3"
            maxlength="500"
            show-count
            :placeholder="$t('page.demo.product.formRemark')"
          />
        </NFormItem>
      </NForm>
      <template #footer>
        <NSpace :size="16">
          <NButton @click="closeDrawer">{{ $t('common.cancel') }}</NButton>
          <NButton type="primary" :loading="submitting" @click="handleSubmit">{{ $t('common.confirm') }}</NButton>
        </NSpace>
      </template>
    </NDrawerContent>
  </NDrawer>
</template>

<style scoped></style>
