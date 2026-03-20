import { useState, useCallback } from 'react';
import { supabase } from '../lib/supabase';

export interface UploadProgress {
  fileName: string;
  progress: number;
  status: 'idle' | 'uploading' | 'success' | 'error';
  error?: string;
  url?: string;
}

interface UseFileUploadOptions {
  bucket: string;
  folder?: string;
  maxSizeMB?: number;
  allowedTypes?: string[];
  onSuccess?: (url: string, file: File) => void;
  onError?: (error: Error, file: File) => void;
}

export function useFileUpload(options: UseFileUploadOptions) {
  const {
    bucket,
    folder = '',
    maxSizeMB = 10,
    allowedTypes = [],
    onSuccess,
    onError,
  } = options;

  const [uploadProgress, setUploadProgress] = useState<Record<string, UploadProgress>>({});
  const [isUploading, setIsUploading] = useState(false);

  const validateFile = useCallback(
    (file: File): string | null => {
      const fileSizeMB = file.size / (1024 * 1024);
      if (fileSizeMB > maxSizeMB) {
        return `File size exceeds ${maxSizeMB}MB limit`;
      }

      if (allowedTypes.length > 0) {
        const fileType = file.type;
        const fileExtension = file.name.split('.').pop()?.toLowerCase();

        const isAllowed = allowedTypes.some(
          (type) =>
            fileType.includes(type) ||
            (fileExtension && type.includes(fileExtension))
        );

        if (!isAllowed) {
          return `File type not allowed. Allowed types: ${allowedTypes.join(', ')}`;
        }
      }

      return null;
    },
    [maxSizeMB, allowedTypes]
  );

  const uploadFile = useCallback(
    async (file: File): Promise<string | null> => {
      const validationError = validateFile(file);
      if (validationError) {
        setUploadProgress((prev) => ({
          ...prev,
          [file.name]: {
            fileName: file.name,
            progress: 0,
            status: 'error',
            error: validationError,
          },
        }));
        if (onError) {
          onError(new Error(validationError), file);
        }
        return null;
      }

      setIsUploading(true);
      setUploadProgress((prev) => ({
        ...prev,
        [file.name]: {
          fileName: file.name,
          progress: 0,
          status: 'uploading',
        },
      }));

      try {
        const fileName = `${folder ? folder + '/' : ''}${Date.now()}-${file.name}`;

        setUploadProgress((prev) => ({
          ...prev,
          [file.name]: {
            ...prev[file.name],
            progress: 50,
          },
        }));

        const { data, error } = await supabase.storage
          .from(bucket)
          .upload(fileName, file, {
            cacheControl: '3600',
            upsert: false,
          });

        if (error) throw error;

        const { data: urlData } = supabase.storage
          .from(bucket)
          .getPublicUrl(data.path);

        const publicUrl = urlData.publicUrl;

        setUploadProgress((prev) => ({
          ...prev,
          [file.name]: {
            fileName: file.name,
            progress: 100,
            status: 'success',
            url: publicUrl,
          },
        }));

        if (onSuccess) {
          onSuccess(publicUrl, file);
        }

        return publicUrl;
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : 'Upload failed';

        setUploadProgress((prev) => ({
          ...prev,
          [file.name]: {
            fileName: file.name,
            progress: 0,
            status: 'error',
            error: errorMessage,
          },
        }));

        if (onError) {
          onError(
            error instanceof Error ? error : new Error(errorMessage),
            file
          );
        }

        return null;
      } finally {
        setIsUploading(false);
      }
    },
    [bucket, folder, validateFile, onSuccess, onError]
  );

  const uploadMultiple = useCallback(
    async (files: FileList | File[]): Promise<(string | null)[]> => {
      setIsUploading(true);

      const fileArray = Array.from(files);
      const uploadPromises = fileArray.map((file) => uploadFile(file));

      try {
        const results = await Promise.all(uploadPromises);
        return results;
      } finally {
        setIsUploading(false);
      }
    },
    [uploadFile]
  );

  const clearProgress = useCallback(() => {
    setUploadProgress({});
  }, []);

  const clearFileProgress = useCallback((fileName: string) => {
    setUploadProgress((prev) => {
      const newProgress = { ...prev };
      delete newProgress[fileName];
      return newProgress;
    });
  }, []);

  return {
    uploadFile,
    uploadMultiple,
    uploadProgress,
    isUploading,
    clearProgress,
    clearFileProgress,
  };
}
