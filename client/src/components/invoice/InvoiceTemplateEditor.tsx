import React, { useState, useEffect } from 'react';
import { useParams, useHistory } from 'react-router-dom';
import { Card, Button, Input, LoadingSpinner } from '../../components';
import { toast } from 'react-toastify';
import { api } from '../../utils/apiConfig';

interface InvoiceTemplate {
  id?: number;
  name: string;
  content: string;
  parsedContent?: Record<string, any>;  // Used for JSON data
  isDefault: boolean;
  headerHtml?: string;
  footerHtml?: string;
  cssStyles?: string;
  companyId: number;
}

const InvoiceTemplateEditor: React.FC = () => {
  const { id } = useParams<{ id?: string }>();
  const history = useHistory();
  const isEditing = !!id;

  // State
  const [template, setTemplate] = useState<InvoiceTemplate>({
    name: '',
    content: '',
    isDefault: false,
    headerHtml: '',
    footerHtml: '',
    cssStyles: '',
    companyId: 0
  });
  const [loading, setLoading] = useState(isEditing);
  const [saving, setSaving] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load template data if editing
  useEffect(() => {
    if (isEditing) {
      const fetchTemplate = async () => {
        try {          const response = await api.get(`/invoice-templates/${id}`);
          const templateData = response.data;
          
          // Extract HTML content from JSON structure
          const content = templateData.content?.template || '';
          const headerHtml = templateData.content?.layout?.header || '';
          const footerHtml = templateData.content?.layout?.footer || '';
          const cssStyles = templateData.content?.layout?.styles || '';

          setTemplate({
            ...templateData,
            content,
            headerHtml,
            footerHtml,
            cssStyles,
          });
        } catch (err: any) {
          setError(err.response?.data?.message || 'Failed to load template');
          toast.error('Error loading template');
        } finally {
          setLoading(false);
        }
      };

      fetchTemplate();
    } else {
      // If creating new, just get company ID
      const fetchCompanyId = async () => {
        try {
          const response = await api.get('/company/current');
          setTemplate(prev => ({ ...prev, companyId: response.data.id }));
        } catch (err) {
          toast.error('Error loading company information');
        } finally {
          setLoading(false);
        }
      };

      fetchCompanyId();
    }
  }, [id, isEditing]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setTemplate(prev => ({ ...prev, [name]: value }));
  };

  const handleCheckboxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, checked } = e.target;
    setTemplate(prev => ({ ...prev, [name]: checked }));
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      // Transform HTML content into a JSON object
      const parsedContent = {
        template: template.content,
        layout: {
          header: template.headerHtml || '',
          footer: template.footerHtml || '',
          styles: template.cssStyles || ''
        }
      };

      const templateData = {
        ...template,
        content: parsedContent // Send content as a JSON object
      };

      if (isEditing) {
        await api.put(`/invoice-templates/${id}`, templateData);
        toast.success('Template updated successfully');
      } else {
        await api.post('/invoice-templates', templateData);
        toast.success('Template created successfully');
      }
      history.push('/invoice-templates');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to save template');
      toast.error('Error saving template');
    } finally {
      setSaving(false);
    }
  };

  const handlePreview = () => {
    setPreviewMode(!previewMode);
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
        <h1 className="text-2xl font-bold">{isEditing ? 'Edit Invoice Template' : 'Create Invoice Template'}</h1>
        <div className="space-x-2">
          <Button 
            variant="secondary" 
            onClick={() => history.push('/invoice-templates')}
          >
            Cancel
          </Button>
          <Button 
            variant="primary" 
            onClick={handlePreview}
          >
            {previewMode ? 'Edit Template' : 'Preview'}
          </Button>          <Button 
            variant="success" 
            onClick={handleSubmit}
            disabled={saving}
            loading={saving}
          >
            Save Template
          </Button>
        </div>
      </div>
      
      {error && (
        <div className="bg-red-100 border-l-4 border-red-500 text-red-700 p-4 mb-4">
          <p>{error}</p>
        </div>
      )}
      
      {previewMode ? (
        <Card className="p-6">
          <h2 className="text-xl font-semibold mb-4">Template Preview</h2>
          <div className="border p-6 rounded-md">            {/* Header */}
            {template.headerHtml && (
              <div className="mb-4" dangerouslySetInnerHTML={{ __html: template.headerHtml }} />
            )}
            
            {/* Main content */}
            {template.content && (
              <div dangerouslySetInnerHTML={{ __html: template.content }} />
            )}
            
            {/* Footer */}
            {template.footerHtml && (
              <div className="mt-4 pt-4 border-t" dangerouslySetInnerHTML={{ __html: template.footerHtml }} />
            )}
          </div>
        </Card>
      ) : (
        <form onSubmit={handleSubmit}>
          <Card className="p-6 mb-6">
            <h2 className="text-xl font-semibold mb-4">Template Details</h2>
            <div className="grid grid-cols-1 gap-4">
              <div>
                <Input
                  label="Template Name"
                  name="name"
                  value={template.name}
                  onChange={handleInputChange}
                  required
                />
              </div>
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="isDefault"
                  name="isDefault"
                  checked={template.isDefault}
                  onChange={handleCheckboxChange}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
                <label htmlFor="isDefault" className="ml-2 block text-sm text-gray-900">
                  Set as Default Template
                </label>
              </div>
            </div>
          </Card>
          
          <Card className="p-6 mb-6">
            <h2 className="text-xl font-semibold mb-4">Header</h2>
            <div>
              <textarea
                name="headerHtml"
                value={template.headerHtml || ''}
                onChange={handleInputChange}
                rows={5}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="<div class='header'>Your HTML header here...</div>"
              />
              <p className="text-sm text-gray-500 mt-1">HTML content for the invoice header</p>
            </div>
          </Card>
          
          <Card className="p-6 mb-6">
            <h2 className="text-xl font-semibold mb-4">Content</h2>
            <div>
              <textarea
                name="content"
                value={template.content}
                onChange={handleInputChange}
                rows={10}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="<div class='invoice-content'>Your HTML template here...</div>"                required
              />
              <p className="text-sm text-gray-500 mt-1">
                Main HTML content for the invoice. You can use placeholders like {'{{'} company.name {'}},'} {'{{'} client.name {'}},'} {'{{'} invoice.total {'}}'}, etc.
              </p>
            </div>
          </Card>
          
          <Card className="p-6 mb-6">
            <h2 className="text-xl font-semibold mb-4">Footer</h2>
            <div>
              <textarea
                name="footerHtml"
                value={template.footerHtml || ''}
                onChange={handleInputChange}
                rows={5}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="<div class='footer'>Your HTML footer here...</div>"
              />
              <p className="text-sm text-gray-500 mt-1">HTML content for the invoice footer</p>
            </div>
          </Card>
          
          <Card className="p-6">
            <h2 className="text-xl font-semibold mb-4">CSS Styles</h2>
            <div>
              <textarea
                name="cssStyles"
                value={template.cssStyles || ''}
                onChange={handleInputChange}
                rows={5}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder=".invoice-header { font-size: 24px; }"
              />
              <p className="text-sm text-gray-500 mt-1">CSS styles for the invoice template</p>
            </div>
          </Card>
        </form>
      )}
    </div>
  );
};

export default InvoiceTemplateEditor;
