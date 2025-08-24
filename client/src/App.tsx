import React from 'react';
import { BrowserRouter as Router, Route, Switch, Redirect } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { ProtectedRoute } from './components/ProtectedRoute';
import LocationTracker from './components/LocationTracker';
import LoginPage from './pages/Login';
import RegisterPage from './pages/Register';
import DashboardPage from './pages/Dashboard';
import CalendarPage from './pages/CalendarPage';
import ClientsPage from './pages/Clients';
import ClientDetails from './pages/ClientDetails';
import JobsPage from './pages/Jobs';
import JobDetails from './pages/JobDetails';
import NewJobPage from './pages/NewJob';
import EstimatesPage from './pages/Estimates';
import EstimateDetail from './pages/EstimateDetail';
import InvoicesPage from './pages/Invoices';
import InvoiceList from './pages/InvoiceList';
import InvoiceDetailPage from './pages/InvoiceDetail';
import InvoiceEditorPage from './pages/InvoiceEditor';
import InvoiceTemplates from './pages/InvoiceTemplates';
import InvoiceTemplateEditor from './pages/InvoiceTemplateEditor';
import InvoiceEmailPage from './pages/InvoiceEmail';
import EstimateEmailPage from './pages/EstimateEmail';
import LeadsPage from './pages/Leads';
import PricebookPage from './pages/Pricebook';
import InventoryPage from './pages/Inventory';
import ReportsPage from './pages/Reports';
import UserSettingsPage from './pages/UserSettingsPage';
import Settings from './pages/Settings';
import TaxSettings from './pages/TaxSettings';
import TaxReport from './pages/reports/TaxReport';
import PaymentsReport from './pages/reports/PaymentsReport';
import SalesReport from './pages/reports/SalesReport';
import ItemsServicesReport from './pages/reports/ItemsServicesReport';
import ActivityReport from './pages/reports/ActivityReport';
import AuditLogPage from './pages/AuditLogPage';
import TechnicianMapPage from './pages/TechnicianMapPage';

const App: React.FC = () => {
  return (
    <Router>
      <ToastContainer
        position="top-center"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="light"
      />
      <LocationTracker>
        <Switch>
        <Route path="/login" component={LoginPage} />
        <Route path="/register" component={RegisterPage} />
        <ProtectedRoute path="/dashboard" component={DashboardPage} />
        <ProtectedRoute path="/calendar" component={CalendarPage} />
        <ProtectedRoute path="/clients/:clientNumber" component={ClientDetails} />
        <ProtectedRoute path="/clients" component={ClientsPage} />
        <ProtectedRoute path="/jobs/new" component={NewJobPage} />
        <ProtectedRoute path="/jobs/:jobNumber" component={JobDetails} />
        <ProtectedRoute path="/jobs" component={JobsPage} />
        <ProtectedRoute path="/estimates/new" component={EstimateDetail} />
        <ProtectedRoute path="/estimates/:id/email" component={EstimateEmailPage} />
        <ProtectedRoute path="/estimates/:id" component={EstimateDetail} />
        <ProtectedRoute path="/estimates" exact component={EstimatesPage} />
        <ProtectedRoute path="/invoices/new" component={InvoiceEditorPage} />
        <ProtectedRoute path="/invoices/:id/edit" component={InvoiceEditorPage} />
        <ProtectedRoute path="/invoices/:id/email" component={InvoiceEmailPage} />
        <ProtectedRoute path="/invoices/:id" component={InvoiceDetailPage} />
        <ProtectedRoute path="/invoices" exact component={InvoicesPage} />
        <ProtectedRoute path="/invoice-templates/new" component={InvoiceTemplateEditor} />
        <ProtectedRoute path="/invoice-templates/:id/edit" component={InvoiceTemplateEditor} />
        <ProtectedRoute path="/invoice-templates" component={InvoiceTemplates} />
        <ProtectedRoute path="/leads" component={LeadsPage} />
        <ProtectedRoute path="/pricebook" component={PricebookPage} />
        <ProtectedRoute path="/inventory" component={InventoryPage} />
        <ProtectedRoute path="/reports/tax" component={TaxReport} />
        <ProtectedRoute path="/reports/payment" component={PaymentsReport} />
        <ProtectedRoute path="/reports/sales" component={SalesReport} />
        <ProtectedRoute path="/reports/items" component={ItemsServicesReport} />
        <ProtectedRoute path="/reports/activity" component={ActivityReport} />
        <ProtectedRoute path="/reports" exact component={ReportsPage} />
        <ProtectedRoute path="/user-settings/:id" component={UserSettingsPage} />
        <ProtectedRoute path="/settings" component={Settings} />
        <ProtectedRoute path="/tax-settings" component={TaxSettings} />
        <ProtectedRoute path="/audit-logs" component={AuditLogPage} />
        <ProtectedRoute path="/technician-map" component={TechnicianMapPage} />
        <ProtectedRoute path="/" exact component={DashboardPage} />
        <Redirect to="/dashboard" />
      </Switch>
      </LocationTracker>
    </Router>
  );
};

export default App;