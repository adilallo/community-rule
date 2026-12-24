import type { IncrementerBlockStateValue } from "../../../../lib/propNormalization";
import type { IncrementerProps } from "../Incrementer/Incrementer.types";
import type {
  InputLabelPaletteValue,
  InputLabelSizeValue,
} from "../../type/InputLabel/InputLabel.types";

export interface IncrementerBlockProps extends IncrementerProps {
  /**
   * One state axis. Disabled dims the block and turns off both buttons.
   * @default "default"
   */
  state?: IncrementerBlockStateValue;
  /** Label text displayed above the incrementer. */
  label: string;
  /** Show the help "?" icon next to the label. Defaults to `true`. */
  hasHelpIcon?: boolean;
  /**
   * Helper text shown to the right of the label.
   */
  helperText?: string;
  /** Show an asterisk indicating a required field. */
  hasAsterisk?: boolean;
  /**
   * Size of the label (`"s"` or `"m"`). Defaults to `"s"` to match the Figma
   * "Incrementer Block" spec.
   */
  labelSize?: InputLabelSizeValue;
  /** Palette. Defaults to `"default"`. */
  palette?: InputLabelPaletteValue;
  /**
   * Class applied to the root `<div>` wrapping the label + incrementer. Use
   * this to control the block's layout width (e.g. `w-full`).
   */
  blockClassName?: string;
}

export interface IncrementerBlockViewProps extends IncrementerProps {
  state: IncrementerBlockStateValue;
  label: string;
  hasHelpIcon: boolean;
  helperText: string | undefined;
  hasAsterisk: boolean | undefined;
  labelSize: InputLabelSizeValue;
  palette: InputLabelPaletteValue;
  blockClassName: string;
}
