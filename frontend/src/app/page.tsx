import Link from 'next/link';

export default function HomePage() {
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
                <p className="text-sm text-gray-600">Enterprise Shopify Analytics</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <Link
                href="/auth/login"
                className="text-gray-700 hover:text-gray-900 px-4 py-2 rounded-lg transition-colors"
              >
                Sign In
              </Link>
              <Link
                href="/connect-store"
                className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors font-medium mr-2"
              >
                Connect Shopify
              </Link>
              <Link
                href="/auth/register"
                className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors font-medium"
              >
                Get Started
              </Link>
            </div>
          </nav>
        </div>
      </header>

      <main className="container mx-auto px-4 py-12">
        <div className="text-center max-w-4xl mx-auto mb-16">
          <h1 className="text-5xl md:text-6xl font-bold text-gray-900 mb-6">
            Transform Your
            <span className="block bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              Shopify Analytics
            </span>
          </h1>
          <p className="text-xl text-gray-600 mb-8 max-w-3xl mx-auto leading-relaxed">
            Multi-tenant platform for enterprise-grade Shopify data ingestion, real-time insights, 
            and comprehensive analytics. Built for forward-deployed engineers and enterprise teams.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/connect-store"
              className="bg-green-600 text-white px-8 py-3 rounded-lg hover:bg-green-700 transition-colors font-semibold text-lg"
            >
              Connect Your Store
            </Link>
            <Link
              href="/auth/register"
              className="bg-blue-600 text-white px-8 py-3 rounded-lg hover:bg-blue-700 transition-colors font-semibold text-lg"
            >
              Start Free Trial
            </Link>
            <Link
              href="#demo"
              className="border-2 border-gray-300 text-gray-700 px-8 py-3 rounded-lg hover:bg-gray-50 transition-colors font-semibold text-lg"
            >
              View Live Demo
            </Link>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-8 mb-16">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-3xl font-bold text-gray-900">Platform Status</h2>
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
              <span className="text-green-700 font-medium">All Systems Operational</span>
            </div>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-gradient-to-br from-green-50 to-green-100 p-6 rounded-xl border border-green-200">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 bg-green-500 rounded-lg flex items-center justify-center">
                  <span className="text-white font-bold text-xl">F</span>
                </div>
                <span className="px-3 py-1 bg-green-500 text-white text-xs font-bold rounded-full">
                  LIVE
                </span>
              </div>
              <h3 className="font-bold text-gray-900 text-lg">Frontend App</h3>
              <p className="text-gray-600 text-sm">Next.js 14 • Port 3001</p>
              <p className="text-green-700 font-semibold mt-2">Running</p>
            </div>

            <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-6 rounded-xl border border-blue-200">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 bg-blue-500 rounded-lg flex items-center justify-center">
                  <span className="text-white font-bold text-xl">A</span>
                </div>
                <span className="px-3 py-1 bg-blue-500 text-white text-xs font-bold rounded-full">
                  API
                </span>
              </div>
              <h3 className="font-bold text-gray-900 text-lg">Backend API</h3>
              <p className="text-gray-600 text-sm">Express.js • Port 8000</p>
              <p className="text-blue-700 font-semibold mt-2">Ready</p>
            </div>

            <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-6 rounded-xl border border-purple-200">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 bg-purple-500 rounded-lg flex items-center justify-center">
                  <span className="text-white font-bold text-xl">D</span>
                </div>
                <span className="px-3 py-1 bg-purple-500 text-white text-xs font-bold rounded-full">
                  DB
                </span>
              </div>
              <h3 className="font-bold text-gray-900 text-lg">Database</h3>
              <p className="text-gray-600 text-sm">SQLite + Prisma ORM</p>
              <p className="text-purple-700 font-semibold mt-2">Connected</p>
            </div>

            <div className="bg-gradient-to-br from-green-50 to-green-100 p-6 rounded-xl border border-green-200">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 bg-green-500 rounded-lg flex items-center justify-center">
                  <span className="text-white font-bold text-xl">S</span>
                </div>
                <span className="px-3 py-1 bg-green-500 text-white text-xs font-bold rounded-full">
                  READY
                </span>
              </div>
              <h3 className="font-bold text-gray-900 text-lg">Shopify API</h3>
              <p className="text-gray-600 text-sm">OAuth + Webhooks</p>
              <p className="text-green-700 font-semibold mt-2">Configured</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-8 mb-16">
          <h2 className="text-3xl font-bold text-gray-900 mb-8 text-center">Quick Access</h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
            <a 
              href="http://localhost:8000/api/v1/health" 
              target="_blank"
              rel="noopener noreferrer"
              className="group p-6 border-2 border-gray-200 rounded-xl hover:border-blue-500 hover:bg-blue-50 transition-all duration-300"
            >
              <div className="text-center">
                <div className="w-12 h-12 bg-green-100 group-hover:bg-green-200 rounded-lg mx-auto mb-4 flex items-center justify-center">
                  <span className="text-2xl">H</span>
                </div>
                <h3 className="font-semibold text-gray-900 mb-2">Health Check</h3>
                <p className="text-sm text-gray-600">API Status and Monitoring</p>
              </div>
            </a>

            <a 
              href="http://localhost:8000/api/v1/docs" 
              target="_blank"
              rel="noopener noreferrer"
              className="group p-6 border-2 border-gray-200 rounded-xl hover:border-blue-500 hover:bg-blue-50 transition-all duration-300"
            >
              <div className="text-center">
                <div className="w-12 h-12 bg-blue-100 group-hover:bg-blue-200 rounded-lg mx-auto mb-4 flex items-center justify-center">
                  <span className="text-2xl">D</span>
                </div>
                <h3 className="font-semibold text-gray-900 mb-2">API Docs</h3>
                <p className="text-sm text-gray-600">Swagger Documentation</p>
              </div>
            </a>

            <Link
              href="/connect-store"
              className="group p-6 border-2 border-green-200 bg-green-50 rounded-xl hover:border-green-500 hover:bg-green-100 transition-all duration-300"
            >
              <div className="text-center">
                <div className="w-12 h-12 bg-green-200 group-hover:bg-green-300 rounded-lg mx-auto mb-4 flex items-center justify-center">
                  <span className="text-2xl">S</span>
                </div>
                <h3 className="font-semibold text-green-900 mb-2">Connect Shopify</h3>
                <p className="text-sm text-green-700">Link Your Store</p>
              </div>
            </Link>

            <div className="group p-6 border-2 border-blue-500 bg-blue-50 rounded-xl">
              <div className="text-center">
                <div className="w-12 h-12 bg-blue-200 rounded-lg mx-auto mb-4 flex items-center justify-center">
                  <span className="text-2xl">F</span>
                </div>
                <h3 className="font-semibold text-blue-900 mb-2">Frontend (Current)</h3>
                <p className="text-sm text-blue-700">Next.js Dashboard</p>
              </div>
            </div>
          </div>
        </div>

        <div id="demo" className="bg-gradient-to-r from-yellow-50 to-orange-50 border-2 border-yellow-200 rounded-2xl p-8 mb-16">
          <div className="text-center">
            <div className="w-16 h-16 bg-yellow-400 rounded-full mx-auto mb-6 flex items-center justify-center">
              <span className="text-3xl">K</span>
            </div>
            <h2 className="text-3xl font-bold text-yellow-900 mb-4">Demo Credentials</h2>
            <p className="text-yellow-800 mb-6">Use these credentials to explore the full platform</p>
            <div className="bg-white rounded-xl p-6 max-w-md mx-auto shadow-sm">
              <div className="space-y-3 text-left">
                <div className="flex justify-between items-center py-2 border-b border-gray-100">
                  <span className="font-medium text-gray-700">Email:</span>
                  <span className="font-mono text-blue-600 select-all">admin@xeno.com</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-gray-100">
                  <span className="font-medium text-gray-700">Password:</span>
                  <span className="font-mono text-blue-600 select-all">admin123</span>
                </div>
                <div className="flex justify-between items-center py-2">
                  <span className="font-medium text-gray-700">Store:</span>
                  <span className="font-mono text-gray-600 text-sm select-all">demo-store.myshopify.com</span>
                </div>
              </div>
            </div>
            <Link
              href="/auth/login"
              className="inline-block mt-6 bg-yellow-500 text-yellow-900 px-8 py-3 rounded-lg hover:bg-yellow-400 transition-colors font-semibold"
            >
              Login with Demo Account
            </Link>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-8 mb-16">
          <div className="bg-white p-8 rounded-xl shadow-sm border border-gray-200 hover:shadow-lg transition-shadow">
            <div className="w-16 h-16 bg-blue-100 rounded-xl flex items-center justify-center mb-6">
              <span className="text-3xl">A</span>
            </div>
            <h3 className="text-2xl font-bold text-gray-900 mb-4">Real-time Analytics</h3>
            <p className="text-gray-600 leading-relaxed">
              Live dashboards with revenue trends, customer insights, and performance metrics 
              updated in real-time via webhooks and background sync jobs.
            </p>
          </div>

          <div className="bg-white p-8 rounded-xl shadow-sm border border-gray-200 hover:shadow-lg transition-shadow">
            <div className="w-16 h-16 bg-purple-100 rounded-xl flex items-center justify-center mb-6">
              <span className="text-3xl">M</span>
            </div>
            <h3 className="text-2xl font-bold text-gray-900 mb-4">Multi-tenant Architecture</h3>
            <p className="text-gray-600 leading-relaxed">
              Complete data isolation with enterprise-grade security. Perfect for agencies 
              managing multiple Shopify stores with tenant-scoped analytics.
            </p>
          </div>

          <div className="bg-white p-8 rounded-xl shadow-sm border border-gray-200 hover:shadow-lg transition-shadow">
            <div className="w-16 h-16 bg-green-100 rounded-xl flex items-center justify-center mb-6">
              <span className="text-3xl">S</span>
            </div>
            <h3 className="text-2xl font-bold text-gray-900 mb-4">Shopify Integration</h3>
            <p className="text-gray-600 leading-relaxed">
              Seamless OAuth integration with Shopify APIs. Automated data synchronization 
              with webhook support ensures your data is always up-to-date.
            </p>
          </div>
        </div>

        <div className="bg-gradient-to-r from-gray-900 to-gray-800 rounded-2xl p-12 text-center text-white">
          <h2 className="text-4xl font-bold mb-6">
            Ready to Transform Your Shopify Analytics?
          </h2>
          <p className="text-xl text-gray-300 mb-8 max-w-3xl mx-auto leading-relaxed">
            Join enterprise teams who trust Xeno Platform for their Shopify data insights. 
            Start your journey with our comprehensive analytics dashboard and real-time sync capabilities.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/connect-store"
              className="bg-green-600 text-white px-8 py-4 rounded-lg hover:bg-green-700 transition-colors font-semibold text-lg"
            >
              Connect Your Shopify Store
            </Link>
            <Link
              href="/auth/register"
              className="bg-blue-600 text-white px-8 py-4 rounded-lg hover:bg-blue-700 transition-colors font-semibold text-lg"
            >
              Start Your Free Trial
            </Link>
            <Link
              href="/auth/login"
              className="bg-white text-gray-900 px-8 py-4 rounded-lg hover:bg-gray-100 transition-colors font-semibold text-lg"
            >
              Sign In to Dashboard
            </Link>
          </div>
        </div>
      </main>

      <footer className="bg-gray-900 text-white py-12 mt-16">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <div className="flex items-center space-x-3 mb-6 md:mb-0">
              <div className="w-8 h-8 bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold">X</span>
              </div>
              <div>
                <span className="text-xl font-bold">Xeno Platform</span>
                <p className="text-gray-400 text-sm">Enterprise Shopify Analytics</p>
              </div>
            </div>
            <div className="flex space-x-8 text-sm">
              <Link href="#" className="text-gray-400 hover:text-white transition-colors">Privacy Policy</Link>
              <Link href="#" className="text-gray-400 hover:text-white transition-colors">Terms of Service</Link>
              <Link href="#" className="text-gray-400 hover:text-white transition-colors">Support</Link>
              <Link href="#" className="text-gray-400 hover:text-white transition-colors">Documentation</Link>
            </div>
          </div>
          <div className="mt-8 pt-8 border-t border-gray-800 text-center text-gray-400">
            <p>&copy; 2024 Xeno Platform. Built for enterprise Shopify analytics and insights.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}