/** Auto-import resolver for `unplugin-vue-components`: `<PButton>` in a template imports it from the kit. */
export interface ResolvedComponent {
  name: string
  from: string
}

// Keep in sync with src/components.ts. A test checks that they match.
export const componentNames = [
  'PAiLabel',
  'PAlert',
  'PAttachmentChip',
  'PAvatar',
  'PBadge',
  'PButton',
  'PCannedResponseItem',
  'PCheckbox',
  'PConnectionBanner',
  'PConversationListItem',
  'PEmptyState',
  'PFormField',
  'PHandoffReasonTag',
  'PIcon',
  'PIconButton',
  'PInput',
  'PKbd',
  'PLink',
  'PMessageBubble',
  'POwnerBadge',
  'PPresenceIndicator',
  'PSearchField',
  'PSelect',
  'PSkeleton',
  'PSlaTimer',
  'PSpinner',
  'PStatusDot',
  'PSwitch',
  'PTextarea',
  'PTimestamp',
  'PTooltip',
  'PTypingIndicator',
] as const

export function PlatformUIResolver() {
  return {
    type: 'component' as const,
    resolve: (name: string): ResolvedComponent | undefined =>
      (componentNames as readonly string[]).includes(name)
        ? { name, from: '@brewflocktechnologies-ui/ui-kit' }
        : undefined,
  }
}
