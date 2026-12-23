import AlertCircle from "./AlertCircle";
import ArrowBackUp from "./ArrowBackUp";
import Book from "./Book";
import BrandPython from "./BrandPython";
import Check from "./Check";
import Clipboard from "./Clipboard";
import Code from "./Code";
import Copy from "./Copy";
import CurrentLocation from "./CurrentLocation";
import Download from "./Download";
import FilePlus from "./FilePlus";
import Folder from "./Folder";
import FolderOpen from "./FolderOpen";
import FolderPlus from "./FolderPlus";
import Home from "./Home";
import Pencil from "./Pencil";
import Refresh from "./Refresh";
import Scissors from "./Scissors";
import Settings from "./Settings";
import TopologyRing3 from "./TopologyRing3";
import Trash from "./Trash";
import Unlink from "./Unlink";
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
  check: Check,
  clipboard: Clipboard,
  code: Code,
  copy: Copy,
  "current-location": CurrentLocation,
  download: Download,
  "file-plus": FilePlus,
  folder: Folder,
  "folder-open": FolderOpen,
  "folder-plus": FolderPlus,
  home: Home,
  pencil: Pencil,
  refresh: Refresh,
  scissors: Scissors,
  settings: Settings,
  "topology-ring-3": TopologyRing3,
  trash: Trash,
  unlink: Unlink,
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
