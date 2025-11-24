import React, { useState } from 'react';
import Layout from './components/Layout';
import PackageList from './pages/PackageList';
import PackageDetail from './pages/PackageDetail';

const App: React.FC = () => {
  const [selectedPackageId, setSelectedPackageId] = useState<string | null>(null);

  return (
    <Layout>
      {selectedPackageId ? (
        <PackageDetail 
          packageId={selectedPackageId} 
          onBack={() => setSelectedPackageId(null)} 
        />
      ) : (
        <PackageList 
          onSelectPackage={(id) => setSelectedPackageId(id)} 
        />
      )}
    </Layout>
  );
};

export default App;