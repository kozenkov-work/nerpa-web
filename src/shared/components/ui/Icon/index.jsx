import AlertCircle from "./AlertCircle";
import ArrowBackUp from "./ArrowBackUp";
import Blocks from "./Blocks";
import BrandPython from "./BrandPython";
import Code from "./Code";
import CurrentLocation from "./CurrentLocation";
import Download from "./Download";
import Home from "./Home";
import Pencil from "./Pencil";
import Trash from "./Trash";
import Upload from "./Upload";
import Variable from "./Variable";
import ZoomIn from "./ZoomIn";
import ZoomOut from "./ZoomOut";
import ZoomReset from "./ZoomReset";

const icons = {
  "alert-circle": AlertCircle,
  "arrow-back-up": ArrowBackUp,
  blocks: Blocks,
  "brand-python": BrandPython,
  code: Code,
  "current-location": CurrentLocation,
  download: Download,
  home: Home,
  pencil: Pencil,
  trash: Trash,
  upload: Upload,
  variable: Variable,
  "zoom-in": ZoomIn,
  "zoom-out": ZoomOut,
  "zoom-reset": ZoomReset,
};

export default function Icon({ name, size = 18 }) {
  if (!Object.hasOwn(icons, name)) return null;
  const Svg = icons[name];

  return (
    <Svg
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    />
  );
}
