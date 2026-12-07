import { useRef, useState } from 'react';

export default function FileUploader({ label, file, onChange }) {
  const inputRef = useRef(null);
  const [error, setError] = useState(null);

  function handleFile(f) {
    if (!f) return;
    if (!f.name.toLowerCase().endsWith('.json')) {
      setError('File must be a .json file.');
      onChange(null);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        JSON.parse(reader.result);
        setError(null);
        onChange(f);
      } catch (e) {
        setError(`Invalid JSON: ${e.message}`);
        onChange(null);
      }
    };
    reader.onerror = () => setError('Could not read file.');
    reader.readAsText(f);
  }

  return (
    <div className="uploader">
      <div className="uploader-label">{label}</div>
      <div
        className={`uploader-dropzone ${file ? 'has-file' : ''} ${error ? 'has-error' : ''}`}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          handleFile(e.dataTransfer.files?.[0]);
        }}
      >
        {file ? (
          <>
            <span className="uploader-filename">{file.name}</span>
            <span className="uploader-status ok">Valid JSON ✓</span>
            <button
              type="button"
              className="uploader-replace"
              onClick={(e) => {
                e.stopPropagation();
                inputRef.current?.click();
              }}
            >
              Replace
            </button>
          </>
        ) : (
          <span className="uploader-hint">Click or drag a .json file here</span>
        )}
        <input
          ref={inputRef}
          type="file"
          accept=".json,application/json"
          hidden
          onChange={(e) => handleFile(e.target.files?.[0])}
        />
      </div>
      {error && <div className="uploader-error">{error}</div>}
    </div>
  );
}
