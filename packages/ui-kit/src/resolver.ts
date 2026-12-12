/** Auto-import resolver for `unplugin-vue-components`: `<PButton>` in a template imports it from the kit. */
export interface ResolvedComponent {
  name: string
  from: string
}

// Keep in sync with src/components.ts. A test checks that they match.
export const componentNames = [
  'PAgentStatusMenu',
  'PAiDraftPanel',
  'PAiLabel',
  'PAlert',
  'PAppShell',
  'PAttachmentChip',
  'PAvatar',
  'PBadge',
  'PButton',
  'PCannedResponseItem',
  'PChatThread',
  'PCheckbox',
  'PCommandPalette',
  'PComposer',
  'PConnectionBanner',
  'PContactPanel',
  'PConversationList',
  'PConversationListItem',
  'PEmptyState',
  'PErrorPage',
  'PFilterBar',
  'PFormField',
  'PHandoffPacketCard',
  'PHandoffReasonTag',
  'PIcon',
  'PIconButton',
  'PInboxLayout',
  'PInput',
  'PKbd',
  'PLink',
  'PMessageBubble',
  'POwnerBadge',
  'PPresenceIndicator',
  'PSearchField',
  'PSelect',
  'PSettingsLayout',
  'PShortcutSheet',
  'PSignInLayout',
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
