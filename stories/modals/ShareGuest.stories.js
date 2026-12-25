import { ShareGuestView } from "../../app/components/modals/Share/ShareGuest.view";
import share from "../../messages/en/modals/share.json";
import shareGuest from "../../messages/en/modals/shareGuest.json";

const noop = () => undefined;

/** Figma: Overlay / Modal / Share, View=Logged Out — node 27162-504477. */
export default {
  title: "Components/Modals/Share/Logged out",
  component: ShareGuestView,
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "Share for the browser that finished a Rule without an account. One height in every state.",
      },
    },
  },
  args: {
    onClose: noop,
    dialogRef: { current: null },
    overlayRef: { current: null },
    whoCanReadRef: { current: null },
    titleId: "share-guest-title",
    copy: { ...share, ...shareGuest },
    communityName: "Juniper Street Food Share",
    loadFailed: false,
    onRetryLoad: noop,
    linkOn: false,
    stopsOnSentence: shareGuest.stopsOn.replace("{date}", "22 January 2027"),
    worksUntil: shareGuest.worksUntil.replace("{date}", "22 January 2027"),
    communityAgreed: false,
    onCommunityAgreedChange: noop,
    turnOnBusy: false,
    turnOnError: null,
    onTurnOnLink: noop,
    linkAddress: "communityrule.info/r/k7f2-9qxm",
    linkCopied: false,
    copyFailed: false,
    onCopyLink: noop,
    turnOffBusy: false,
    turnOffFailed: false,
    onTurnOffLink: noop,
    onLogInToInvite: noop,
    onLogInToKeep: noop,
  },
};

export const LinkOff = {};

export const CheckTheBoxFirst = {
  args: { turnOnError: shareGuest.checkBoxFirst },
};

export const LinkOn = { args: { linkOn: true } };

export const LinkCopied = { args: { linkOn: true, linkCopied: true } };

export const TurnOffFailed = { args: { linkOn: true, turnOffFailed: true } };

export const DidNotLoad = { args: { communityName: null, loadFailed: true } };
