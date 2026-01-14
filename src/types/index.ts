// Type definitions for the app

export interface VideoFile {
  path: string;
  name?: string;
  size?: number;
  type?: string;
}

export interface UploadResponse {
  success: boolean;
  message?: string;
  videoUrl?: string;
}

