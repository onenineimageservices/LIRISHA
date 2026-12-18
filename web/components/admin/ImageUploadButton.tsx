"use client";

import React, { useState, useRef } from "react";
import { uploadToCloudinary } from "@/lib/cloudinary/client";

interface ImageUploadButtonProps {
  currentValue?: string;
  onUploadSuccess: (url: string) => void;
  onUploadError?: (error: string) => void;
  folder?: string;
  label?: string;
  buttonText?: string;
  className?: string;
}

export const ImageUploadButton: React.FC<ImageUploadButtonProps> = ({
  currentValue = "",
  onUploadSuccess,
  onUploadError,
  folder = "photos",
  label = "Upload Image",
  buttonText,
  className = "",
}) => {
  const displayLabel = buttonText || label;
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setError(null);

    const res = await uploadToCloudinary(file, folder, "admin");
    setUploading(false);

    if (res.error) {
      setError(res.error);
      onUploadError?.(res.error);
    } else if (res.url) {
      onUploadSuccess(res.url);
    }

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <div className={`inline-flex flex-col gap-1 ${className}`}>
      <div className="flex items-center gap-2">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,.ico,.svg"
          className="hidden"
          onChange={handleFileChange}
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="px-3 py-1.5 rounded-lg bg-[#FAF5FB] hover:bg-[#F3E8F6] text-[#331638] text-xs font-semibold border border-[#E5D4E8] inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
        >
          <i className={`fa-solid ${uploading ? "fa-spinner fa-spin" : "fa-cloud-arrow-up"}`}></i>
          <span>{uploading ? "Uploading..." : displayLabel}</span>
        </button>
        {currentValue && (
          <a
            href={currentValue}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[11px] text-gray-500 hover:text-[#331638] underline truncate max-w-[200px]"
            title={currentValue}
          >
            Preview
          </a>
        )}
      </div>
      {error && <span className="text-[11px] text-red-500">{error}</span>}
    </div>
  );
};
