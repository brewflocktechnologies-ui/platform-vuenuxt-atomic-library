const DISABLES_DS = /eslint-disable(?:-next-line|-line)?\s+[^]*?\bds\//
const HAS_EXCEPTION = /ds-exception:\s*#\d+\s+\S+/

export default {
  meta: {
    type: 'problem',
    docs: {
      description: 'Require `ds-exception: #<issue> <reason>` whenever a ds/* rule is disabled.',
    },
    schema: [],
    messages: {
      missing:
        'Disabling a ds/* rule needs an exception: add "-- ds-exception: #<issue> <reason>" and get the design system owner to approve it.',
    },
  },
  create(context) {
    const check = (comment) => {
      if (DISABLES_DS.test(comment.value) && !HAS_EXCEPTION.test(comment.value)) {
        context.report({ loc: comment.loc, messageId: 'missing' })
      }
    }
    return {
      'Program:exit'() {
        context.sourceCode.getAllComments().forEach(check)
        const df = context.sourceCode.parserServices?.getDocumentFragment?.()
        if (df) df.comments.forEach(check)
      },
    }
  },
}
