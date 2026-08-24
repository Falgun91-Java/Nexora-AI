import { useCallback, useRef, useState } from "react";
import { UploadCloud, FileText, X, Loader2, Copy, Check, AlertCircle } from "lucide-react";
import { FEATURES } from "../utils/features";
import { analyzeResume } from "../api/resumeApi";
import { generateConversationTitle } from "../api/titleApi";
import { ApiError } from "../api/httpClient";
import { useConversations } from "../context/ConversationContext";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import ErrorState from "../components/ui/ErrorState";
import MarkdownMessage from "../components/chat/MarkdownMessage";
import NexoraAvatar from "../components/chat/NexoraAvatar";
import ConversationTitle from "../components/chat/ConversationTitle";
import { copyTextToClipboard } from "../utils/clipboard";
import { useToast } from "../components/ui/Toast";

const ACCEPTED_TYPES = [".pdf", ".doc", ".docx"];
const MAX_SIZE_MB = 10;

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// Resume Analyzer now has its own single, ongoing conversation — same
// "one conversation per feature" model as FeaturePage — tracked via
// ConversationContext under the "resume" feature key, isolated from
// every other feature's conversation id. Only the conversationId is
// borrowed from that context; this page still keeps its own local
// file/result state rather than a message list, since it isn't a chat UI.
export default function ResumePage() {
  const feature = FEATURES.resume;
  const { push } = useToast();
  const {
    ensureConversation,
    getConversationId,
    reconcileConversationId,
    getConversation,
    setTitle,
    setTitleStatus,
  } = useConversations();

  const [file, setFile] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState("idle"); // idle | uploading | streaming | success | error
  const [previewText, setPreviewText] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [copyState, setCopyState] = useState("idle");
  const inputRef = useRef(null);
  const abortRef = useRef(null);
  const rafRef = useRef(null);

  const conversation = getConversation("resume");

  // Same pattern as FeaturePage's maybeGenerateTitle: only fires once per
  // conversation (guarded by titleSource still being "default"/"pending"),
  // reuses the existing generateConversationTitle -> POST
  // /written-conversation-name flow, never invents a new endpoint. Resume
  // has no free-text "first prompt" the way chat features do, so the
  // uploaded file's name stands in as the seed text — same title API,
  // same contract, just a different seed string.
  const maybeGenerateTitle = (seedText, targetKey, wasEmpty) => {
    if (!wasEmpty) return;
    setTitleStatus("resume", targetKey, "generating");
    generateConversationTitle(seedText)
      .then((title) => setTitle("resume", targetKey, title, "ai"))
      .catch(() => setTitleStatus("resume", targetKey, "error"));
  };

  const validateAndSetFile = (candidate) => {
    if (!candidate) return;
    const ext = `.${candidate.name.split(".").pop().toLowerCase()}`;
    if (!ACCEPTED_TYPES.includes(ext)) {
      push("Please upload a PDF or Word document (.pdf, .doc, .docx).", "error");
      return;
    }
    if (candidate.size > MAX_SIZE_MB * 1024 * 1024) {
      push(`File is too large. Max size is ${MAX_SIZE_MB}MB.`, "error");
      return;
    }
    setFile(candidate);
    setStatus("idle");
    setResult(null);
    setError(null);
  };

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setDragActive(false);
    const dropped = e.dataTransfer.files?.[0];
    validateAndSetFile(dropped);
  }, []);

  const handleAnalyze = async () => {
    if (!file) return;
    setStatus("uploading");
    setError(null);
    setProgress(0);
    setPreviewText("");
    setResult(null);

    const controller = new AbortController();
    abortRef.current = controller;

    // ensureConversation creates this feature's single conversation on the
    // very first analysis and is a no-op on every later one (including
    // "Re-analyze" and switching to a different file) — so every request
    // shares the same frontend key, and therefore the same backend
    // conversationId once one exists.
    const targetKey = ensureConversation("resume");
    const conversationId = getConversationId("resume", targetKey);
    const wasEmpty = (getConversation("resume", targetKey)?.titleSource ?? "default") === "default";
    maybeGenerateTitle(`Resume analysis: ${file.name}`, targetKey, wasEmpty);

    let latestPreview = "";
    const flushPreview = () => {
      rafRef.current = null;
      setPreviewText(latestPreview);
    };

    try {
      const { data: finalText, conversationId: resultConversationId } = await analyzeResume(conversationId, file, {
        onProgress: (pct) => {
          setProgress(pct);
          // Upload finished, backend is now streaming the analysis back —
          // switch the UI from an upload bar to a live response state.
          if (pct >= 100) setStatus((s) => (s === "uploading" ? "streaming" : s));
        },
        onChunk: (preview) => {
          setStatus((s) => (s === "uploading" ? "streaming" : s));
          latestPreview = preview;
          if (rafRef.current == null) rafRef.current = requestAnimationFrame(flushPreview);
        },
        onConversationId: (id) => reconcileConversationId("resume", id),
        signal: controller.signal,
      });
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
      reconcileConversationId("resume", resultConversationId);
      setResult(finalText);
      setPreviewText("");
      setStatus("success");
    } catch (err) {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
      const message = err instanceof ApiError ? err.message : "Upload failed. Check your connection and try again.";
      setError(message);
      setStatus("error");
      push(message, "error");
    }
  };

  const handleRemove = () => {
    setFile(null);
    setProgress(0);
    setStatus("idle");
    setPreviewText("");
    setResult(null);
    setError(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  const handleCopyResult = async () => {
    const succeeded = await copyTextToClipboard(result || "");
    setCopyState(succeeded ? "copied" : "error");
    if (!succeeded) push("Couldn't copy to clipboard. Try selecting and copying the text manually.", "error");
    setTimeout(() => setCopyState("idle"), 1500);
  };

  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState("");

  const startEditingTitle = () => {
    if (!conversation) return;
    setTitleDraft(conversation.title || "");
    setIsEditingTitle(true);
  };

  const saveTitle = () => {
    const trimmed = titleDraft.trim();
    // Same frontend-only rename as FeaturePage — backend has no
    // title-update endpoint, so this never touches conversationId.
    if (trimmed && conversation) setTitle("resume", conversation.key, trimmed, "manual");
    setIsEditingTitle(false);
  };

  const isUploading = status === "uploading";
  const isStreaming = status === "streaming";

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-3 border-b border-(--color-border) px-4 py-2.5 lg:px-6">
        {isEditingTitle ? (
          <div className="flex min-w-0 flex-1 items-center gap-1.5">
            <input
              autoFocus
              value={titleDraft}
              onChange={(e) => setTitleDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") saveTitle();
                if (e.key === "Escape") setIsEditingTitle(false);
              }}
              className="min-w-0 flex-1 rounded-md border border-(--color-border) bg-(--color-panel) px-2 py-1 text-sm font-medium text-(--color-text) outline-none focus:border-(--color-accent-1)"
            />
            <button onClick={saveTitle} aria-label="Save title" className="text-(--color-text-faint) hover:text-(--tone-success-text)">
              <Check size={16} />
            </button>
            <button onClick={() => setIsEditingTitle(false)} aria-label="Cancel" className="text-(--color-text-faint) hover:text-(--tone-danger-text)">
              <X size={16} />
            </button>
          </div>
        ) : (
          <div className="group flex min-w-0 flex-1 items-center gap-1.5">
            {conversation ? (
              <ConversationTitle conversation={conversation} onStartEdit={startEditingTitle} />
            ) : (
              <p className="text-xs font-medium text-(--color-text-faint)">&nbsp;</p>
            )}
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-6 lg:px-6">
        <div className="mx-auto max-w-2xl space-y-5">
          <div>
            <h2 className="text-lg font-semibold text-(--color-text)">Resume Analyzer</h2>
            <p className="mt-1 text-sm text-(--color-text-muted)">{feature.description}</p>
          </div>

          {!file && (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              onClick={() => inputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === "Enter" && inputRef.current?.click()}
              className={`flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed px-6 py-14 text-center cursor-pointer transition-colors ${
                dragActive
                  ? "border-(--color-accent-1) bg-(--color-accent-1)/5"
                  : "border-(--color-border) hover:border-(--color-border)/80 hover:bg-(--color-panel-raised)/40"
              }`}
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-(--color-panel-raised) text-(--color-text-muted)">
                <UploadCloud size={22} />
              </div>
              <div>
                <p className="text-sm font-medium text-(--color-text)">Drag & drop your resume here</p>
                <p className="mt-1 text-xs text-(--color-text-faint)">or click to browse · PDF, DOC, DOCX up to {MAX_SIZE_MB}MB</p>
              </div>
              <input
                ref={inputRef}
                type="file"
                accept={ACCEPTED_TYPES.join(",")}
                className="hidden"
                onChange={(e) => validateAndSetFile(e.target.files?.[0])}
              />
            </div>
          )}

          {file && (
            <Card className="p-4">
              <div className="flex items-center gap-3">
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg"
                  style={{ backgroundColor: "var(--tone-success-bg)", color: "var(--tone-success-text)" }}
                >
                  <FileText size={18} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-(--color-text)">{file.name}</p>
                  <p className="text-xs text-(--color-text-faint)">{formatBytes(file.size)}</p>
                </div>
                {!isUploading && (
                  <button
                    onClick={handleRemove}
                    aria-label="Remove file"
                    className="text-(--color-text-faint) transition-colors hover:text-(--tone-danger-text)"
                  >
                    <X size={18} />
                  </button>
                )}
              </div>

              {isUploading && (
                <div className="mt-4">
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-(--color-panel-raised)">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-(--color-accent-1) to-(--color-accent-2) transition-all"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs text-(--color-text-faint)">
                    <Loader2 size={12} className="animate-spin" /> Uploading… {progress}%
                  </p>
                </div>
              )}

              {isStreaming && !previewText && (
                <p className="mt-4 flex items-center gap-1.5 text-xs text-(--color-text-faint)">
                  <Loader2 size={12} className="animate-spin" /> Nexora AI is analyzing your resume…
                </p>
              )}

              {!isUploading && !isStreaming && status !== "success" && (
                <Button className="mt-4 w-full" onClick={handleAnalyze}>
                  Analyze Resume
                </Button>
              )}

              {status === "error" && (
                <div className="mt-4">
                  <ErrorState message={error} onRetry={handleAnalyze} />
                </div>
              )}
            </Card>
          )}

          {isStreaming && previewText && (
            <Card className="animate-fade-in-up p-5">
              <div className="mb-3 flex items-center gap-2 text-xs font-medium text-(--color-text-faint)">
                <NexoraAvatar size="xs" active />
                Nexora AI is responding
              </div>
              <MarkdownMessage content={previewText} isStreaming />
            </Card>
          )}

          {status === "success" && result && (
            <Card className="animate-fade-in-up p-5">
              <div className="mb-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs font-medium text-(--color-text-faint)">
                  <NexoraAvatar size="xs" />
                  Resume Analysis
                </div>
                <div className="flex items-center gap-2">
                  <Button size="sm" variant="secondary" onClick={handleAnalyze}>
                    Re-analyze
                  </Button>
                  <button
                    onClick={handleCopyResult}
                    className={`text-(--color-text-faint) hover:text-(--color-text-muted) ${
                      copyState === "error" ? "text-(--color-danger)" : ""
                    }`}
                    aria-label={copyState === "error" ? "Copy failed, tap to retry" : "Copy analysis"}
                    title={copyState === "error" ? "Couldn't copy — tap to retry" : "Copy analysis"}
                  >
                    {copyState === "copied" ? <Check size={14} /> : copyState === "error" ? <AlertCircle size={14} /> : <Copy size={14} />}
                  </button>
                </div>
              </div>
              <MarkdownMessage content={result} />
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
