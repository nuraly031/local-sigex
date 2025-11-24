import React, { useEffect, useState } from 'react';
import { fetchPackages } from '../services/api';
import { PackageData } from '../types';

interface PackageListProps {
  onSelectPackage: (id: string) => void;
}

const PackageList: React.FC<PackageListProps> = ({ onSelectPackage }) => {
  const [packages, setPackages] = useState<PackageData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadPackages();
  }, []);

  const loadPackages = async () => {
    try {
      setLoading(true);
      const data = await fetchPackages();
      setPackages(data);
    } catch (err) {
      setError('Не удалось загрузить список пакетов');
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="p-10 text-center text-gray-500">Загрузка...</div>;
  if (error) return <div className="p-10 text-center text-red-500">{error}</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">Мои документы</h1>
        <button 
          onClick={loadPackages} 
          className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-md text-sm transition"
        >
          Обновить
        </button>
      </div>

      <div className="bg-white shadow overflow-hidden sm:rounded-md">
        <ul className="divide-y divide-gray-200">
          {packages.length === 0 ? (
            <li className="p-4 text-center text-gray-500">Нет документов</li>
          ) : (
            packages.map((pkg) => (
              <li key={pkg.id}>
                <button
                  onClick={() => onSelectPackage(pkg.id)}
                  className="block hover:bg-gray-50 w-full text-left focus:outline-none transition duration-150 ease-in-out"
                >
                  <div className="px-4 py-4 sm:px-6">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium text-blue-600 truncate">{pkg.title}</p>
                      <div className="ml-2 flex-shrink-0 flex">
                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                          pkg.status === 'completed' 
                            ? 'bg-green-100 text-green-800' 
                            : 'bg-yellow-100 text-yellow-800'
                        }`}>
                          {pkg.status === 'completed' ? 'Подписан' : 'Ожидает подписи'}
                        </span>
                      </div>
                    </div>
                    <div className="mt-2 sm:flex sm:justify-between">
                      <div className="sm:flex">
                        <p className="flex items-center text-sm text-gray-500">
                          Документов: {pkg.documents.length}
                        </p>
                      </div>
                      <div className="mt-2 flex items-center text-sm text-gray-500 sm:mt-0">
                        <p>
                          Создан: {pkg.createdAt}
                        </p>
                      </div>
                    </div>
                  </div>
                </button>
              </li>
            ))
          )}
        </ul>
      </div>
    </div>
  );
};

export default PackageList;
