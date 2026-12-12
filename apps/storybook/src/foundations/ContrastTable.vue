<script setup lang="ts">
import { tokenDocs, contrast } from './docs'

interface Row {
  pair: string
  mode: 'light' | 'dark'
  ratio: number
  needed: number
}

const byName = new Map(tokenDocs.map((t) => [t.name, t]))
const hex = (name: string, mode: 'light' | 'dark') =>
  (mode === 'light' ? byName.get(name)?.hexLight : byName.get(name)?.hexDark) as string

const rows: Row[] = []
for (const mode of ['light', 'dark'] as const) {
  for (const t of ['dimmed', 'muted', 'toned', 'default', 'highlighted']) {
    rows.push({
      pair: `color.text.${t} on color.bg.default`,
      mode,
      ratio: contrast(hex(`color.text.${t}`, mode), hex('color.bg.default', mode)),
      needed: 4.5,
    })
  }
  for (const f of ['primary', 'secondary', 'success', 'info', 'warning', 'error', 'neutral']) {
    rows.push({
      pair: `color.feedback.${f} (text) on color.bg.default`,
      mode,
      ratio: contrast(hex(`color.feedback.${f}`, mode), hex('color.bg.default', mode)),
      needed: 4.5,
    })
    rows.push({
      pair: `color.text.inverted on color.feedback.${f} (solid)`,
      mode,
      ratio: contrast(hex('color.text.inverted', mode), hex(`color.feedback.${f}`, mode)),
      needed: 4.5,
    })
  }
  rows.push({
    pair: 'color.border.default on color.bg.default (boundary)',
    mode,
    ratio: contrast(hex('color.border.default', mode), hex('color.bg.default', mode)),
    needed: 3,
  })
  rows.push({
    pair: 'color.border.accented on color.bg.default (boundary)',
    mode,
    ratio: contrast(hex('color.border.accented', mode), hex('color.bg.default', mode)),
    needed: 3,
  })
}
</script>

<template>
  <p class="mb-3 text-sm text-toned">
    Nuxt UI's default colours, measured. Failing rows are expected; Step 05 decides which are waived
    with a usage rule (see the contrast audit).
  </p>
  <table class="w-full border-collapse text-sm">
    <thead>
      <tr class="border-b border-default text-left text-muted">
        <th class="py-2 pe-4 font-medium">Pair</th>
        <th class="py-2 pe-4 font-medium">Mode</th>
        <th class="py-2 pe-4 font-medium">Ratio</th>
        <th class="py-2 font-medium">Needed</th>
        <th class="py-2 font-medium">Result</th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="(r, i) in rows" :key="i" class="border-b border-muted">
        <td class="py-1.5 pe-4 text-highlighted">{{ r.pair }}</td>
        <td class="py-1.5 pe-4">{{ r.mode }}</td>
        <td class="py-1.5 pe-4">{{ r.ratio.toFixed(2) }}:1</td>
        <td class="py-1.5 pe-4">{{ r.needed }}:1</td>
        <td class="py-1.5">
          <UBadge :color="r.ratio >= r.needed ? 'success' : 'error'" variant="subtle" size="sm">
            {{ r.ratio >= r.needed ? 'Pass' : 'Fail' }}
          </UBadge>
        </td>
      </tr>
    </tbody>
  </table>
</template>
