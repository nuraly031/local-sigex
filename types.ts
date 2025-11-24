export interface DocumentData {
  id: string; // уникальный идентификатор документа
  title: string;
  type: string; // например 'pdf'
  status: 'signed' | 'unsigned';
  dataUrl?: string; // Ссылка на скачивание/просмотр
}

export interface PackageData {
  id: string;
  title: string;
  createdAt: string;
  status: 'pending' | 'completed';
  documents: DocumentData[];
}

export interface SignatureInfo {
  signer: string;
  date: string;
  valid: boolean;
}

export enum NcaLayerStatus {
  DISCONNECTED = 'DISCONNECTED',
  CONNECTING = 'CONNECTING',
  CONNECTED = 'CONNECTED',
  ERROR = 'ERROR'
}

export interface SignRequest {
  packageId: string;
  signatures: {
    documentId: string;
    signature: string; // CMS signature format
  }[];
}
