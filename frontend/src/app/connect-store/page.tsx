'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function ConnectStorePage() {
  const [shop, setShop] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      if (!shop.includes('.myshopify.com')) {
        setError('Please enter a valid Shopify store domain');
        setIsLoading(false);
        return;
      }

      const response = await fetch('http://localhost:8000/api/v1/shopify/install', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ shop }),
      });

      const data = await response.json();

      if (data.success) {
        window.location.href = data.data.installUrl;
      } else {
        setError(data.error || 'Failed to connect to Shopify');
      }
    } catch (err) {
      setError('Connection failed. Please make sure your backend is running.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDemoConnect = () => {
    setShop('demo-store.myshopify.com');
    setTimeout(() => {
      router.push('/dashboard?connected=true');
    }, 1000);
  };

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
                <h1 className="text-2xl font-bold text-gray-900">Xeno Platform</h1>
                <p className="text-sm text-gray-600">Connect Your Shopify Store</p>
              </div>
            </div>
            <Link
              href="/dashboard"
              className="text-gray-600 hover:text-gray-900 px-4 py-2 rounded-lg transition-colors"
            >
              Back to Dashboard
            </Link>
          </nav>
        </div>
      </header>

      <main className="container mx-auto px-4 py-12">
        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-12">
            <h1 className="text-4xl font-bold text-gray-900 mb-4">Connect Your Shopify Store</h1>
            <p className="text-xl text-gray-600">
              Securely connect your Shopify store to start analyzing your data
            </p>
          </div>

          <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-8 mb-8">
            <div className="text-center mb-8">
              <div className="w-16 h-16 bg-blue-100 rounded-full mx-auto mb-4 flex items-center justify-center">
                <span className="text-3xl">S</span>
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Enter Your Store Domain</h2>
              <p className="text-gray-600">We will securely connect to your Shopify store using OAuth</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label htmlFor="shop" className="block text-sm font-medium text-gray-700 mb-2">
                  Shopify Store Domain
                </label>
                <div className="relative">
                  <input
                    id="shop"
                    type="text"
                    required
                    placeholder="your-store.myshopify.com"
                    value={shop}
                    onChange={(e) => setShop(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all duration-200"
                  />
                </div>
                <p className="mt-2 text-sm text-gray-500">
                  Enter your Shopify store domain without https://
                </p>
              </div>

              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 transition-all duration-200 font-semibold shadow-sm hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading ? 'Connecting...' : 'Connect to Shopify'}
              </button>
            </form>

            <div className="mt-8 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
              <h3 className="font-semibold text-yellow-800 mb-2">Demo Mode Available</h3>
              <p className="text-sm text-yellow-700 mb-3">
                Want to see how it works? Try our demo mode with sample data.
              </p>
              <button
                onClick={handleDemoConnect}
                className="text-sm bg-yellow-100 text-yellow-800 px-3 py-2 rounded hover:bg-yellow-200 transition-colors font-medium"
              >
                Use Demo Store
              </button>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-8">
            <h3 className="text-xl font-bold text-gray-900 mb-4">What happens next?</h3>
            <div className="space-y-4">
              <div className="flex items-start space-x-4">
                <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-blue-600 font-bold text-sm">1</span>
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900">Secure OAuth Authentication</h4>
                  <p className="text-gray-600 text-sm">You will be redirected to Shopify to authorize our app securely.</p>
                </div>
              </div>
              <div className="flex items-start space-x-4">
                <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-blue-600 font-bold text-sm">2</span>
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900">Data Sync Setup</h4>
                  <p className="text-gray-600 text-sm">We will sync your customers, orders, and products data.</p>
                </div>
              </div>
              <div className="flex items-start space-x-4">
                <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-blue-600 font-bold text-sm">3</span>
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900">Analytics Ready</h4>
                  <p className="text-gray-600 text-sm">Access powerful insights and analytics for your store.</p>
                </div>
              </div>
            </div>

            <div className="mt-6 p-4 bg-gray-50 rounded-lg">
              <h4 className="font-semibold text-gray-900 mb-2">Security and Privacy</h4>
              <ul className="text-sm text-gray-600 space-y-1">
                <li>Your data is encrypted and securely stored</li>
                <li>We only access data you explicitly authorize</li>
                <li>You can revoke access at any time</li>
                <li>Full GDPR compliance</li>
              </ul>
            </div>
          </div>

          <div className="mt-8 text-center">
            <p className="text-gray-500 text-sm">
              Need help? Contact our support team or check our{' '}
              <Link href="#" className="text-blue-600 hover:text-blue-700 font-medium">
                documentation
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}