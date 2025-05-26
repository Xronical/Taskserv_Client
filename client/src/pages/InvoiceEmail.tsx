import React from 'react';
import InvoiceEmail from '../components/invoice/InvoiceEmail';
import { Layout } from '../components/Layout';

const InvoiceEmailPage: React.FC = () => {
  return (
    <Layout>
      <InvoiceEmail />
    </Layout>
  );
};

export default InvoiceEmailPage;
