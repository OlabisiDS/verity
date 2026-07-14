"use client";

import { useRef, useState } from "react";

export default function PromptControls({
  refImage,
  onAttachImage,
  onRemoveImage,
  forceRecoveryDemo,
  onSetForceRecoveryDemo,
}: {
  refImage: string | null;
  onAttachImage: (dataUrl: string) => void;
  onRemoveImage: () => void;
  forceRecoveryDemo: boolean | null;
  onSetForceRecoveryDemo: (value: boolean | null) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") onAttachImage(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  }

  return (
    <div className="left-controls" style={{ position: "relative" }}>
      <input ref={fileRef} type="file" accept="image/*" style={{ display: "none" }} onChange={handleFile} />
      <button className="icon-btn" title="Attach a reference image" onClick={() => fileRef.current?.click()}>
        +
      </button>
      <button
        className={`icon-btn ${settingsOpen ? "icon-btn-active" : ""}`}
        title="Run settings"
        onClick={() => setSettingsOpen((s) => !s)}
      >
        ⚙
      </button>

      {refImage && (
        <div className="ref-thumb-wrap">
          <img src={refImage} alt="Reference" className="ref-thumb" />
          <button className="ref-thumb-remove" onClick={onRemoveImage} title="Remove image">
            ×
          </button>
        </div>
      )}

      {settingsOpen && (
        <div className="settings-popover">
          <div className="settings-title">Run settings</div>
          <label className="settings-row">
            <span>Force a recovery demo</span>
            <select
              value={forceRecoveryDemo === null ? "default" : forceRecoveryDemo ? "on" : "off"}
              onChange={(e) => {
                const v = e.target.value;
                onSetForceRecoveryDemo(v === "default" ? null : v === "on");
              }}
            >
              <option value="default">Server default</option>
              <option value="on">Always show recovery</option>
              <option value="off">No injected failure</option>
            </select>
          </label>
          <p className="settings-note">
            Controls whether the Code stage's first attempt is deliberately failed to demonstrate the Recovery
            Engine. &quot;Server default&quot; uses whatever is configured on the deployment.
          </p>
        </div>
      )}
    </div>
  );
}
