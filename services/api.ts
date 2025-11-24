import { PackageData, DocumentData, SignRequest } from '../types';
import { USE_MOCK_DATA, API_BASE_URL } from '../constants';

// Mock Data для тестирования UI
const MOCK_PACKAGES: PackageData[] = [
  {
    id: 'pkg_001',
    title: 'Договор поставки №123',
    createdAt: '2023-10-27',
    status: 'pending',
    documents: [
      { id: 'doc_1', title: 'PO Основной договор.pdf', type: 'pdf', status: 'unsigned' },
      { id: 'doc_2', title: 'PO Приложение А.pdf', type: 'pdf', status: 'unsigned' }
    ]
  },
  {
    id: 'pkg_002',
    title: 'PO 123-456123-25',
    createdAt: '2023-10-26',
    status: 'completed',
    documents: [
      { id: 'doc_3', title: 'Акт.pdf', type: 'pdf', status: 'signed' }
    ]
  }
];

export const fetchPackages = async (): Promise<PackageData[]> => {
  if (USE_MOCK_DATA) {
    return new Promise(resolve => setTimeout(() => resolve(MOCK_PACKAGES), 500));
  }
  
  const response = await fetch(`${API_BASE_URL}/package?organization=true`);
  if (!response.ok) throw new Error('Ошибка загрузки пакетов: ' + response.statusText);
  return response.json();
};

export const fetchPackageDetails = async (packageId: string): Promise<PackageData> => {
  if (USE_MOCK_DATA) {
    const pkg = MOCK_PACKAGES.find(p => p.id === packageId);
    if (!pkg) throw new Error('Пакет не найден');
    return new Promise(resolve => setTimeout(() => resolve(pkg), 500));
  }

  const response = await fetch(`${API_BASE_URL}/package/${packageId}`);
  if (!response.ok) throw new Error('Ошибка загрузки пакета: ' + response.statusText);
  return response.json();
};

export const fetchDocumentDataBase64 = async (docId: string): Promise<string> => {
  if (USE_MOCK_DATA) {
    // Возвращаем пустой Base64 PDF для теста
    return new Promise(resolve => setTimeout(() => resolve("JVBERi0xLjcKCjEgMCBvYmogICUgZW50cnkgcG9pbnQKPDwKICAvVHlwZSAvQ2F0YWxvZwogIC9QYWdlcyAyIDAgUgo+PgplbmRvYmoKCjIgMCBvYmoKPDwKICAvVHlwZSAvUGFnZXwKICAvTWVkaWFCb3ggWyAwIDAgMjAwIDIwMCBdCiAgL0NvdW50IDEKICAvS2lkcyBbIDMgMCBSIF0KPj4KZW5kb2JqCgozIDAgb2JqCjw8CiAgL1R5cGUgL1BhZ2UKICAvUGFyZW50IDIgMCBSC4gIC9SZXNvdXJjZXMgPDwKICAgIC9Gb250IDw8CiAgICAgIC9GMSA0IDAgUgogICAgPj4KICA+PgogIC9Db250ZW50cyA1IDAgUgo+PgplbmRvYmoKCjQgMCBvYmoKPDwKICAvVHlwZSAvRm9udAogIC9TdWJ0eXBlIC9UeXBlMQogIC9CYXNlRm9udCAvVGltZXMtUm9tYW4KPj4KZW5kb2JqCgo1IDAgb2JqCjw8IC9MZW5ndGggNDQgPj4Kc3RyZWFtCkJUCjcwIDUwIFRECi9GMSAxMiBUZgooSGVsbG8sIHdvcmxkISkgVGoKRVQKZW5kc3RyZWFtCmVuZG9iagoKeHJlZgowIDYKMDAwMDAwMDAwMCA2NTUzNSBmIAowMDAwMDAwMDEwIDAwMDAwIG4gCjAwMDAwMDAwNjAgMDAwMDAgbiAKMDAwMDAwMDE1NyAwMDAwMCBuIAowMDAwMDAwMjU1IDAwMDAwIG4gCjAwMDAwMDAzNDQgMDAwMDAgbiAKdHJhaWxlcgo8PAogIC9TaXplIDYKICAvUm9vdCAxIDAgUgo+PgpzdGFydHhyZWYKNDQ5CiUlRU9GCg=="), 500));
  }

  // GET /api/{id}/data
  const response = await fetch(`${API_BASE_URL}/${docId}/data`);
  if (!response.ok) throw new Error('Ошибка загрузки данных документа: ' + response.statusText);
  const blob = await response.blob();
  
  // Convert blob to base64
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        const base64 = reader.result.split(',')[1];
        resolve(base64);
      } else {
        reject(new Error("Не удалось прочитать файл как base64"));
      }
    };
    // Fix: Pass an Error object, NOT the Event object, to avoid [object Object]
    reader.onerror = () => {
        reject(new Error("Ошибка чтения файла: " + (reader.error?.message || "Unknown FileReader error")));
    };
    reader.readAsDataURL(blob);
  });
};

export const sendSignatures = async (payload: SignRequest): Promise<boolean> => {
  if (USE_MOCK_DATA) {
    console.log("Mock sending signatures:", payload);
    return new Promise(resolve => setTimeout(() => resolve(true), 1000));
  }

  const response = await fetch(`${API_BASE_URL}/package/${payload.packageId}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Ошибка отправки подписей: ${errorText || response.statusText}`);
  }
  return true;
};