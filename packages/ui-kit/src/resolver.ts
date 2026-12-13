/** Auto-import resolver for `unplugin-vue-components`: `<PButton>` in a template imports it from the kit. */
export interface ResolvedComponent {
  name: string
  from: string
}

// Keep in sync with src/components.ts. A test checks that they match.
export const componentNames = [
  'PAgentCard',
  'PAgentStatusMenu',
  'PAiDraftPanel',
  'PAiLabel',
  'PAlert',
  'PAppShell',
  'PAttachmentChip',
  'PAvatar',
  'PBadge',
  'PBrandMark',
  'PBreadcrumb',
  'PButton',
  'PCannedResponseItem',
  'PCard',
  'PChatMessage',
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
  'PFormDialog',
  'PFormField',
  'PGlyph',
  'PHandoffPacketCard',
  'PHandoffReasonTag',
  'PIcon',
  'PIconButton',
  'PIdentity',
  'PInboxLayout',
  'PInput',
  'PKbd',
  'PLink',
  'PMessageBubble',
  'PModal',
  'PNavigationMenu',
  'POwnerBadge',
  'PPageHeader',
  'PPopover',
  'PPresenceIndicator',
  'PSearchField',
  'PSelect',
  'PSeparator',
  'PSettingsLayout',
  'PShortcutSheet',
  'PSignInLayout',
  'PSkeleton',
  'PSlaTimer',
  'PSlideover',
  'PSpinner',
  'PStatCard',
  'PStatusDot',
  'PSwitch',
  'PTable',
  'PTabs',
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
