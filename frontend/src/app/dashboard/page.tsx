'use client';
import Link from 'next/link';
import { useState, useEffect } from 'react';

export default function DashboardPage() {
  const [isConnected, setIsConnected] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [connectionStatus, setConnectionStatus] = useState<'connected' | 'disconnected' | 'demo'>('disconnected');

  useEffect(() => {
    // Check connection status on load
    checkConnectionStatus();
  }, []);

  const checkConnectionStatus = async () => {
    try {
      // Check if connected through URL params (demo mode)
      const urlParams = new URLSearchParams(window.location.search);
      if (urlParams.get('connected') === 'true') {
        setConnectionStatus('demo');
        setIsConnected(true);
        setIsLoading(false);
        return;
      }

      // In a real app, you would check with your API
      // For now, we'll simulate checking
      setIsLoading(false);
    } catch (error) {
      console.error('Failed to check connection status:', error);
      setIsLoading(false);
    }
  };

  const triggerSync = async (syncType: 'customers' | 'orders' | 'products' | 'full') => {
    try {
      // In demo mode, just show success message
      if (connectionStatus === 'demo') {
        alert(`Demo: ${syncType} sync completed successfully!`);
        return;
      }

      // Real API call would go here
      const response = await fetch(`http://localhost:8000/api/v1/shopify/sync`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          // Add auth header in real implementation
        },
        body: JSON.stringify({
          syncType: syncType.toUpperCase(),
          options: {}
        }),
      });

      const data = await response.json();
      if (data.success) {
        alert(`${syncType} sync completed successfully!`);
      } else {
        alert(`${syncType} sync failed: ${data.error}`);
      }
    } catch (error) {
      console.error('Sync failed:', error);
      alert('Sync failed. Please try again.');
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="container mx-auto px-4 py-4">
          <nav className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-xl">X</span>
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Xeno Dashboard</h1>
                <p className="text-sm text-gray-600">Enterprise Shopify Analytics</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-gray-700">Welcome back!</span>
              <Link
                href="/auth/login"
                className="text-gray-600 hover:text-gray-900 px-4 py-2 rounded-lg transition-colors"
              >
                Logout
              </Link>
            </div>
          </nav>
        </div>
      </header>

      <main className="container mx-auto px-4 py-12">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Welcome to Your Dashboard</h1>
          <p className="text-xl text-gray-600">
            {isConnected 
              ? 'Your store is connected and ready for analytics!' 
              : 'Connect your Shopify store to get started'
            }
          </p>
        </div>

        {/* Connection Status */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6 mb-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                isConnected 
                  ? 'bg-green-100' 
                  : 'bg-gray-100'
              }`}>
                <span className="text-2xl">
                  {isConnected ? '?' : '??'}
                </span>
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">
                  {isConnected ? 'Store Connected' : 'No Store Connected'}
                </h3>
                <p className="text-gray-600">
                  {isConnected 
                    ? connectionStatus === 'demo' 
                      ? 'Demo Store (demo-store.myshopify.com)'
                      : 'Real Shopify store connected'
                    : 'Connect your Shopify store to access analytics'
                  }
                </p>
              </div>
            </div>
            {!isConnected && (
              <Link
                href="/connect-store"
                className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors font-semibold"
              >
                Connect Store
              </Link>
            )}
          </div>
        </div>

        {isConnected ? (
          <>
            {/* Sync Controls */}
            <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-8 mb-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-6">Data Sync</h2>
              <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
                <button
                  onClick={() => triggerSync('customers')}
                  className="p-4 border-2 border-gray-200 rounded-xl hover:border-blue-500 hover:bg-blue-50 transition-all duration-300 text-center"
                >
                  <div className="text-2xl mb-2">??</div>
                  <div className="font-semibold">Sync Customers</div>
                </button>
                <button
                  onClick={() => triggerSync('orders')}
                  className="p-4 border-2 border-gray-200 rounded-xl hover:border-green-500 hover:bg-green-50 transition-all duration-300 text-center"
                >
                  <div className="text-2xl mb-2">??</div>
                  <div className="font-semibold">Sync Orders</div>
                </button>
                <button
                  onClick={() => triggerSync('products')}
                  className="p-4 border-2 border-gray-200 rounded-xl hover:border-purple-500 hover:bg-purple-50 transition-all duration-300 text-center"
                >
                  <div className="text-2xl mb-2">???</div>
                  <div className="font-semibold">Sync Products</div>
                </button>
                <button
                  onClick={() => triggerSync('full')}
                  className="p-4 border-2 border-gray-200 rounded-xl hover:border-orange-500 hover:bg-orange-50 transition-all duration-300 text-center"
                >
                  <div className="text-2xl mb-2">??</div>
                  <div className="font-semibold">Full Sync</div>
                </button>
              </div>
            </div>

            {/* Analytics Cards */}
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 mb-12">
              <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 hover:shadow-lg transition-shadow">
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mb-4">
                  <span className="text-2xl">??</span>
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">Analytics</h3>
                <p className="text-gray-600">View your store performance metrics and insights.</p>
                <button className="mt-4 w-full bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors">
                  View Analytics
                </button>
              </div>

              <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 hover:shadow-lg transition-shadow">
                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mb-4">
                  <span className="text-2xl">??</span>
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">Customers</h3>
                <p className="text-gray-600">Manage and analyze your customer data.</p>
                <button className="mt-4 w-full bg-green-600 text-white py-2 px-4 rounded-lg hover:bg-green-700 transition-colors">
                  View Customers
                </button>
              </div>

              <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 hover:shadow-lg transition-shadow">
                <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mb-4">
                  <span className="text-2xl">??</span>
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">Orders</h3>
                <p className="text-gray-600">Track and manage your order data.</p>
                <button className="mt-4 w-full bg-purple-600 text-white py-2 px-4 rounded-lg hover:bg-purple-700 transition-colors">
                  View Orders
                </button>
              </div>
            </div>

            {/* Stats Dashboard */}
            <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-6">Quick Stats</h2>
              <div className="grid md:grid-cols-4 gap-6">
                <div className="text-center p-4 bg-blue-50 rounded-lg">
                  <div className="text-3xl font-bold text-blue-600 mb-2">
                    {connectionStatus === 'demo' ? '3' : '0'}
                  </div>
                  <div className="text-sm text-gray-600">Total Customers</div>
                </div>
                <div className="text-center p-4 bg-green-50 rounded-lg">
                  <div className="text-3xl font-bold text-green-600 mb-2">
                    {connectionStatus === 'demo' ? '3' : '0'}
                  </div>
                  <div className="text-sm text-gray-600">Total Orders</div>
                </div>
                <div className="text-center p-4 bg-purple-50 rounded-lg">
                  <div className="text-3xl font-bold text-purple-600 mb-2">
                    {connectionStatus === 'demo' ? '$2.6K' : '$0'}
                  </div>
                  <div className="text-sm text-gray-600">Total Revenue</div>
                </div>
                <div className="text-center p-4 bg-orange-50 rounded-lg">
                  <div className="text-3xl font-bold text-orange-600 mb-2">
                    {connectionStatus === 'demo' ? '3' : '0'}
                  </div>
                  <div className="text-sm text-gray-600">Products</div>
                </div>
              </div>
            </div>
          </>
        ) : (
          /* No Store Connected View */
          <div className="text-center">
            <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-12 max-w-2xl mx-auto">
              <div className="w-24 h-24 bg-gray-100 rounded-full mx-auto mb-6 flex items-center justify-center">
                <span className="text-4xl">???</span>
              </div>
              <h2 className="text-3xl font-bold text-gray-900 mb-4">Connect Your Shopify Store</h2>
              <p className="text-xl text-gray-600 mb-8">
                Get started by connecting your Shopify store to unlock powerful analytics and insights.
              </p>
              <Link
                href="/connect-store"
                className="inline-block bg-blue-600 text-white px-8 py-4 rounded-lg hover:bg-blue-700 transition-colors font-semibold text-lg"
              >
                Connect Store Now
              </Link>
              
              <div className="mt-8 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                <h3 className="font-semibold text-yellow-800 mb-2">Your Shopify API Credentials</h3>
                <p className="text-sm text-yellow-700">
                  ? API Key: Configured<br />
                  ? API Secret: Configured<br />
                  ? Webhook Secret: Configured<br />
                  ? Backend: Running on port 8000
                </p>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}