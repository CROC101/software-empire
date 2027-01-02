"use client";

import { LocalImage } from "./LocalImage";
import { base, link } from "@/lib/base";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  Download,
  FolderOpen,
  LoaderCircle,
  Maximize2,
  BookOpen,
  Ratio,
  Timer,
  WandSparkles,
  X,
  Grid2x2,
  Frame,
  SlidersHorizontal,
  Plus,
  AtSign,
  AudioLines,
  Clapperboard,
  Aperture,
  Video,
  Layers2,
} from "lucide-react";
import {
  modelChoices,
  pickStill,
  shortTitle,
  studioModes,
  type StudioAsset,
  type StudioMode,
} from "../lib/studio";
import "./studio.css";

interface StudioProps {
  mode: StudioMode;
  initialModel: string;
  initialPrompt: string;
  samples: string[];
  onClose: () => void;
  onModel?: (value: string) => void;
  onSave: (item: StudioAsset) => void;
}

const icons = {
  Image: Aperture,
  Video,
  Studios: Clapperboard,
  Agentic: Layers2,
  Audio: AudioLines,
};

function Choice({
  label,
  value,
  options,
  onChange,
  children,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (next: string) => void;
  children: ReactNode;
}) {
  return (
    <label className="hfs-choice" title={label}>
      {children}
      <span>{value}</span>
      <ChevronDown size={13} aria-hidden="true" />
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
    </label>
  );
}

type Preview = StudioAsset & { aspect: string; duration?: string; saved: boolean };

export default function Studio({
  mode,
  initialModel,
  initialPrompt,
  samples,
  onClose,
  onSave,
  onModel,
}: StudioProps) {
  const Icon = icons[mode];
  const spec = studioModes[mode];
  const models = modelChoices(mode, initialModel);
  const timed = mode === "Video" || mode === "Audio" || mode === "Studios";
  const [model, setModel] = useState(models[0]);
  const [prompt, setPrompt] = useState(initialPrompt);
  const [aspect, setAspect] = useState(mode === "Image" ? "3:4" : "16:9");
  const [resolution, setResolution] = useState("1K");
  const [quality, setQuality] = useState("Medium");
  const [style, setStyle] = useState("Auto");
  const [format, setFormat] = useState("PNG");
  const [showBanner, setShowBanner] = useState(true);
  const [grid, setGrid] = useState(false);
  const lesson = useRef<HTMLDialogElement>(null);
  const area = useRef<HTMLDivElement>(null);
  const [duration, setDuration] = useState("5s");
  const [file, setFile] = useState<{ name: string; url: string } | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Preview | null>(null);
  const request = useRef<number | undefined>(undefined);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const upload = useRef<HTMLInputElement>(null);
  const enlarged = useRef<HTMLDialogElement>(null);
  useEffect(() => () => window.clearTimeout(request.current), []);
  useEffect(
    () => () => {
      if (file) URL.revokeObjectURL(file.url);
    },
    [file],
  );

  function addReference(image?: File) {
    if (!image) return;
    if (!/^image\/(png|jpeg|webp|avif|gif)$/.test(image.type) || image.size > 20 * 1024 * 1024) {
      setError("Choose a JPG, PNG, WebP, GIF or AVIF file up to 20 MB.");
      return;
    }
    setFile({ name: image.name, url: URL.createObjectURL(image) });
    setError("");
  }
  function generate() {
    if (busy) return;
    const clean = prompt.trim();
    if (!clean) {
      setError("Enter a prompt or try an example.");
      textarea.current?.focus();
      return;
    }
    const src = pickStill(
      samples,
      [
        model,
        clean,
        aspect,
        resolution,
        quality,
        style,
        format,
        timed ? duration : "",
        file?.name,
      ].join("|"),
      result?.src,
    );
    if (!src) {
      setError("No sample images are available.");
      return;
    }
    setError("");
    setBusy(true);
    request.current = window.setTimeout(() => {
      setGrid(false);
      area.current?.scrollTo(0, 0);
      setResult({
        src,
        model,
        prompt: clean,
        title: shortTitle(clean),
        aspect,
        duration: timed ? duration : undefined,
        saved: false,
      });
      setBusy(false);
    }, 700);
  }
  function saveResult() {
    if (!result || result.saved) return;
    const { src, model, prompt, title } = result;
    onSave({ src, model, prompt, title });
    setResult({ ...result, saved: true });
  }
  function useSuggestion() {
    lesson.current?.close();
    setGrid(false);
    setPrompt(spec.suggestion);
    setError("");
    textarea.current?.focus();
  }

  const reference = (
    <>
      <input
        type="file"
        ref={upload}
        accept="image/png,image/jpeg,image/webp,image/avif,image/gif"
        aria-label="Reference image"
        hidden
        onChange={(e) => {
          addReference(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      {file ? (
        <div className="hfs-file" title={file.name}>
          <LocalImage
            src={file.url}
            alt={file.name}
            onError={() => {
              setFile(null);
              setError("Unable to open this image. Try another file.");
            }}
          />
          <button aria-label="Remove reference" type="button" onClick={() => setFile(null)}>
            <X size={14} />
          </button>
        </div>
      ) : (
        <button
          className="hfs-upload"
          type="button"
          title="Add reference image"
          aria-label="Add reference image"
          onClick={() => upload.current?.click()}
        >
          <Plus size={15} />
          <AtSign size={15} />
        </button>
      )}
    </>
  );
  const input = (
    <textarea
      ref={textarea}
      aria-label="Prompt"
      value={prompt}
      placeholder={mode === "Image" ? "Describe the scene you imagine" : spec.placeholder}
      maxLength={5000}
      rows={2}
      onKeyDown={(e) => {
        if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && !e.nativeEvent.isComposing) {
          e.preventDefault();
          generate();
        }
      }}
      onChange={(e) => {
        setPrompt(e.target.value);
        setError("");
      }}
    />
  );
  const settings = (
    <>
      <Choice
        label="Model"
        value={model}
        options={models}
        onChange={(m) => {
          setModel(m);
          onModel?.(m);
        }}
      >
        <Icon size={17} />
      </Choice>
      {mode !== "Audio" && (
        <Choice
          label="Aspect ratio"
          value={aspect}
          options={["1:1", "16:9", "9:16", "4:3", "3:4", "21:9"]}
          onChange={setAspect}
        >
          <Ratio size={17} />
        </Choice>
      )}
      {mode === "Image" && (
        <>
          <Choice
            label="Resolution"
            value={resolution}
            options={["1K", "2K", "4K"]}
            onChange={setResolution}
          >
            <Frame size={14} />
          </Choice>
          <Choice
            label="Quality"
            value={quality}
            options={["Low", "Medium", "High"]}
            onChange={setQuality}
          >
            <SlidersHorizontal size={14} />
          </Choice>
          <Choice
            label="Style"
            value={style}
            options={["Auto", "Cinematic", "Editorial", "Anime", "Portrait"]}
            onChange={setStyle}
          >
            <WandSparkles size={14} />
          </Choice>
          <Choice
            label="Format"
            value={format}
            options={["PNG", "JPEG", "WebP"]}
            onChange={setFormat}
          >
            {null}
          </Choice>
        </>
      )}
      {timed && (
        <Choice
          label="Duration"
          value={duration}
          options={["5s", "10s", "15s", "30s"]}
          onChange={setDuration}
        >
          <Timer size={16} />
        </Choice>
      )}
    </>
  );
  const submit = (
    <button type="submit" className="hfs-primary" disabled={busy}>
      {busy ? (
        <>
          <LoaderCircle className="hfs-spinner" size={16} />
          Preparing…
        </>
      ) : (
        "Generate"
      )}
    </button>
  );
  const actions = result && (
    <>
      <button type="button" className="hfs-save" disabled={result.saved} onClick={saveResult}>
        {result.saved ? <Check size={16} /> : <FolderOpen size={16} />}
        {result.saved ? "Saved" : "Save to assets"}
      </button>
      <a
        className="hfs-save"
        href={link(result.src)}
        download
        aria-label="Download sample"
        title="Download sample"
      >
        <Download size={16} />
      </a>
      <button
        type="button"
        className="hfs-save"
        aria-label="Clear preview"
        title="Clear preview"
        onClick={() => {
          setResult(null);
          textarea.current?.focus();
        }}
      >
        <X size={16} />
      </button>
    </>
  );
  const resultView = result && (
    <div className="hfs-result">
      <button
        type="button"
        aria-label="Enlarge sample"
        className="hfs-still"
        style={{ aspectRatio: result.aspect.replace(":", "/") }}
        onClick={() => enlarged.current?.showModal()}
      >
        <img src={result.src} alt={result.title} />
        <Maximize2 size={16} />
      </button>
      <div className="hfs-caption">
        <span>
          Sample · {result.model} · {result.duration || result.aspect}
        </span>
        {actions}
      </div>
      <dialog
        ref={enlarged}
        className="hfs-zoom"
        aria-label="Sample preview"
        onClick={(e) => {
          if (e.target === e.currentTarget) enlarged.current?.close();
        }}
      >
        <button
          type="button"
          aria-label="Close sample preview"
          onClick={() => enlarged.current?.close()}
        >
          <X size={20} />
        </button>
        <img src={result.src} alt={result.title} />
      </dialog>
    </div>
  );

  const examples = [...new Set(samples.filter(Boolean))];
  const hero = {
    Image: "Bosona Echo Cinema",
    Video: "Bosona Video",
    Studios: model,
    Agentic: "Bosona Agent",
    Audio: "Bosona Audio",
  };
  const note =
    mode === "Audio"
      ? "Describe a sound, a voice or a mood to set the scene."
      : mode === "Agentic"
        ? "Start with a brief, a shot list, or just an idea."
        : "Describe a scene, character, mood, or style, and watch it come to life";
  return (
    <section className="hf-studio" aria-label={mode + " studio"}>
      <div className="hfs-work" ref={area}>
        <div className="hfs-tools">
          <button type="button" aria-label="Back to home" title="Back to home" onClick={onClose}>
            <ArrowLeft size={17} />
          </button>
          <button
            type="button"
            aria-pressed={grid}
            onClick={() => {
              setGrid(!grid);
              area.current?.scrollTo(0, 0);
            }}
          >
            <Grid2x2 size={15} />
            {grid ? "Studio View" : "Grid View"}
          </button>
        </div>
        {grid ? (
          <div className="hfs-grid">
            <h2>Sample gallery</h2>
            <p>Choose a sample to preview in the studio.</p>
            <div>
              {examples.map((src, i) => (
                <button
                  type="button"
                  aria-label={"Preview sample " + (i + 1)}
                  key={src}
                  onClick={() => {
                    setResult({
                      src,
                      title: "Sample " + (i + 1),
                      prompt: "",
                      model,
                      saved: false,
                      aspect,
                    });
                    setGrid(false);
                    area.current?.scrollTo(0, 0);
                  }}
                >
                  <img alt="" src={src} loading="lazy" />
                </button>
              ))}
            </div>
            {!examples.length && <p>No sample images available.</p>}
          </div>
        ) : result ? (
          resultView
        ) : (
          <div className="hfs-intro">
            {mode === "Video" ? (
              <section className="hfs-video-steps">
                <h1>
                  Make your AI video <span>in three steps</span>
                </h1>
                <p>From references to a finished video</p>
                <ol>
                  {[
                    ["Add references", "Choose a starting image for your shot."],
                    ["Prompt and adjust", "Describe the action and set your camera angle."],
                    ["Generate and export", "Preview a sample frame and download it."],
                  ].map(([name, detail], i) => (
                    <li key={name}>
                      <button
                        type="button"
                        onClick={() =>
                          i === 0
                            ? upload.current?.click()
                            : i === 1
                              ? textarea.current?.focus()
                              : generate()
                        }
                      >
                        <img alt="" src={[base + "/art/237.webp", base + "/art/191.webp", base + "/art/80.webp"][i]} />
                        <span>{i + 1}</span>
                        <h2>{name}</h2>
                        <p>{detail}</p>
                      </button>
                    </li>
                  ))}
                </ol>
              </section>
            ) : (
              <>
                {showBanner && (
                  <aside className="hfs-tutorial">
                    <BookOpen size={21} />
                    <div>
                      <strong>Don’t know where to start?</strong>
                      <span>Go to the Academy and start your journey</span>
                    </div>
                    <button type="button" onClick={() => lesson.current?.showModal()}>
                      Learn now
                    </button>
                    <button
                      type="button"
                      aria-label="Dismiss tutorial"
                      onClick={() => setShowBanner(false)}
                    >
                      <X size={16} />
                    </button>
                  </aside>
                )}
                <div className="hfs-photos" aria-hidden="true">
                  {examples.slice(0, 4).map((src) => (
                    <img key={src} alt="" src={src} />
                  ))}
                </div>
                <h1>
                  Start creating with <span>{hero[mode]}</span>
                </h1>
                <p>{note}</p>
              </>
            )}
          </div>
        )}
      </div>
      <div className="hfs-bottom">
        <form
          className="hfs-composer"
          onSubmit={(e) => {
            e.preventDefault();
            generate();
          }}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            addReference(e.dataTransfer.files[0]);
          }}
        >
          <div className="hfs-fields">
            {input}
            <div className="hfs-options">
              {reference}
              {settings}
            </div>
          </div>
          {submit}
        </form>
        <div className="hfs-message" role="status">
          {error ? (
            <span>{error}</span>
          ) : busy ? (
            "Preparing sample…"
          ) : (
            "Demo · Uses sample images only"
          )}
        </div>
      </div>
      <dialog
        className="hfs-lesson"
        ref={lesson}
        onClick={(e) => {
          if (e.target === e.currentTarget) lesson.current?.close();
        }}
      >
        <div>
          <button type="button" aria-label="Close tutorial" onClick={() => lesson.current?.close()}>
            <X size={18} />
          </button>
          <BookOpen size={24} />
          <h2>Your first {mode.toLowerCase()} prompt</h2>
          <p>
            Start with one subject. Give it an action, set the mood and describe the details you
            want to stand out.
          </p>
          <blockquote>{spec.suggestion}</blockquote>
          <p>
            In this demo, Generate selects a sample still. Files stay on this device. Try Ctrl +
            Enter to preview.
          </p>
          <button type="button" className="hfs-primary" onClick={useSuggestion}>
            Try this prompt
          </button>
        </div>
      </dialog>
    </section>
  );
}
