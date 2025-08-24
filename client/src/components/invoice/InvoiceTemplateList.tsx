import React, { useState, useEffect } from 'react';
import { useHistory } from 'react-router-dom';
import { Card, Button, Table, LoadingSpinner } from '../../components';
import { toast } from 'react-toastify';
import { api } from '../../utils/apiConfig';
import { formatDate } from '../../utils/formatters';

interface InvoiceTemplate {
  id: number;
  name: string;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

const InvoiceTemplateList: React.FC = () => {
  const history = useHistory();
  const [templates, setTemplates] = useState<InvoiceTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchTemplates = async () => {
      setLoading(true);
      setError(null);
      
      try {
        const response = await api.get('/invoice-templates');
        setTemplates(response.data);
      } catch (err: any) {
        setError(err.response?.data?.message || 'Failed to load templates');
        toast.error('Error loading templates');
      } finally {
        setLoading(false);
      }
    };
    
    fetchTemplates();
  }, []);

  const handleCreateTemplate = () => {
    history.push('/invoice-templates/new');
  };

  const handleEditTemplate = (id: number) => {
    history.push(`/invoice-templates/${id}/edit`);
  };

  const handleDuplicateTemplate = async (id: number) => {
    try {
      const response = await api.post(`/invoice-templates/${id}/duplicate`);
      toast.success('Template duplicated successfully');
      
      // Add the new template to the list
      setTemplates(prev => [...prev, response.data]);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Error duplicating template');
    }
  };

  const handleDeleteTemplate = async (id: number) => {
    if (!window.confirm('Are you sure you want to delete this template?')) return;
    
    try {
      await api.delete(`/invoice-templates/${id}`);
      toast.success('Template deleted successfully');
      
      // Remove the template from the list
      setTemplates(prev => prev.filter(template => template.id !== id));
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Error deleting template');
    }
  };

  const handleSetDefault = async (id: number) => {
    try {
      await api.put(`/invoice-templates/${id}/set-default`);
      toast.success('Default template updated');
      
      // Update the templates list to reflect the new default
      setTemplates(prev => prev.map(template => ({
        ...template,
        isDefault: template.id === id
      })));
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Error setting default template');
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Invoice Templates</h1>
        <Button 
          variant="primary" 
          onClick={handleCreateTemplate}
        >
          Create Template
        </Button>
      </div>
      
      {error && (
        <div className="bg-red-100 border-l-4 border-red-500 text-red-700 p-4 mb-4">
          <p>{error}</p>
        </div>
      )}
      
      <Card className="p-6">
        {templates.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-gray-500 mb-4">No invoice templates found</p>
            <Button variant="secondary" onClick={handleCreateTemplate}>
              Create Your First Template
            </Button>
          </div>
        ) : (
          <Table
            columns={[
              { header: 'Name', accessor: (template) => template.name },
              { 
                header: 'Default', 
                accessor: (template) => template.isDefault ? (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                    Default
                  </span>
                ) : (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => handleSetDefault(template.id)}
                  >
                    Set as Default
                  </Button>
                )
              },
              { header: 'Created', accessor: (template) => formatDate(template.createdAt) },
              { header: 'Last Updated', accessor: (template) => formatDate(template.updatedAt) },
              {
                header: 'Actions',
                accessor: (template) => (
                  <div className="flex space-x-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => handleEditTemplate(template.id)}
                    >
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => handleDuplicateTemplate(template.id)}
                    >
                      Duplicate
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => handleDeleteTemplate(template.id)}
                      disabled={template.isDefault}
                    >
                      Delete
                    </Button>
                  </div>
                )
              }
            ]}
            data={templates}
          />
        )}
      </Card>
    </div>
  );
};

export default InvoiceTemplateList;
