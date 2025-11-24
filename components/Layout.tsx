import React, { useState, useEffect } from 'react';
import { ncaLayerService } from '../services/ncalayerService';
import { NcaLayerStatus } from '../types';

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const [ncaStatus, setNcaStatus] = useState<NcaLayerStatus>(NcaLayerStatus.CONNECTING);

  useEffect(() => {
    ncaLayerService.setStatusCallback(setNcaStatus);
  }, []);

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <span className="text-xl font-bold text-blue-600">SigexClient</span>
            </div>
            <div className="flex items-center space-x-4">
              <div className="flex items-center text-sm">
                <span className="mr-2 text-gray-500">NCALayer:</span>
                {ncaStatus === NcaLayerStatus.CONNECTED && (
                  <span className="text-green-600 font-medium flex items-center">
                    <span className="w-2 h-2 bg-green-500 rounded-full mr-1"></span> Подключен
                  </span>
                )}
                {ncaStatus === NcaLayerStatus.CONNECTING && (
                  <span className="text-yellow-600 font-medium">Подключение...</span>
                )}
                {(ncaStatus === NcaLayerStatus.DISCONNECTED || ncaStatus === NcaLayerStatus.ERROR) && (
                  <span className="text-red-600 font-medium flex items-center">
                     <span className="w-2 h-2 bg-red-500 rounded-full mr-1"></span> Не доступен
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-grow bg-gray-50">
        <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
          {children}
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 mt-auto">
        <div className="max-w-7xl mx-auto py-4 px-4 sm:px-6 lg:px-8 text-center text-gray-400 text-sm">
          &copy; {new Date().getFullYear()} Интеграция Sigex + Laravel + React
        </div>
      </footer>
    </div>
  );
};

export default Layout;
