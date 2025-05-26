import React from 'react';
import { Layout } from '../components/Layout';
import InvoiceDetail from '../components/invoice/InvoiceDetail';

const InvoiceDetailPage: React.FC = () => {
  return (
    <Layout>
      <InvoiceDetail />
    </Layout>
  );
};

export default InvoiceDetailPage;
