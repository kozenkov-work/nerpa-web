import AlertCircle from "./AlertCircle";
import ArrowBackUp from "./ArrowBackUp";
import Book from "./Book";
import BrandPython from "./BrandPython";
import Code from "./Code";
import CurrentLocation from "./CurrentLocation";
import Download from "./Download";
import Home from "./Home";
import Pencil from "./Pencil";
import TopologyRing3 from "./TopologyRing3";
import Trash from "./Trash";
import Upload from "./Upload";
import Variable from "./Variable";
import ZoomIn from "./ZoomIn";
import ZoomOut from "./ZoomOut";
import ZoomReset from "./ZoomReset";

const icons = {
  "alert-circle": AlertCircle,
  "arrow-back-up": ArrowBackUp,
  book: Book,
  "brand-python": BrandPython,
  code: Code,
  "current-location": CurrentLocation,
  download: Download,
  home: Home,
  pencil: Pencil,
  "topology-ring-3": TopologyRing3,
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
