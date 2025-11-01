export enum ScreenColorMode {
  BlackAndWhite = 'black-white'
}

export interface Resolution {
  width: number;
  height: number;
}

export interface CropSettings {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Frame {
  id: string;
  name: string;
  description: string | null;
  resolution: Resolution;
  colorMode: ScreenColorMode;
  assignedPhotoId: string | null;
  cropSettings: CropSettings | null;
  convertedPhotoPath: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface FrameDerived extends Frame {
  photoUrl: string;
  hasConvertedPhoto: boolean;
}

export interface FrameCreatePayload {
  name: string;
  description?: string | null;
  resolution: Resolution;
  colorMode?: ScreenColorMode;
  assignedPhotoId?: string | null;
  cropSettings?: CropSettings | null;
}

export type FrameUpdatePayload = Partial<Omit<FrameCreatePayload, 'resolution'>> & {
  resolution?: Resolution;
};

export interface Photo {
  id: string;
  originalFilename: string;
  storedFilename: string;
  mimeType: string;
  size: number;
  width: number | null;
  height: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface PhotoDerived extends Photo {
  downloadUrl: string;
}
