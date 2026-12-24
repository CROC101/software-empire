import {
  Copy,
  FileCode,
  FileImage,
  FileText,
  Film,
  Globe,
  Image,
  ImagePlay,
  Presentation,
  Share2,
  Shapes,
  Type,
} from "lucide-react";
import { formatInfo, type Format } from "@/lib/export";
import { tr } from "@/lib/lang";

const ICONS = {
  png: Image,
  jpg: FileImage,
  webp: Globe,
  pdf: FileText,
  svg: Shapes,
  pptx: Presentation,
  gif: ImagePlay,
  copy: Copy,
  share: Share2,
  video: Film,
  md: FileCode,
  txt: Type,
};

/** A file type picker where each type says what it is good for. */
export function Formats({
  value,
  choices,
  onChange,
}: {
  value: Format;
  choices: readonly Format[];
  onChange: (format: Format) => void;
}) {
  const info = formatInfo();
  return (
    <fieldset className="gn-kinds">
      <legend>{tr("ชนิดไฟล์", "File type")}</legend>
      {choices.map((key) => {
        const Icon = ICONS[key];
        return (
          <label key={key}>
            <input
              type="radio"
              name="gn-kind"
              className="sr-only"
              checked={value === key}
              onChange={() => {
                onChange(key);
              }}
            />
            <Icon aria-hidden size={20} />
            <span>
              <b>{info[key][0]}</b>
              <small>{info[key][1]}</small>
            </span>
          </label>
        );
      })}
    </fieldset>
  );
}
