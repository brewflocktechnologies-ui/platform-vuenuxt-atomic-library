import { createStringRule } from '../utils.js'

// shadow-[...], rounded-[...], rounded-t-[...], font-[...] (custom shadows, radii and fonts).
const RE =
  /(?<![\w-])(?:[\w-]+:)*(?:shadow|inset-shadow|rounded(?:-[a-z]{1,2})?|font)-\[[^\]\s]*\]/g

export default createStringRule({
  meta: {
    type: 'problem',
    docs: { description: 'Disallow arbitrary shadow, radius and font values.' },
    schema: [],
    messages: {
      arbitrary:
        'Arbitrary style "{{cls}}". Nuxt UI sets shadows, radii and fonts; use its own options or tokens.',
    },
  },
  check: (text) =>
    [...text.matchAll(RE)].map((m) => ({ messageId: 'arbitrary', data: { cls: m[0] } })),
})
