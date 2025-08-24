// TokenDebug.tsx
import React, { useEffect, useState } from 'react';
import { decodeToken, isTokenValid, isTokenExpired } from '../utils/jwt';
import { api } from '../utils/apiConfig';

const TokenDebug: React.FC = () => {
  const [token, setToken] = useState<string | null>(null);
  const [decodedToken, setDecodedToken] = useState<any>(null);
  const [isValid, setIsValid] = useState<boolean>(false);
  const [isExpired, setIsExpired] = useState<boolean>(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [taxRatesTestResult, setTaxRatesTestResult] = useState<string | null>(null);
  const [isTestingApi, setIsTestingApi] = useState<boolean>(false);

  useEffect(() => {
    const storedToken = localStorage.getItem('token');
    setToken(storedToken);

    if (storedToken) {
      try {
        const decoded = decodeToken(storedToken);
        setDecodedToken(decoded);
        setIsValid(isTokenValid(storedToken));
        setIsExpired(isTokenExpired(storedToken));

        // Check for specific issues
        const newErrors = [];
        if (!decoded) {
          newErrors.push('Token could not be decoded');
        } else {
          if (!decoded.userId) newErrors.push('Token missing userId');
          if (!decoded.companyId) newErrors.push('Token missing companyId');
          if (!decoded.exp) newErrors.push('Token missing expiration');
          
          if (decoded.exp) {
            const now = Date.now() / 1000;
            const remaining = decoded.exp - now;
            if (remaining < 0) {
              newErrors.push(`Token expired ${Math.abs(Math.round(remaining / 60))} minutes ago`);
            } else {
              console.log(`Token expires in ${Math.round(remaining / 60)} minutes`);
            }
          }
        }
        setErrors(newErrors);
      } catch (error) {
        console.error('Error analyzing token:', error);
        setErrors(['Error analyzing token: ' + String(error)]);
      }
    } else {
      setErrors(['No token found in localStorage']);
    }
  }, []);

  const refreshToken = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/login';
  };
  
  const testTaxRatesApi = async () => {
    setIsTestingApi(true);
    setTaxRatesTestResult('Testing tax rates API...');
    try {
      const response = await api.get('/tax-rates', {
        headers: {
          'X-Critical-API-Call': 'false'
        }
      });
      setTaxRatesTestResult(`Success! Received ${response.data.data?.length || 0} tax rates.`);
    } catch (error: any) {
      console.error('Tax rates API test error:', error);
      setTaxRatesTestResult(`Error: ${error?.response?.status || 'Unknown'} - ${error?.response?.data?.message || error?.message || 'Unknown error'}`);
    } finally {
      setIsTestingApi(false);
    }
  };

  return (
    <div className="p-4 bg-white rounded shadow-md max-w-2xl mx-auto my-8">
      <h1 className="text-xl font-bold mb-4">Token Diagnostics</h1>
      
      <div className="mb-4">
        <p><strong>Token Status:</strong> {token ? 'Present' : 'Missing'}</p>
        <p><strong>Is Valid:</strong> {isValid ? 'Yes' : 'No'}</p>
        <p><strong>Is Expired:</strong> {isExpired ? 'Yes' : 'No'}</p>
      </div>

      {errors.length > 0 && (
        <div className="mb-4">
          <h2 className="text-lg font-semibold text-red-600">Errors:</h2>
          <ul className="list-disc pl-5">
            {errors.map((error, index) => (
              <li key={index} className="text-red-600">{error}</li>
            ))}
          </ul>
        </div>
      )}

      {decodedToken && (
        <div className="mb-4">
          <h2 className="text-lg font-semibold">Decoded Token:</h2>
          <pre className="bg-gray-100 p-2 rounded overflow-x-auto text-sm">
            {JSON.stringify(decodedToken, null, 2)}
          </pre>
        </div>
      )}
      
      <div className="mb-4">
        <h2 className="text-lg font-semibold">API Tests:</h2>
        <button
          onClick={testTaxRatesApi}
          disabled={isTestingApi}
          className="bg-green-500 text-white px-4 py-2 rounded hover:bg-green-600 mr-2 disabled:opacity-50"
        >
          {isTestingApi ? 'Testing...' : 'Test Tax Rates API'}
        </button>
        
        {taxRatesTestResult && (
          <div className={`mt-2 p-2 rounded ${taxRatesTestResult.includes('Success') ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
            {taxRatesTestResult}
          </div>
        )}
      </div>

      <div className="flex flex-col space-y-2">
        <button
          onClick={refreshToken}
          className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600"
        >
          Log Out & Clear Token
        </button>
      </div>
    </div>
  );
};

export default TokenDebug;
