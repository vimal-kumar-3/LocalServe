import React, { useId, useRef, useState } from 'react';
import { AlertCircle, ChevronDown, FileText, Trash2, UploadCloud } from 'lucide-react';
import { cn } from '../../utils/format';

export function FormInput({
  label,
  hint,
  error,
  required = false,
  className = '',
  inputClassName = '',
  leftIcon,
  rightElement,
  id,
  ...props
}) {
  const autoId = useId();
  const fieldId = id || autoId;
  const errorId = `${fieldId}-error`;
  const hintId = `${fieldId}-hint`;

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {label && (
        <label htmlFor={fieldId} className="text-sm font-semibold text-brown flex items-center gap-1">
          <span>{label}</span>
          {required && <span className="text-terracotta" aria-hidden="true">*</span>}
        </label>
      )}
      <div className="relative flex items-center">
        {leftIcon && (
          <span className="absolute left-3.5 text-cocoa pointer-events-none">{leftIcon}</span>
        )}
        <input
          id={fieldId}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={[error ? errorId : null, hint ? hintId : null].filter(Boolean).join(' ') || undefined}
          required={required}
          className={cn(
            'w-full min-h-[46px] rounded-takumi-sm bg-white border px-3.5 py-2.5 text-[15px] text-brown placeholder:text-cocoa-light transition-colors duration-150',
            error
              ? 'border-brick focus:border-brick focus:ring-2 focus:ring-brick/20 focus:outline-none'
              : 'border-sand-deep hover:border-cocoa/60 focus:border-terracotta focus:ring-2 focus:ring-terracotta/20 focus:outline-none',
            leftIcon && 'pl-10',
            rightElement && 'pr-11',
            inputClassName
          )}
          {...props}
        />
        {rightElement && <div className="absolute right-2.5">{rightElement}</div>}
      </div>
      {hint && !error && (
        <p id={hintId} className="text-xs text-cocoa">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="text-xs font-medium text-brick flex items-center gap-1">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

export function TextAreaField({
  label,
  hint,
  error,
  required = false,
  rows = 3,
  className = '',
  id,
  ...props
}) {
  const autoId = useId();
  const fieldId = id || autoId;
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {label && (
        <label htmlFor={fieldId} className="text-sm font-semibold text-brown flex items-center gap-1">
          <span>{label}</span>
          {required && <span className="text-terracotta" aria-hidden="true">*</span>}
        </label>
      )}
      <textarea
        id={fieldId}
        rows={rows}
        aria-invalid={error ? 'true' : undefined}
        className={cn(
          'w-full rounded-takumi-sm bg-white border px-3.5 py-2.5 text-[15px] text-brown placeholder:text-cocoa-light transition-colors duration-150 resize-y',
          error
            ? 'border-brick focus:border-brick focus:ring-2 focus:ring-brick/20 focus:outline-none'
            : 'border-sand-deep hover:border-cocoa/60 focus:border-terracotta focus:ring-2 focus:ring-terracotta/20 focus:outline-none'
        )}
        {...props}
      />
      {hint && !error && <p className="text-xs text-cocoa">{hint}</p>}
      {error && (
        <p role="alert" className="text-xs font-medium text-brick flex items-center gap-1">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

export function SelectInput({
  label,
  hint,
  error,
  required = false,
  options = [],
  placeholder = 'Select an option',
  className = '',
  id,
  ...props
}) {
  const autoId = useId();
  const fieldId = id || autoId;
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {label && (
        <label htmlFor={fieldId} className="text-sm font-semibold text-brown flex items-center gap-1">
          <span>{label}</span>
          {required && <span className="text-terracotta" aria-hidden="true">*</span>}
        </label>
      )}
      <div className="relative">
        <select
          id={fieldId}
          aria-invalid={error ? 'true' : undefined}
          className={cn(
            'w-full min-h-[46px] appearance-none rounded-takumi-sm bg-white border pl-3.5 pr-10 py-2.5 text-[15px] text-brown transition-colors duration-150 cursor-pointer',
            error
              ? 'border-brick focus:border-brick focus:ring-2 focus:ring-brick/20 focus:outline-none'
              : 'border-sand-deep hover:border-cocoa/60 focus:border-terracotta focus:ring-2 focus:ring-terracotta/20 focus:outline-none'
          )}
          {...props}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <ChevronDown
          className="w-4 h-4 text-cocoa absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
          aria-hidden="true"
        />
      </div>
      {hint && !error && <p className="text-xs text-cocoa">{hint}</p>}
      {error && (
        <p role="alert" className="text-xs font-medium text-brick flex items-center gap-1">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

export function UploadField({
  label,
  helperText,
  accept = 'image/*,.pdf',
  multiple = false,
  files = [],
  onChange,
  error,
  required = false,
  maxFiles = 4,
  className = '',
}) {
  const inputRef = useRef(null);
  const autoId = useId();

  const [localError, setLocalError] = useState('');

  const handleFiles = (fileList) => {
    if (!fileList || fileList.length === 0) return;
    setLocalError('');
    const MAX_BYTES = 5 * 1024 * 1024;
    const incoming = Array.from(fileList).slice(0, multiple ? Math.max(1, maxFiles - files.length) : 1);

    const validFiles = [];
    for (const file of incoming) {
      if (file.size > MAX_BYTES) {
        setLocalError(`${file.name} exceeds the 5 MB limit.`);
        continue;
      }
      validFiles.push(file);
    }
    if (validFiles.length === 0) {
      if (inputRef.current) inputRef.current.value = '';
      return;
    }

    Promise.all(
      validFiles.map(
        (file) =>
          new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () =>
              resolve({
                id: `f-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                name: file.name,
                size: file.size,
                type: file.type || 'application/octet-stream',
                url: reader.result,
                progress: 100,
                uploadedAt: new Date().toISOString().slice(0, 10),
              });
            reader.onerror = () => reject(new Error(`Failed to read ${file.name}`));
            reader.readAsDataURL(file);
          })
      )
    )
      .then((items) => {
        onChange?.(multiple ? [...files, ...items].slice(0, maxFiles) : [items[0]]);
      })
      .catch((err) => {
        setLocalError(err?.message || 'Could not read selected file.');
      });

    if (inputRef.current) inputRef.current.value = '';
  };

  const removeFile = (idx) => {
    const next = files.filter((_, i) => i !== idx);
    onChange?.(next);
  };

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      {label && (
        <label htmlFor={autoId} className="text-sm font-semibold text-brown flex items-center gap-1">
          <span>{label}</span>
          {required && <span className="text-terracotta" aria-hidden="true">*</span>}
        </label>
      )}
      <div
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          handleFiles(e.dataTransfer.files);
        }}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        className={cn(
          'rounded-takumi border border-dashed bg-ivory/60 hover:bg-ivory px-4 py-5 text-center transition-colors cursor-pointer',
          error ? 'border-brick' : 'border-sand-deep hover:border-terracotta'
        )}
      >
        <input
          ref={inputRef}
          id={autoId}
          type="file"
          accept={accept}
          multiple={multiple}
          className="sr-only"
          onChange={(e) => handleFiles(e.target.files)}
        />
        <UploadCloud className="w-6 h-6 text-terracotta mx-auto mb-2" strokeWidth={1.75} aria-hidden="true" />
        <p className="text-sm font-semibold text-brown">
          {files.length > 0 && !multiple ? 'Replace selected file' : 'Choose a file or drop it here'}
        </p>
        {helperText && <p className="text-xs text-cocoa mt-1">{helperText}</p>}
      </div>

      {files.length > 0 && (
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-1">
          {files.map((f, idx) => (
            <li
              key={f.id || f.name + idx}
              className="flex items-center gap-3 p-2.5 rounded-takumi-sm bg-white border border-sand"
            >
              {f.url && (f.type?.startsWith('image/') || f.url.startsWith('data:image')) ? (
                <img src={f.url} alt={f.name} className="w-11 h-11 rounded-lg object-cover border border-sand shrink-0" />
              ) : (
                <div className="w-11 h-11 rounded-lg bg-ivory border border-sand flex items-center justify-center text-cocoa shrink-0">
                  <FileText className="w-5 h-5" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-brown truncate">{f.name}</p>
                <div className="mt-1 h-1.5 w-full rounded-full bg-ivory overflow-hidden">
                  <div className="h-full bg-olive rounded-full transition-all duration-300" style={{ width: `${f.progress || 100}%` }} />
                </div>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  removeFile(idx);
                }}
                aria-label={`Remove ${f.name}`}
                className="p-2 rounded-lg text-cocoa hover:text-brick hover:bg-brick-soft transition-colors min-w-[36px] min-h-[36px] flex items-center justify-center"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {(error || localError) && (
        <p role="alert" className="text-xs font-medium text-brick flex items-center gap-1">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{error || localError}</span>
        </p>
      )}
    </div>
  );
}
