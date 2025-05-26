import React from 'react';
import InvoiceEditor from '../components/invoice/InvoiceEditor';

const InvoiceEditorPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-gray-50 w-full">
      <InvoiceEditor />
    </div>
  );
};

export default InvoiceEditorPage;
