<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import UModal from '@nuxt/ui/components/Modal.vue'
import { useMessages } from '../../composables/useMessages'
import { displayKeys, listShortcuts, useShortcuts } from '../../composables/useShortcuts'
import { PKbd } from '../../atoms/Kbd'
import { PSearchField } from '../../molecules/SearchField'

defineOptions({ name: 'PShortcutSheet' })

const props = withDefaults(defineProps<{ open?: boolean }>(), { open: false })
const emit = defineEmits<{ 'update:open': [open: boolean] }>()
const { t } = useMessages()
const query = ref('')

// ? opens the sheet from anywhere (not while typing in a field).
useShortcuts([
  {
    keys: '?',
    description: t('shortcuts.open'),
    scope: 'Global',
    handler: () => emit('update:open', true),
  },
])

// The list is the registry itself, read when the sheet opens, so it can never be out of date.
const all = ref(listShortcuts())
watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      all.value = listShortcuts()
      query.value = ''
    }
  },
)

const groups = computed(() => {
  const q = query.value.trim().toLowerCase()
  const byScope = new Map<string, Array<{ keys: string; description: string }>>()
  for (const s of all.value) {
    if (q && !s.description.toLowerCase().includes(q) && !s.keys.toLowerCase().includes(q)) continue
    const scope = s.scope ?? 'Global'
    byScope.set(scope, [...(byScope.get(scope) ?? []), s])
  }
  return [...byScope.entries()].map(([scope, items]) => ({ scope, items }))
})
</script>

<template>
  <UModal
    :open="open"
    :title="t('shortcuts.title')"
    :description="t('shortcuts.description')"
    @update:open="emit('update:open', $event)"
  >
    <template #body>
      <PSearchField
        v-model="query"
        :label="t('shortcuts.search')"
        :placeholder="t('shortcuts.search')"
        hint-key=""
        class="mb-4"
      />
      <p v-if="!groups.length" class="text-sm text-muted" role="status">
        {{ t('shortcuts.none') }}
      </p>
      <section v-for="group in groups" :key="group.scope" class="mb-4 last:mb-0">
        <h3 class="mb-2 text-xs font-semibold uppercase text-muted">{{ group.scope }}</h3>
        <dl class="flex flex-col gap-2">
          <div
            v-for="item in group.items"
            :key="item.keys + item.description"
            class="flex items-center justify-between gap-4 text-sm"
          >
            <dt class="text-default">{{ item.description }}</dt>
            <dd class="flex shrink-0 gap-1">
              <PKbd v-for="k in displayKeys(item.keys)" :key="k" :value="k" size="sm" />
            </dd>
          </div>
        </dl>
      </section>
    </template>
  </UModal>
</template>
