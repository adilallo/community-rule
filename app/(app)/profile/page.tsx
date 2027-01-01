import type { Metadata } from "next";
import messages from "../../../messages/en/index";
import { getProfileCardCount } from "../../../lib/server/profileCardCount";
import { NO_INDEX_ROBOTS, routeMetadata } from "../../../lib/siteMetadata";
import ProfilePageClient from "./ProfilePageClient";

export const metadata: Metadata = routeMetadata("/profile", {
  title: messages.metadata.profile.title,
  description: messages.metadata.profile.description,
  robots: NO_INDEX_ROBOTS,
});

export default async function ProfilePage() {
  return <ProfilePageClient cardCount={await getProfileCardCount()} />;
}
