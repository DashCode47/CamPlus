/**
 * For a tappable card that has its own buttons inside. A tappable card is read
 * as one block, which hides those buttons from VoiceOver and TalkBack. Set
 * `accessible={false}` on the card and spread this on the part that describes it:
 * it is read with `label` and opens the card, and the buttons stay reachable.
 */
export const cardSummary = (label: string, onOpen: () => void) => ({
  accessible: true,
  accessibilityRole: 'button' as const,
  accessibilityLabel: label,
  accessibilityActions: [{ name: 'activate' }],
  onAccessibilityAction: onOpen,
});
