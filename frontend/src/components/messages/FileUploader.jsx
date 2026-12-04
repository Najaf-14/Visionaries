import { useRef, useState } from "react";
import { UploadCloud, FileText, X } from "lucide-react";
import Button from "../common/Button";

function FileUploader({ onUpload, loading = false }) {
  const fileInputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");

  const allowedTypes = [".txt", ".pdf", ".docx"];

  const handleFileChange = (selectedFile) => {
    if (!selectedFile) return;

    const extension = selectedFile.name
      .substring(selectedFile.name.lastIndexOf("."))
      .toLowerCase();

    if (!allowedTypes.includes(extension)) {
      setError("Only TXT, PDF and DOCX files are supported.");
      setFile(null);
      return;
    }

    setError("");
    setFile(selectedFile);
  };

  const handleUpload = async () => {
    if (!file) return;

    const uploaded = await onUpload?.(file);
    if (uploaded === false) return;

    setFile(null);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <section className="surface-card">
      <div className="flex items-center gap-3 mb-5">
        <div className="w-11 h-11 bg-[#F3EAE7] rounded-xl flex items-center justify-center">
          <UploadCloud size={22} className="text-[#4A342F]" />
        </div>

        <div>
          <h2 className="card-title">Upload messages</h2>
          <p className="card-description">Import reports for backend intake</p>
        </div>
      </div>

      <div
        role="button"
        tabIndex={0}
        aria-label="Choose a message file"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          handleFileChange(e.dataTransfer.files[0]);
        }}
        onClick={() => fileInputRef.current?.click()}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            fileInputRef.current?.click();
          }
        }}
        className="upload-dropzone border-2 border-dashed border-[#C4B0B4] rounded-xl p-8 text-center cursor-pointer hover:bg-[#FAF8F8] transition"
      >
        <UploadCloud size={32} className="mx-auto text-[#9F95A6] mb-3" />

        <p className="text-sm font-semibold text-[#4A342F]">
          Click or drag a file here
        </p>

        <p className="text-xs text-[#756C70] mt-2">
          Supported formats: TXT, PDF, DOCX
        </p>

        <input
          ref={fileInputRef}
          type="file"
          accept=".txt,.pdf,.docx"
          className="hidden"
          onChange={(e) => handleFileChange(e.target.files[0])}
        />
      </div>

      {error && <p className="text-xs text-red-600 mt-3">{error}</p>}

      {file && (
        <div className="flex items-center justify-between bg-[#F5F1F1] rounded-xl p-3 mt-4">
          <div className="flex items-center gap-2 min-w-0">
            <FileText size={19} className="text-[#4A342F] shrink-0" />

            <div className="min-w-0">
              <p className="text-sm font-medium truncate">{file.name}</p>

              <p className="text-xs text-[#756C70]">
                {(file.size / 1024).toFixed(1)} KB
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              setFile(null);
              setError("");

              if (fileInputRef.current) {
                fileInputRef.current.value = "";
              }
            }}
            className="p-2 hover:bg-white rounded-lg"
            aria-label="Remove file"
          >
            <X size={17} />
          </button>
        </div>
      )}

      <div className="mt-5">
        <Button
          block
          icon={UploadCloud}
          loading={loading}
          disabled={!file}
          onClick={handleUpload}
        >
          Upload messages
        </Button>
      </div>
    </section>
  );
}

export default FileUploader;
