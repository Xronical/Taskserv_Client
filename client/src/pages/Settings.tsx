import React from 'react';
import { Link, Route, Switch, useRouteMatch } from 'react-router-dom';
import { Layout } from '../components/Layout';
import JobTypesManager from '../components/JobTypesManager';
import JobSourcesManager from '../components/JobSourcesManager';
import CompanyProfile from '../components/CompanyProfile';
import NumberingSettings from '../components/NumberingSettings';
import FieldValidationManager from '../components/FieldValidationManager';
import Users from './Users';
import {  CogIcon,
  CurrencyDollarIcon,
  UserGroupIcon,
  OfficeBuildingIcon,
  BellIcon,
  DocumentTextIcon,
  TagIcon,
  TemplateIcon,
  ClipboardCheckIcon,
  ChevronRightIcon,
  ExternalLinkIcon,
  HashtagIcon,
} from '@heroicons/react/outline';

const SettingsCard: React.FC<{
  title: string;
  description: string;
  icon: React.ReactNode;
  link: string;
}> = ({ title, description, icon, link }) => {
  return (
    <Link
      to={link}
      className="block p-6 bg-white rounded-lg border border-gray-200 shadow-sm hover:shadow-md transition-shadow"
    >
      <div className="flex items-center">
        <div className="flex-shrink-0 mr-4 p-2 bg-blue-50 rounded-lg">
          <div className="w-6 h-6 text-blue-600">{icon}</div>
        </div>
        <div>
          <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
          <p className="mt-1 text-sm text-gray-600">{description}</p>
        </div>
      </div>
    </Link>
  );
};

const SettingsHome = () => {
  const { path } = useRouteMatch();
    const settingsOptions = [
    {
      title: 'Company Profile',
      description: 'Update your company information and branding',
      icon: <OfficeBuildingIcon />,
      link: `${path}/company`
    },
    {
      title: 'Numbering',
      description: 'Configure job numbering format',
      icon: <HashtagIcon />,
      link: `${path}/numbering`
    },
    {
      title: 'Field Validation',
      description: 'Configure required fields for jobs and clients',
      icon: <ClipboardCheckIcon />,
      link: `${path}/field-validation`
    },
    {
      title: 'Job Types',
      description: 'Manage and customize job types for your business',
      icon: <TemplateIcon />,
      link: `${path}/job-types`
    },
    {
      title: 'Job Sources',
      description: 'Manage where your jobs come from',
      icon: <ExternalLinkIcon />,
      link: `${path}/job-sources`
    },
    {
      title: 'Users & Teams',
      description: 'Manage user accounts and team settings',
      icon: <UserGroupIcon />,
      link: `${path}/users`
    },
    {
      title: 'Tax Settings',
      description: 'Configure tax rates and settings',
      icon: <CurrencyDollarIcon />,
      link: `/tax-settings`
    },
    {
      title: 'Notifications',
      description: 'Configure email and notification preferences',
      icon: <BellIcon />,
      link: `${path}/notifications`
    },
    {
      title: 'Documents',
      description: 'Manage document templates and settings',
      icon: <DocumentTextIcon />,
      link: `${path}/documents`
    },
    {
      title: 'Tags',
      description: 'Manage and organize your tags',
      icon: <TagIcon />,
      link: `${path}/tags`
    },
    {
      title: 'General Settings',
      description: 'Configure general application settings',
      icon: <CogIcon />,
      link: `${path}/general`
    }
  ];

  return (    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {settingsOptions.map((option, index) => (
        <div key={index} className="bg-white shadow-sm rounded-lg overflow-hidden hover:shadow-md transition-shadow duration-200">
          <SettingsCard {...option} />
        </div>
      ))}
    </div>
  );
};

const PageHeader: React.FC<{
  title: string;
  isSubPage?: boolean;
}> = ({ title, isSubPage }) => {
  return (
    <div className="mb-6">
      {isSubPage ? (
        <>
          <div className="flex items-center text-sm text-gray-500 mb-2">
            <Link to="/settings" className="hover:text-gray-700">Settings</Link>
            <ChevronRightIcon className="w-4 h-4 mx-2" />
            <span className="text-gray-900">{title}</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
        </>
      ) : (
        <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
      )}
    </div>
  );
};

const Settings = () => {
  const { path } = useRouteMatch();
  
  return (
    <div className="w-full py-8">
      <Switch>
        <Route exact path={path}>
          <div className="px-4 sm:px-6 lg:px-8">
            <PageHeader title="Settings" />
            <div className="mt-6">
              <SettingsHome />
            </div>
          </div>
        </Route>
        <Route path={`${path}/job-types`}>
          <div className="px-4 sm:px-6 lg:px-8">
            <PageHeader title="Job Types" isSubPage />
            <div className="mt-6 bg-white shadow-sm rounded-lg">
              <JobTypesManager />
            </div>
          </div>
        </Route>
        <Route path={`${path}/job-sources`}>
          <div className="px-4 sm:px-6 lg:px-8">
            <PageHeader title="Job Sources" isSubPage />
            <div className="mt-6 bg-white shadow-sm rounded-lg">
              <JobSourcesManager />
            </div>
          </div>
        </Route>        <Route path={`${path}/company`}>
          <div className="px-4 sm:px-6 lg:px-8">
            <PageHeader title="Company Profile" isSubPage />
          </div>
          <CompanyProfile />
        </Route>
        <Route path={`${path}/numbering`}>
          <div className="px-4 sm:px-6 lg:px-8">
            <PageHeader title="Numbering" isSubPage />
          </div>
          <NumberingSettings />
        </Route>
        <Route path={`${path}/field-validation`}>
          <div className="px-4 sm:px-6 lg:px-8">
            <PageHeader title="Field Validation" isSubPage />
          </div>
          <FieldValidationManager />
        </Route>
        <Route path={`${path}/users`}>
          <div className="px-4 sm:px-6 lg:px-8">
            <PageHeader title="Users & Teams" isSubPage />
            <div className="mt-6">
              <Users />
            </div>
          </div>
        </Route>
      </Switch>
    </div>
  );
};

export default Settings;
