import React, { useState, useEffect } from 'react';
import { useHistory } from 'react-router-dom';
// Define Role enum locally since @prisma/client is not available on the client side
export enum Role {
  Admin = 'Admin',
  Dispatcher = 'Dispatcher',
  Technician = 'Technician'
}
import { userAPI } from '../utils/apiConfig';
import { toastService } from '../utils/toast';
import { useAuth } from '../hooks/useAuth';
import { Table } from '../components/Table';
import { Button } from '../components/Button';
import { Input } from '../components/Input';

interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
  isActive: boolean;
  createdAt: string;
}

interface UserFilter {
  role?: Role;
  status?: 'active' | 'inactive';
  search?: string;
}

const Users: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [filters, setFilters] = useState<UserFilter>({});
  const [sortField, setSortField] = useState<keyof User>('createdAt');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
  const { user: currentUser } = useAuth();
  const history = useHistory();
  // Redirect if not admin
  useEffect(() => {
    if (!currentUser) {
      toastService.error('Please log in to access user management');
      history.push('/login');
      return;
    }
    
    if (currentUser.role !== Role.Admin) {
      toastService.error('Only administrators can access user management');
      history.push('/dashboard');
    }
    
    console.log('Current user role:', currentUser.role); // Debug log
  }, [currentUser, history]);
  const fetchUsers = async () => {
    try {
      setIsLoading(true);
      const response = await userAPI.getAll();
      setUsers(response.data.data);
    } catch (error) {
      toastService.error('Failed to load users');
      console.error('Error fetching users:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);
  const handleCreateUser = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    const formData = new FormData(form);
    
    try {
      await userAPI.invite({
        email: formData.get('email') as string,
        name: formData.get('name') as string,
        role: formData.get('role') as string,
      });
      
      toastService.success('User invited successfully');
      setShowCreateModal(false);
      fetchUsers();
    } catch (error) {
      toastService.error('Failed to create user');
      console.error('Error creating user:', error);
    }
  };

  const toggleUserStatus = async (userId: number, isActive: boolean) => {
    if (userId === currentUser?.id) {
      toastService.error('Cannot deactivate your own account');
      return;
    }

    try {
      await userAPI.toggleStatus(userId, !isActive);
      toastService.success(`User ${isActive ? 'deactivated' : 'activated'} successfully`);
      fetchUsers();
    } catch (error) {
      toastService.error(`Failed to ${isActive ? 'deactivate' : 'activate'} user`);
      console.error('Error toggling user status:', error);
    }
  };

  const handleSort = (field: keyof User) => {
    if (field === sortField) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const filteredUsers = users.filter(user => {
    if (filters.role && user.role !== filters.role) return false;
    if (filters.status === 'active' && !user.isActive) return false;
    if (filters.status === 'inactive' && user.isActive) return false;
    if (filters.search) {
      const search = filters.search.toLowerCase();
      return (
        user.name.toLowerCase().includes(search) ||
        user.email.toLowerCase().includes(search)
      );
    }
    return true;
  });

  const sortedUsers = [...filteredUsers].sort((a, b) => {
    if (sortField === 'createdAt') {
      return sortDirection === 'asc' 
        ? new Date(a[sortField]).getTime() - new Date(b[sortField]).getTime()
        : new Date(b[sortField]).getTime() - new Date(a[sortField]).getTime();
    }
    return sortDirection === 'asc'
      ? String(a[sortField]).localeCompare(String(b[sortField]))
      : String(b[sortField]).localeCompare(String(a[sortField]));
  });

  const handleFilterChange = (field: keyof UserFilter, value: string) => {
    setFilters(prev => ({
      ...prev,
      [field]: value || undefined
    }));
  };

  const columns = [
    { 
      header: 'ID',
      accessor: (user: User) => user.id,
      sortable: true,
      onClick: () => handleSort('id')
    },
    { 
      header: 'Name',
      accessor: (user: User) => user.name,
      sortable: true,
      onClick: () => handleSort('name')
    },
    { 
      header: 'Email',
      accessor: (user: User) => user.email,
      sortable: true,
      onClick: () => handleSort('email')
    },
    { 
      header: 'Role',
      accessor: (user: User) => (
        <span className={user.role === 'Admin' ? 'text-red-600 font-medium' : ''}>
          {user.role}
        </span>
      ),
      sortable: true,
      onClick: () => handleSort('role')
    },
    { 
      header: 'Status',
      accessor: (user: User) => (
        <span className={user.isActive ? 'text-green-600' : 'text-red-600'}>
          {user.isActive ? 'Active' : 'Inactive'}
        </span>
      ),
      sortable: true,
      onClick: () => handleSort('isActive')
    },
    { 
      header: 'Created At',
      accessor: (user: User) => new Date(user.createdAt).toLocaleDateString(),
      sortable: true,
      onClick: () => handleSort('createdAt')
    },    {
      header: 'Actions',
      accessor: (user: User) => (
        <div className="flex space-x-2">
          <Button
            variant="primary"
            size="sm"
            onClick={() => history.push(`/user-settings/${user.id}`)}
          >
            Settings
          </Button>
          <Button
            variant={user.isActive ? 'danger' : 'secondary'}
            size="sm"
            onClick={() => toggleUserStatus(user.id, user.isActive)}
            disabled={user.id === currentUser?.id}
          >
            {user.isActive ? 'Deactivate' : 'Activate'}
          </Button>
        </div>
      )
    }
  ];

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold">User Management</h1>
          <p className="text-gray-600">Manage your organization's users</p>
        </div>
        <Button onClick={() => setShowCreateModal(true)}>
          Invite New User
        </Button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow mb-6 p-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Search
            </label>
            <Input
              type="text"
              placeholder="Search by name or email"
              onChange={(e) => handleFilterChange('search', e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Role
            </label>
            <select
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
              onChange={(e) => handleFilterChange('role', e.target.value)}
              value={filters.role || ''}
            >
              <option value="">All Roles</option>
              <option value="Admin">Admin</option>
              <option value="Dispatcher">Dispatcher</option>
              <option value="Technician">Technician</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Status
            </label>
            <select
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
              onChange={(e) => handleFilterChange('status', e.target.value as 'active' | 'inactive')}
              value={filters.status || ''}
            >
              <option value="">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow">
        <Table
          columns={columns}
          data={sortedUsers}
          isLoading={isLoading}
        />
      </div>

      {/* Create User Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-xl font-bold mb-4">Invite New User</h2>
            <form onSubmit={handleCreateUser}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Name
                  </label>
                  <Input
                    type="text"
                    name="name"
                    required
                    placeholder="Enter user's name"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Email
                  </label>
                  <Input
                    type="email"
                    name="email"
                    required
                    placeholder="Enter user's email"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Role
                  </label>
                  <select
                    name="role"
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                    required
                  >
                    <option value="">Select role...</option>
                    <option value="Dispatcher">Dispatcher</option>
                    <option value="Technician">Technician</option>
                    <option value="Admin">Admin</option>
                  </select>
                </div>
              </div>
              <div className="mt-6 flex justify-end space-x-3">
                <Button
                  variant="secondary"
                  onClick={() => setShowCreateModal(false)}
                  type="button"
                >
                  Cancel
                </Button>
                <Button type="submit">
                  Create User
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Users;
