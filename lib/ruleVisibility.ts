export const RULE_VISIBILITY = {
  private: "private",
  shared_by_link: "shared_by_link",
  public_and_featured: "public_and_featured",
} as const;

export type RuleVisibility =
  (typeof RULE_VISIBILITY)[keyof typeof RULE_VISIBILITY];

export function isRuleVisibility(value: unknown): value is RuleVisibility {
  return (
    value === RULE_VISIBILITY.private ||
    value === RULE_VISIBILITY.shared_by_link ||
    value === RULE_VISIBILITY.public_and_featured
  );
}

/** Listed / indexed / sitemap: public and featured only. */
export function isListedPublishedRule(row: {
  visibility: RuleVisibility;
}): boolean {
  return row.visibility === RULE_VISIBILITY.public_and_featured;
}

export type PublishedRuleReadAccess = {
  visibility: RuleVisibility;
  /** True when the request used `/r/{shareSlug}` (or treated a file as shared-by-link). */
  viaShareSlug: boolean;
  userId: string | null;
  ownerUserId: string | null;
  viewerEmail: string | null;
  invitedEmails: string[];
  invitedUserIds: string[];
  isAdmin: boolean;
  holdsGuestClaim: boolean;
};

function isOwner(opts: PublishedRuleReadAccess): boolean {
  return opts.userId != null && opts.userId === opts.ownerUserId;
}

function isInvited(opts: PublishedRuleReadAccess): boolean {
  if (opts.userId != null && opts.invitedUserIds.includes(opts.userId)) {
    return true;
  }
  if (opts.viewerEmail != null && opts.invitedEmails.includes(opts.viewerEmail)) {
    return true;
  }
  return false;
}

/**
 * Who can read a published Rule.
 *
 * Private: owner, invited people, guest-claim browser, named admins.
 * Shared by link: those readers plus anyone who arrived via the rotating slug.
 * Public and featured: anyone.
 */
export function canReadPublishedRule(opts: PublishedRuleReadAccess): boolean {
  if (isOwner(opts) || opts.holdsGuestClaim) return true;
  if (isInvited(opts)) return true;
  if (opts.isAdmin) return true;
  if (opts.visibility === RULE_VISIBILITY.public_and_featured) return true;
  if (
    opts.visibility === RULE_VISIBILITY.shared_by_link &&
    opts.viaShareSlug
  ) {
    return true;
  }
  return false;
}

/**
 * True when a named admin used admin rights on a Rule that is not public, so
 * the visit must be logged.
 *
 * Opening a Rule needs admin rights only when the admin could not read it as
 * anyone else. Pass `usedAdminRights` for an action that being invited does not
 * allow, such as exporting: an invited admin is still acting as an admin there.
 */
export function isPrivilegedAdminRead(
  opts: PublishedRuleReadAccess,
  usedAdminRights = false,
): boolean {
  if (!opts.isAdmin || isOwner(opts)) return false;
  if (opts.visibility === RULE_VISIBILITY.public_and_featured) return false;
  if (usedAdminRights) return true;
  if (opts.holdsGuestClaim || isInvited(opts)) return false;
  if (
    opts.visibility === RULE_VISIBILITY.shared_by_link &&
    opts.viaShareSlug
  ) {
    return false;
  }
  return true;
}
