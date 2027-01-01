"use client";

import { fileUpload } from "@/src/api/upload/api";
import { Camera, ImagePlus, Loader2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useController, useFormContext } from "react-hook-form";

// jpg / jpeg only (the extra extensions make iOS convert HEIC to JPEG)
const ACCEPT = "image/jpeg,.jpg,.jpeg";
const isJpeg = (f: File) =>
  /^image\/jpe?g$/i.test(f.type) || /\.jpe?g$/i.test(f.name);

const compressImageIfNeeded = async (
  file: File,
  maxDimension = 2048,
  quality = 0.85,
): Promise<File> => {
  if (!isJpeg(file)) return file;

  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      let width = img.width;
      let height = img.height;

      if (
        width <= maxDimension &&
        height <= maxDimension &&
        file.size <= 2 * 1024 * 1024
      ) {
        resolve(file);
        return;
      }

      if (width > maxDimension || height > maxDimension) {
        if (width > height) {
          height = Math.round((height * maxDimension) / width);
          width = maxDimension;
        } else {
          width = Math.round((width * maxDimension) / height);
          height = maxDimension;
        }
      }

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(file);
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (blob && blob.size < file.size) {
            const compressedFile = new File([blob], file.name, {
              type: "image/jpeg",
              lastModified: Date.now(),
            });
            resolve(compressedFile);
          } else {
            resolve(file);
          }
        },
        "image/jpeg",
        quality,
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(file);
    };
    img.src = url;
  });
};

interface FormImageUploadProps {
  name: string;
  label: string;
  required?: boolean;
  maxFiles?: number;
  maxSizeMB?: number;
  onUploadingChange?: (uploading: boolean) => void;
  disabled?: boolean;
}

export default function FormImageUpload({
  name,
  label,
  required,
  maxFiles = 5,
  maxSizeMB = 25,
  onUploadingChange,
  disabled = false,
}: FormImageUploadProps) {
  const { control } = useFormContext();
  const { field, fieldState } = useController({ name, control });

  const urls: string[] = Array.isArray(field.value) ? field.value : [];

  // refs keep the latest values for async uploads (avoids stale closures)
  const valueRef = useRef<string[]>(urls);
  valueRef.current = urls;
  const inFlight = useRef(0);

  const [uploadingCount, setUploadingCount] = useState(0);
  const [errors, setErrors] = useState<string[]>([]);

  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    onUploadingChange?.(uploadingCount > 0);
  }, [uploadingCount, onUploadingChange]);

  const full = disabled || urls.length + uploadingCount >= maxFiles;

  const handleFiles = async (list: FileList | null) => {
    if (!list || list.length === 0) return;

    const errs: string[] = [];
    const valid: File[] = [];

    Array.from(list).forEach((f) => {
      if (!isJpeg(f)) {
        errs.push(`${f.name}: only JPG / JPEG images are allowed`);
      } else if (f.size > maxSizeMB * 1024 * 1024) {
        errs.push(`${f.name}: must be ${maxSizeMB} MB or smaller`);
      } else {
        valid.push(f);
      }
    });

    const room = maxFiles - valueRef.current.length - inFlight.current;
    if (valid.length > room) {
      errs.push(`You can add up to ${maxFiles} images`);
      valid.splice(Math.max(room, 0));
    }

    setErrors(errs);
    if (valid.length === 0) return;

    inFlight.current += valid.length;
    setUploadingCount(inFlight.current);

    try {
      const filesToUpload = await Promise.all(
        valid.map((f) => compressImageIfNeeded(f)),
      );

      const res = await fileUpload(filesToUpload);

      const next = [...valueRef.current, ...(res?.urls ?? [])];

      valueRef.current = next;
      field.onChange(next);
    } catch (e: any) {
      const responseData = e?.response?.data;

      let errorMessage = "Upload failed. Please try again.";

      if (e?.code === "ECONNABORTED" || e?.message?.includes("timeout")) {
        errorMessage =
          "Upload timed out. Please check your network connection and try again.";
      } else if (typeof responseData?.message === "string") {
        errorMessage = responseData.message;
      } else if (Array.isArray(responseData?.message)) {
        errorMessage = responseData.message.join(", ");
      } else if (typeof e?.message === "string" && e.message) {
        errorMessage = e.message;
      }

      setErrors((prev) => [...prev, errorMessage]);
    } finally {
      inFlight.current -= valid.length;
      setUploadingCount(inFlight.current);
    }
  };

  const onPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    handleFiles(e.target.files);
    e.target.value = ""; // allow picking the same file again
  };

  const removeAt = (idx: number) => {
    const next = valueRef.current.filter((_, i) => i !== idx);
    valueRef.current = next;
    field.onChange(next);
    setErrors([]);
  };

  const btn =
    "flex h-10 w-full items-center justify-center gap-2 rounded-[8px] border border-[#ACACAC] bg-white px-3 text-[12px] font-medium text-black transition-colors hover:bg-[#F5F5F5] disabled:cursor-not-allowed disabled:opacity-50 sm:text-[13px]";

  return (
    <div className="flex flex-col gap-[10px]">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[12px] font-medium text-black sm:text-[14px]">
          {label}
          {required && <span className="ml-0.5 text-red-500">*</span>}
        </p>
        <span className="text-[11px] text-[#848484]">
          {urls.length}/{maxFiles}
        </span>
      </div>

      {/* Hidden inputs: camera (rear camera on phones) + gallery/files */}
      <input
        ref={cameraRef}
        type="file"
        accept={ACCEPT}
        capture="environment"
        className="hidden"
        onChange={onPick}
      />
      <input
        ref={galleryRef}
        type="file"
        accept={ACCEPT}
        multiple
        className="hidden"
        onChange={onPick}
      />

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          className={btn}
          disabled={full}
          onClick={() => cameraRef.current?.click()}
        >
          <Camera className="size-4 shrink-0" />
          Take Photo
        </button>
        <button
          type="button"
          className={btn}
          disabled={full}
          onClick={() => galleryRef.current?.click()}
        >
          <ImagePlus className="size-4 shrink-0" />
          Upload
        </button>
      </div>

      <p className="text-[11px] leading-[1.3] text-[#848484]">
        JPG / JPEG only, max {maxSizeMB} MB each, up to {maxFiles} images.
      </p>

      {(urls.length > 0 || uploadingCount > 0) && (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {urls.map((url, idx) => (
            <div
              key={`${url}-${idx}`}
              className="relative aspect-square overflow-hidden rounded-[8px] border border-[#ACACAC] bg-white"
            >
              <a href={url} target="_blank" rel="noopener noreferrer">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={url}
                  alt={`Hard copy ${idx + 1}`}
                  className="size-full object-cover"
                />
              </a>
              {!disabled && (
                <button
                  type="button"
                  aria-label={`Remove image ${idx + 1}`}
                  onClick={() => removeAt(idx)}
                  className="absolute right-1 top-1 flex size-6 items-center justify-center rounded-full bg-black/70 text-white"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>
          ))}

          {Array.from({ length: uploadingCount }).map((_, i) => (
            <div
              key={`loading-${i}`}
              className="flex aspect-square items-center justify-center rounded-[8px] border border-dashed border-[#ACACAC] bg-[#E3E3E3]"
            >
              <Loader2 className="size-5 animate-spin text-[#585858]" />
            </div>
          ))}
        </div>
      )}

      {errors.map((m, i) => (
        <p key={i} className="text-[11px] leading-[1.3] text-red-500">
          {m}
        </p>
      ))}
      {fieldState.error?.message && (
        <p className="text-[11px] leading-[1.3] text-red-500">
          {fieldState.error.message}
        </p>
      )}
    </div>
  );
}
