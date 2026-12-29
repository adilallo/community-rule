"use client";

import Image from "next/image";
import { memo } from "react";
import AddIcon from "./add.svg";
import ArrowBackIcon from "./arrow_back.svg";
import ArrowDropDownIcon from "./arrow_drop_down.svg";
import CheckIcon from "./check.svg";
import CheckCircleIcon from "./check_circle.svg";
import ChevronRightIcon from "./chevron_right.svg";
import CloseIcon from "./close.svg";
import CompassIcon from "./compass.svg";
import ContentCopyIcon from "./content_copy.svg";
import CsvIcon from "./csv.svg";
import CustomIcon from "./custom.svg";
import DoorOpenIcon from "./door_open.svg";
import EditIcon from "./edit.svg";
import ErrorIcon from "./error.svg";
import ExclamationIcon from "./exclamation.svg";
import ExpandMoreIcon from "./expand_more.svg";
import HelpIcon from "./help.svg";
import ImageGlyphIcon from "./image.svg";
import InfoIcon from "./info.svg";
import LinkIcon from "./link.svg";
import LogOutIcon from "./log_out.svg";
import MailIcon from "./mail.svg";
import MailRoundIcon from "./mail_round.svg";
import MarkdownCopyIcon from "./markdown_copy.svg";
import MenuBookIcon from "./menu_book.svg";
import MessagesSquareIcon from "./messages_square.svg";
import NumberIcon from "./number.svg";
import Numeric1CircleIcon from "./numeric-1-circle.svg";
import Numeric2CircleIcon from "./numeric-2-circle.svg";
import Numeric3CircleIcon from "./numeric-3-circle.svg";
import PercentIcon from "./percent.svg";
import PictureAsPdfIcon from "./picture_as_pdf.svg";
import PrintIcon from "./print.svg";
import PublishIcon from "./publish.svg";
import RemoveIcon from "./remove.svg";
import SearchIcon from "./search.svg";
import TagsIcon from "./tags.svg";
import TextBlockIcon from "./text_block.svg";
import VoteIcon from "./vote.svg";
import WarningIcon from "./warning.svg";

export const ICON_NAME_OPTIONS = [
  "add",
  "arrow_back",
  "arrow_drop_down",
  "check",
  "check_circle",
  "chevron_right",
  "close",
  "compass",
  "content_copy",
  "csv",
  "custom",
  "door_open",
  "edit",
  "error",
  "exclamation",
  "expand_more",
  "help",
  "image",
  "info",
  "link",
  "log_out",
  "mail",
  "mail_round",
  "markdown_copy",
  "menu_book",
  "messages_square",
  "number",
  "numeric_1_circle",
  "numeric_2_circle",
  "numeric_3_circle",
  "percent",
  "picture_as_pdf",
  "print",
  "publish",
  "remove",
  "search",
  "tags",
  "text_block",
  "vote",
  "warning",
] as const;

export type IconName = (typeof ICON_NAME_OPTIONS)[number];

type SvgComponent =
  | React.ComponentType<React.SVGProps<SVGSVGElement>>
  | { default: React.ComponentType<React.SVGProps<SVGSVGElement>> };

/** SVG import may be a React component or a module object { default: Component } (e.g. with Turbopack) */
const iconMap: Record<IconName, SvgComponent> = {
  add: AddIcon,
  arrow_back: ArrowBackIcon,
  arrow_drop_down: ArrowDropDownIcon,
  check: CheckIcon,
  check_circle: CheckCircleIcon,
  chevron_right: ChevronRightIcon,
  close: CloseIcon,
  compass: CompassIcon,
  content_copy: ContentCopyIcon,
  csv: CsvIcon,
  custom: CustomIcon,
  door_open: DoorOpenIcon,
  edit: EditIcon,
  error: ErrorIcon,
  exclamation: ExclamationIcon,
  expand_more: ExpandMoreIcon,
  help: HelpIcon,
  image: ImageGlyphIcon,
  info: InfoIcon,
  link: LinkIcon,
  log_out: LogOutIcon,
  mail: MailIcon,
  mail_round: MailRoundIcon,
  markdown_copy: MarkdownCopyIcon,
  menu_book: MenuBookIcon,
  messages_square: MessagesSquareIcon,
  number: NumberIcon,
  numeric_1_circle: Numeric1CircleIcon,
  numeric_2_circle: Numeric2CircleIcon,
  numeric_3_circle: Numeric3CircleIcon,
  percent: PercentIcon,
  picture_as_pdf: PictureAsPdfIcon,
  print: PrintIcon,
  publish: PublishIcon,
  remove: RemoveIcon,
  search: SearchIcon,
  tags: TagsIcon,
  text_block: TextBlockIcon,
  vote: VoteIcon,
  warning: WarningIcon,
};

function resolveSvgComponent(module: SvgComponent) {
  if (
    typeof module === "object" &&
    module !== null &&
    "default" in module
  ) {
    return (
      module as {
        default: React.ComponentType<React.SVGProps<SVGSVGElement>>;
      }
    ).default;
  }
  return module as React.ComponentType<React.SVGProps<SVGSVGElement>>;
}

export interface IconProps {
  name: IconName;
  className?: string;
  /** Width and height (default 24) */
  size?: number;
  "aria-hidden"?: boolean;
}

function IconComponent({
  name,
  className = "",
  size = 24,
  "aria-hidden": ariaHidden = true,
}: IconProps) {
  const SvgModule = iconMap[name];
  if (!SvgModule) return null;
  const resolved = resolveSvgComponent(SvgModule);

  // Turbopack/webpack mismatch: `.svg` may be a URL string instead of SVGR output.
  if (typeof resolved === "string") {
    return (
      <Image
        src={resolved}
        width={size}
        height={size}
        className={className}
        alt=""
        unoptimized
        aria-hidden={ariaHidden}
      />
    );
  }

  if (resolved == null) return null;

  const Svg = resolved as React.ComponentType<React.SVGProps<SVGSVGElement>>;

  return (
    <Svg
      width={size}
      height={size}
      className={className}
      aria-hidden={ariaHidden}
    />
  );
}

export default memo(IconComponent);
