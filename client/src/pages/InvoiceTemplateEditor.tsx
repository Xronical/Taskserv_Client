import React from 'react';
import InvoiceTemplateEditor from '../components/invoice/InvoiceTemplateEditor';
import { Layout } from '../components/Layout';

const InvoiceTemplateEditorPage: React.FC = () => {
  return (
    <Layout>
      <InvoiceTemplateEditor />
    </Layout>
  );
};

export default InvoiceTemplateEditorPage;
