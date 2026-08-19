import { useCallback, useRef, useState } from "react";
import { UploadCloud, FileText, X, Loader2 } from "lucide-react";
import { FEATURES } from "../utils/features";
import { analyzeResume } from "../api/resumeApi";
import { ApiError } from "../api/httpClient";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import ErrorState from "../components/ui/ErrorState";
import StructuredResult from "../components/features/StructuredResult";
import { useToast } from "../components/ui/Toast";

const ACCEPTED_TYPES = [".pdf", ".doc", ".docx"];
const MAX_SIZE_MB = 10;

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// Resume Analyzer is its own flow — it does NOT use ConversationContext,
// ChatMemory, or any conversationId. The backend endpoint is stateless per
// upload (POST /resume/analyzer, no id in the path or response), so this
// page just tracks the current file + last result locally.
export default function ResumePage() {
  const feature = FEATURES.resume;
  const { push } = useToast();

  const [file, setFile] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState("idle"); // idle | loading | success | error
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const inputRef = useRef(null);
  const abortRef = useRef(null);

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
    setStatus("loading");
    setError(null);
    setProgress(0);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const data = await analyzeResume(file, {
        onProgress: setProgress,
        signal: controller.signal,
      });
      setResult(data);
      setStatus("success");
    } catch (err) {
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
    setResult(null);
    setError(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  const isUploading = status === "loading";

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-(--color-border) px-4 py-2.5 lg:px-6">
        <p className="text-xs font-medium text-(--color-text-faint)">&nbsp;</p>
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

              {!isUploading && status !== "success" && (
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

          {status === "success" && result && (
            <div className="animate-fade-in-up">
              <StructuredResult featureKey="resume" data={result} onRegenerate={handleAnalyze} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
