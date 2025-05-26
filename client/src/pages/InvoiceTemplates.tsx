import React from 'react';
import InvoiceTemplateList from '../components/invoice/InvoiceTemplateList';
import { Layout } from '../components/Layout';

const InvoiceTemplates: React.FC = () => {
  return (
    <Layout>
      <InvoiceTemplateList />
    </Layout>
  );
};

export default InvoiceTemplates;
