import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Eye, EyeOff, LogIn, UserPlus } from 'lucide-react';

const Login = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    name: '',
    role: 'user'
  });
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const { login, register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
    setError('');
  };

  const handleModeSwitch = () => {
    setIsLogin(!isLogin);
    setFormData({
      email: '',
      password: '',
      confirmPassword: '',
      name: '',
      role: 'user'
    });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      console.log('Form submitted:', { isLogin, formData });
      
      // Basic validation
      if (!formData.email || !formData.password) {
        setError('Please fill in all required fields');
        setIsLoading(false);
        return;
      }

      // Email validation
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(formData.email)) {
        setError('Please enter a valid email address');
        setIsLoading(false);
        return;
      }

      // Password validation
      if (formData.password.length < 6) {
        setError('Password must be at least 6 characters long');
        setIsLoading(false);
        return;
      }

      if (formData.password.length > 128) {
        setError('Password must be less than 128 characters');
        setIsLoading(false);
        return;
      }

      // Check password contains at least one letter and one number
      const passwordRegex = /^(?=.*[a-zA-Z])(?=.*\d)/;
      if (!passwordRegex.test(formData.password)) {
        setError('Password must contain at least one letter and one number');
        setIsLoading(false);
        return;
      }

      if (!isLogin) {
        if (!formData.name || formData.name.trim().length < 2) {
          setError('Please enter your full name (at least 2 characters)');
          setIsLoading(false);
          return;
        }

        if (formData.name.trim().length > 100) {
          setError('Name must be less than 100 characters');
          setIsLoading(false);
          return;
        }

        // Check name contains only letters and spaces
        const nameRegex = /^[a-zA-Z\s]+$/;
        if (!nameRegex.test(formData.name.trim())) {
          setError('Name can only contain letters and spaces');
          setIsLoading(false);
          return;
        }

        if (formData.password !== formData.confirmPassword) {
          setError('Passwords do not match');
          setIsLoading(false);
          return;
        }
      }
      
      let result;
      if (isLogin) {
        console.log('Attempting login...');
        result = await login({
          email: formData.email,
          password: formData.password,
        });
        console.log('Login result:', result);
      } else {
        console.log('Attempting registration...');
        result = await register({
          email: formData.email,
          password: formData.password,
          name: formData.name,
          role: formData.role, // Use selected role
        });
        console.log('Registration result:', result);
      }

      if (result.success) {
        console.log('Authentication successful, navigating to dashboard');
        navigate('/dashboard');
      } else {
        console.log('Authentication failed:', result.error);
        setError(result.error || 'Authentication failed');
      }
    } catch (err) {
      console.error('Unexpected error:', err);
      setError('An unexpected error occurred: ' + (err.message || 'Please try again'));
    } finally {
      setIsLoading(false);
    }
  };


  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900 dark:text-white">
            {isLogin ? 'Sign in to HelpDesk Mini' : 'Create your account'}
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600 dark:text-gray-400">
            {isLogin ? "Don't have an account? " : 'Already have an account? '}
            <button
              onClick={handleModeSwitch}
              className="font-medium text-primary-600 hover:text-primary-500 dark:text-primary-400"
            >
              {isLogin ? 'Sign up' : 'Sign in'}
            </button>
          </p>
        </div>


        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          {error && (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3">
              <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
            </div>
          )}

          <div className="space-y-4">
            {!isLogin && (
              <div>
                <label htmlFor="name" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Full Name
                </label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  required={!isLogin}
                  value={formData.name}
                  onChange={handleChange}
                  className="input mt-1"
                  placeholder="Enter your full name"
                />
              </div>
            )}

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Email Address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                value={formData.email}
                onChange={handleChange}
                className="input mt-1"
                placeholder="Enter your email"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Password
              </label>
              <div className="relative mt-1">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={formData.password}
                  onChange={handleChange}
                  className="input pr-10"
                  placeholder="Enter your password"
                  minLength={6}
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-0 pr-3 flex items-center"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4 text-gray-400" />
                  ) : (
                    <Eye className="h-4 w-4 text-gray-400" />
                  )}
                </button>
              </div>
              {!isLogin && (
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  Password must be 6-128 characters with at least one letter and one number
                </p>
              )}
            </div>

            {!isLogin && (
              <div>
                <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Confirm Password
                </label>
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type="password"
                  required={!isLogin}
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  className="input mt-1"
                  placeholder="Confirm your password"
                />
              </div>
            )}

            {!isLogin && (
              <div>
                <label htmlFor="role" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Account Type
                </label>
                <select
                  id="role"
                  name="role"
                  required={!isLogin}
                  value={formData.role}
                  onChange={handleChange}
                  className="input mt-1"
                >
                  <option value="user">User - Submit and track support tickets</option>
                  <option value="agent">Agent - Handle and resolve tickets</option>
                  <option value="admin">Admin - Full system access and management</option>
                </select>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  Choose the account type that best fits your role
                </p>
              </div>
            )}
          </div>

          <div>
            <button
              type="submit"
              disabled={isLoading}
              className="btn btn-primary w-full flex items-center justify-center"
            >
              {isLoading ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
              ) : isLogin ? (
                <LogIn className="w-4 h-4 mr-2" />
              ) : (
                <UserPlus className="w-4 h-4 mr-2" />
              )}
              {isLoading ? 'Please wait...' : isLogin ? 'Sign In' : 'Sign Up'}
            </button>
          </div>
        </form>

        {/* Test Credentials Box */}
        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4 mt-6">
          <h3 className="text-lg font-semibold text-blue-900 dark:text-blue-100 mb-3">
            Test Credentials
          </h3>
          <div className="space-y-3 text-sm">
            <div>
              <p className="font-medium text-blue-800 dark:text-blue-200">Login as User:</p>
              <p className="text-blue-700 dark:text-blue-300">Email: test1@gmail.com</p>
              <p className="text-blue-700 dark:text-blue-300">Password: Sharma@123</p>
            </div>
            <div>
              <p className="font-medium text-blue-800 dark:text-blue-200">Login as Agent:</p>
              <p className="text-blue-700 dark:text-blue-300">Email: test2@gmail.com</p>
              <p className="text-blue-700 dark:text-blue-300">Password: Sharma@123</p>
            </div>
            <div>
              <p className="font-medium text-blue-800 dark:text-blue-200">Login as Admin:</p>
              <p className="text-blue-700 dark:text-blue-300">Email: test1@gmail.com</p>
              <p className="text-blue-700 dark:text-blue-300">Password: Sharma@123</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
