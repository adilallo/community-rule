import Link from "next/link";
import messages from "../../../../messages/en/index";
import LinkedText from "./LinkedText";
import { TEXT_LINK_CLASS } from "./textLink";

const { smallestRoom } = messages.pages.howItWorks.links;

export default function SmallestRoomText({ text }: { text: string }) {
  return (
    <LinkedText text={text} phrase={smallestRoom.text}>
      <Link href={smallestRoom.href} className={TEXT_LINK_CLASS}>
        {smallestRoom.text}
      </Link>
    </LinkedText>
  );
}
