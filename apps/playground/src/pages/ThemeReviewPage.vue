<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  announce,
  PAiLabel,
  PAlert,
  PBadge,
  PButton,
  PTable,
  PThemeProvider,
  useMessages,
} from '@brewflocktechnologies-ui/ui-kit'
import { buildCandidate } from '../review/pipeline'
import {
  approveConfident,
  blockers,
  bulkTargets,
  conclude,
  createReview,
  decide,
  undecided,
  type Decision,
} from '../review/review'

const { t } = useMessages()
const candidate = buildCandidate()
const state = ref(createReview(candidate.items, candidate.failedChecks))

const shortRevision = (r: string) => r.slice(0, 8)
const passed = computed(() => candidate.contrast.filter((r) => r.pass).length)
const blocked = computed(() => blockers(state.value))
const confident = computed(() => bulkTargets(state.value).length)

function setDecision(id: string, target: string, decision: Decision) {
  state.value = decide(state.value, id, decision)
  announce(
    t(decision === 'approved' ? 'review.announce.approved' : 'review.announce.rejected', {
      target,
    }),
  )
}
function approveAll() {
  const result = approveConfident(state.value)
  state.value = result.state
  announce(t('review.bulk-done', { count: result.count }))
}
function finish(outcome: 'approved' | 'changes' | 'rejected') {
  state.value = conclude(state.value, outcome)
  if (state.value.outcome) announce(t(`review.bar.recorded-${outcome}`))
}

const text = (key: string) => t(`review.${key}` as never)
const suggestionColumns = [
  { id: 'mapping', header: text('col.mapping') },
  { id: 'confidence', header: text('col.confidence') },
  { id: 'reason', header: text('col.reason') },
  { id: 'evidence', header: text('col.evidence') },
  { id: 'decision', header: text('col.decision') },
]
const contrastColumns = [
  { id: 'use', header: text('report.col-use') },
  { id: 'mode', header: text('report.col-mode') },
  { id: 'ratio', header: text('report.col-ratio') },
  { id: 'needed', header: text('report.col-needed') },
  { id: 'result', header: text('report.col-result') },
]
const decisionLook = {
  pending: { icon: 'i-lucide-circle-dashed', color: 'neutral' },
  approved: { icon: 'i-lucide-check', color: 'success' },
  rejected: { icon: 'i-lucide-x', color: 'error' },
} as const
const previews = [
  {
    id: 'current',
    artifact: candidate.current,
    label: t('review.preview.current', { revision: shortRevision(candidate.current.revision) }),
  },
  {
    id: 'candidate',
    artifact: candidate.candidate,
    label: t('review.preview.candidate', { revision: shortRevision(candidate.candidate.revision) }),
  },
]
</script>

<template>
  <div class="flex max-w-6xl flex-col gap-8" data-theme-review>
    <header class="flex flex-col gap-2">
      <h2 class="text-xl font-semibold text-highlighted">{{ t('review.title') }}</h2>
      <p class="text-sm text-muted">
        {{
          t('review.intro', {
            revision: shortRevision(candidate.candidate.revision),
            tenant: candidate.tenant,
          })
        }}
      </p>
      <PAlert
        color="neutral"
        variant="subtle"
        icon="i-lucide-info"
        :description="t('review.mock')"
      />
    </header>

    <!-- The deterministic report comes first. It decides pass or fail. Nothing below can change it. -->
    <section aria-labelledby="review-report" class="flex flex-col gap-3">
      <h3 id="review-report" class="text-base font-semibold text-highlighted">
        {{ t('review.report.heading') }}
      </h3>
      <PAlert
        v-if="candidate.failedChecks === 0"
        color="success"
        variant="subtle"
        icon="i-lucide-circle-check"
        :title="t('review.report.pass')"
      />
      <PAlert
        v-else
        color="error"
        variant="subtle"
        icon="i-lucide-circle-x"
        :title="t('review.report.fail', { count: candidate.failedChecks })"
      />
      <div class="flex flex-col gap-2">
        <h4 class="text-sm font-medium text-highlighted">{{ t('review.report.contrast') }}</h4>
        <p class="text-sm text-muted">
          {{ t('review.report.contrast-summary', { passed, total: candidate.contrast.length }) }}
        </p>
        <PTable
          :data="candidate.contrast"
          :columns="contrastColumns"
          class="max-h-72 overflow-auto rounded-lg border border-default"
        >
          <template #use-cell="{ row }">{{ row.original.use }}</template>
          <template #mode-cell="{ row }">{{
            t(`review.mode.${row.original.mode}` as never)
          }}</template>
          <template #ratio-cell="{ row }">{{ row.original.ratio.toFixed(2) }}:1</template>
          <template #needed-cell="{ row }">{{ row.original.needed.toFixed(2) }}:1</template>
          <template #result-cell="{ row }">
            <PBadge
              :icon="row.original.pass ? 'i-lucide-check' : 'i-lucide-x'"
              :color="row.original.pass ? 'success' : 'error'"
              variant="subtle"
            >
              {{ row.original.pass ? t('review.result.pass') : t('review.result.fail') }}
            </PBadge>
          </template>
        </PTable>
      </div>
      <div class="grid gap-4 sm:grid-cols-2">
        <div>
          <h4 class="text-sm font-medium text-highlighted">{{ t('review.report.unknown') }}</h4>
          <p v-if="candidate.unknown.length === 0" class="text-sm text-muted">
            {{ t('review.report.none') }}
          </p>
          <ul v-else class="list-inside list-disc text-sm text-muted">
            <li v-for="u in candidate.unknown" :key="u">{{ u }}</li>
          </ul>
        </div>
        <div>
          <h4 class="text-sm font-medium text-highlighted">{{ t('review.report.defaulted') }}</h4>
          <p v-if="candidate.defaulted.length === 0" class="text-sm text-muted">
            {{ t('review.report.none') }}
          </p>
          <ul v-else class="list-inside list-disc text-sm text-muted">
            <li v-for="d in candidate.defaulted" :key="d">{{ d }}</li>
          </ul>
        </div>
      </div>
      <div v-if="candidate.warnings.length">
        <h4 class="text-sm font-medium text-highlighted">{{ t('review.report.warnings') }}</h4>
        <ul class="list-inside list-disc text-sm text-muted">
          <li v-for="w in candidate.warnings" :key="w.message">{{ w.message }}</li>
        </ul>
      </div>
    </section>

    <section aria-labelledby="review-suggestions" class="flex flex-col gap-3">
      <div class="flex flex-wrap items-center gap-2">
        <h3 id="review-suggestions" class="text-base font-semibold text-highlighted">
          {{ t('review.suggestions.heading') }}
        </h3>
        <PAiLabel />
      </div>
      <p class="text-sm text-muted">{{ t('review.suggestions.hint') }}</p>
      <PAlert
        v-if="candidate.discarded"
        color="warning"
        variant="subtle"
        icon="i-lucide-triangle-alert"
        :description="t('review.suggestions.discarded', { reason: candidate.discarded })"
      />
      <p v-else-if="state.items.length === 0" class="text-sm text-muted">
        {{ t('review.suggestions.none') }}
      </p>
      <template v-else>
        <div>
          <PButton
            color="neutral"
            variant="outline"
            :disabled="confident === 0"
            @click="approveAll"
          >
            {{ t('review.bulk', { count: confident }) }}
          </PButton>
        </div>
        <PTable
          :data="state.items"
          :columns="suggestionColumns"
          class="max-h-[32rem] overflow-auto rounded-lg border border-default"
        >
          <template #mapping-cell="{ row }">
            <div class="flex flex-col">
              <span class="font-medium text-highlighted">{{ row.original.canonicalTarget }}</span>
              <span class="text-xs text-muted"
                >{{ row.original.sourceToken }} → {{ row.original.value }}</span
              >
            </div>
          </template>
          <template #confidence-cell="{ row }">
            <div class="flex flex-col items-start gap-1">
              <span>{{
                t('review.confidence', { percent: Math.round(row.original.confidence * 100) })
              }}</span>
              <PBadge
                v-if="row.original.needsPerson"
                color="warning"
                variant="subtle"
                icon="i-lucide-user"
              >
                {{ t('review.needs-person') }}
              </PBadge>
            </div>
          </template>
          <template #reason-cell="{ row }">
            <span class="whitespace-normal">{{ row.original.reason }}</span>
          </template>
          <template #evidence-cell="{ row }">
            <span class="text-xs"
              >{{ row.original.evidence.file
              }}<template v-if="row.original.evidence.line"
                >:{{ row.original.evidence.line }}</template
              ></span
            >
          </template>
          <template #decision-cell="{ row }">
            <div class="flex flex-wrap items-center gap-2">
              <PBadge
                :icon="decisionLook[row.original.decision].icon"
                :color="decisionLook[row.original.decision].color"
                variant="subtle"
              >
                {{ t(`review.decision.${row.original.decision}` as never) }}
              </PBadge>
              <PButton
                size="xs"
                color="neutral"
                variant="outline"
                :aria-label="t('review.approve-named', { target: row.original.canonicalTarget })"
                @click="setDecision(row.original.id, row.original.canonicalTarget, 'approved')"
              >
                {{ t('review.approve') }}
              </PButton>
              <PButton
                size="xs"
                color="neutral"
                variant="outline"
                :aria-label="t('review.reject-named', { target: row.original.canonicalTarget })"
                @click="setDecision(row.original.id, row.original.canonicalTarget, 'rejected')"
              >
                {{ t('review.reject') }}
              </PButton>
            </div>
          </template>
        </PTable>
      </template>
    </section>

    <section aria-labelledby="review-preview" class="flex flex-col gap-3">
      <h3 id="review-preview" class="text-base font-semibold text-highlighted">
        {{ t('review.preview.heading') }}
      </h3>
      <div class="grid gap-4 md:grid-cols-2">
        <div v-for="p in previews" :key="p.id" class="flex flex-col gap-2">
          <h4 class="text-sm font-medium text-highlighted">{{ p.label }}</h4>
          <div class="grid gap-2 sm:grid-cols-2">
            <PThemeProvider
              v-for="mode in ['light', 'dark'] as const"
              :id="`review-${p.id}-${mode}`"
              :key="mode"
              :artifact="p.artifact"
              :mode="mode"
              class="flex flex-col gap-3 rounded-lg border border-default p-4"
            >
              <span class="text-xs text-muted">{{ t(`review.mode.${mode}` as never) }}</span>
              <div class="flex flex-wrap items-center gap-2">
                <PButton>{{ t('review.preview.action') }}</PButton>
                <PButton color="neutral" variant="outline">{{ t('review.preview.quiet') }}</PButton>
                <PBadge variant="subtle">{{ t('review.preview.status') }}</PBadge>
              </div>
            </PThemeProvider>
          </div>
        </div>
      </div>
    </section>

    <section
      aria-labelledby="review-decision"
      class="sticky bottom-0 flex flex-col gap-2 border-t border-default bg-default py-3"
    >
      <h3 id="review-decision" class="sr-only">{{ t('review.bar.label') }}</h3>
      <p id="review-decision-hint" class="text-sm text-muted">
        <template v-if="blocked.includes('report')">{{ t('review.bar.blocked-report') }}</template>
        <template v-else-if="blocked.includes('undecided')">{{
          t('review.bar.blocked-undecided', { count: undecided(state) })
        }}</template>
        <template v-else>{{ t('review.bar.ready') }}</template>
      </p>
      <div
        role="group"
        :aria-label="t('review.bar.label')"
        aria-describedby="review-decision-hint"
        class="flex flex-wrap gap-2"
      >
        <PButton :disabled="blocked.length > 0" @click="finish('approved')">{{
          t('review.bar.approve')
        }}</PButton>
        <PButton color="neutral" variant="outline" @click="finish('changes')">{{
          t('review.bar.changes')
        }}</PButton>
        <PButton color="neutral" variant="outline" @click="finish('rejected')">{{
          t('review.bar.reject')
        }}</PButton>
      </div>
      <PAlert
        v-if="state.outcome"
        color="neutral"
        variant="subtle"
        icon="i-lucide-info"
        :title="t(`review.bar.recorded-${state.outcome}` as never)"
        data-review-outcome
      />
    </section>
  </div>
</template>
