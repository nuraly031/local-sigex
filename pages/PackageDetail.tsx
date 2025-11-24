import React, { useEffect, useState } from 'react';
import { fetchPackageDetails, fetchDocumentDataBase64, sendSignatures } from '../services/api';
import { ncaLayerService } from '../services/ncalayerService';
import { PackageData, NcaLayerStatus } from '../types';

interface PackageDetailProps {
  packageId: string;
  onBack: () => void;
}

const PackageDetail: React.FC<PackageDetailProps> = ({ packageId, onBack }) => {
  const [pkg, setPkg] = useState<PackageData | null>(null);
  const [loading, setLoading] = useState(true);
  const [signing, setSigning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [ncaStatus, setNcaStatus] = useState<NcaLayerStatus>(NcaLayerStatus.DISCONNECTED);

  useEffect(() => {
    loadData();
    ncaLayerService.setStatusCallback(setNcaStatus);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [packageId]);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await fetchPackageDetails(packageId);
      setPkg(data);
    } catch (err: any) {
      setError(err.message || 'Ошибка загрузки данных пакета');
    } finally {
      setLoading(false);
    }
  };

  const handleSign = async () => {
    if (!pkg) return;
    
    // Строгая проверка перед началом
    if (!ncaLayerService.isConnected) {
        setError('NCALayer не подключен. Пожалуйста, запустите NCALayer и дождитесь зеленого индикатора.');
        return;
    }

    setSigning(true);
    setError(null);
    setSuccessMsg(null);

    try {
      const signatures = [];

      for (const doc of pkg.documents) {
        if (doc.status === 'signed') continue;

        // 1. Получаем данные
        const base64Data = await fetchDocumentDataBase64(doc.id);
        
        // 2. Подписываем
        try {
             const signature = await ncaLayerService.signBase64(base64Data);
             signatures.push({
                documentId: doc.id,
                signature: signature
             });
        } catch (signErr: any) {
            // Конвертируем ошибку в строку, чтобы избежать [object Object]
            const msg = signErr instanceof Error ? signErr.message : String(signErr);
            throw new Error(`Не удалось подписать документ "${doc.title}": ${msg}`);
        }
      }

      if (signatures.length === 0) {
        setSuccessMsg('Все документы уже подписаны.');
        setSigning(false);
        return;
      }

      // 3. Отправка на бэкенд
      await sendSignatures({
        packageId: pkg.id,
        signatures: signatures
      });

      setSuccessMsg('Документы успешно подписаны!');
      await loadData();

    } catch (e: any) {
      console.error('Ошибка в процессе подписания:', e);
      
      let errorText = 'Произошла неизвестная ошибка при подписании';
      if (e instanceof Error) {
        errorText = e.message;
      } else if (typeof e === 'string') {
        errorText = e;
      } else if (e && typeof e === 'object') {
        // Если вдруг все-таки пришел объект
        errorText = JSON.stringify(e);
        if (errorText === '{}') errorText = 'Ошибка соединения (возможно, NCALayer или сервер недоступен).';
      }
      
      setError(errorText);
    } finally {
      setSigning(false);
    }
  };

  if (loading) return <div className="p-10 text-center">Загрузка деталей...</div>;
  if (!pkg) return <div className="p-10 text-center text-red-500">Пакет не найден</div>;

  const isReadyToSign = ncaStatus === NcaLayerStatus.CONNECTED;

  return (
    <div className="space-y-6">
      <button 
        onClick={onBack}
        className="text-blue-600 hover:text-blue-800 flex items-center text-sm font-medium mb-4"
      >
        &larr; Назад к списку
      </button>

      <div className="bg-white shadow rounded-lg p-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">{pkg.title}</h2>
        <div className="flex items-center text-sm text-gray-500 space-x-4">
          <span>ID: {pkg.id}</span>
          <span>Дата: {pkg.createdAt}</span>
          <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
            pkg.status === 'completed' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
          }`}>
            {pkg.status === 'completed' ? 'Завершен' : 'В работе'}
          </span>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border-l-4 border-red-500 p-4">
          <p className="text-red-700 font-medium">Ошибка</p>
          <p className="text-red-600 text-sm mt-1 whitespace-pre-wrap">{error}</p>
        </div>
      )}
      {successMsg && (
        <div className="bg-green-50 border-l-4 border-green-500 p-4">
          <p className="text-green-700 font-medium">Успешно</p>
          <p className="text-green-600 text-sm mt-1">{successMsg}</p>
        </div>
      )}
      
      {!isReadyToSign && pkg.status !== 'completed' && (
          <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4">
            <div className="flex">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <p className="text-sm text-yellow-700">
                  Для подписания документов необходимо запустить <b>NCALayer</b>. 
                  <br/>Если он запущен, дождитесь подключения (зеленый индикатор вверху).
                </p>
              </div>
            </div>
          </div>
      )}

      <div className="bg-white shadow rounded-lg overflow-hidden">
        <div className="px-4 py-5 border-b border-gray-200 sm:px-6">
          <h3 className="text-lg leading-6 font-medium text-gray-900">Состав пакета</h3>
        </div>
        <ul className="divide-y divide-gray-200">
          {pkg.documents.map((doc) => (
            <li key={doc.id} className="px-4 py-4 sm:px-6 hover:bg-gray-50 transition">
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <svg className="h-8 w-8 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-900">{doc.title}</p>
                    <p className="text-sm text-gray-500 uppercase">{doc.type}</p>
                  </div>
                </div>
                <div>
                   {doc.status === 'signed' ? (
                     <span className="flex items-center text-green-600 text-sm font-medium">
                       <svg className="w-5 h-5 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                         <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                       </svg>
                       Подписан
                     </span>
                   ) : (
                     <span className="text-gray-400 text-sm">Не подписан</span>
                   )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex justify-end pt-4">
        {pkg.status !== 'completed' && (
          <button
            onClick={handleSign}
            disabled={signing || !isReadyToSign}
            className={`inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md shadow-sm text-white ${
              signing || !isReadyToSign 
                ? 'bg-gray-400 cursor-not-allowed' 
                : 'bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500'
            }`}
          >
            {signing ? (
              <>
                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Подписание...
              </>
            ) : (
              'Подписать пакет'
            )}
          </button>
        )}
      </div>
    </div>
  );
};

export default PackageDetail;