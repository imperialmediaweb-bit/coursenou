import { useState, FormEvent } from 'react';
import AuthPanel from '../../components/home/AuthPanel';
import { BookMark } from '../../components/home/Art';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import toast from 'react-hot-toast';
import { apiError } from '../../utils/apiError';

export default function Register() {
  const navigate = useNavigate();
  const { register } = useAuthStore();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name || !email || !password || !confirmPassword) {
      toast.error('Please fill in all fields');
      return;
    }
    if (password !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }
    if (password.length < 8) {
      toast.error('Password must be at least 8 characters');
      return;
    }
    setLoading(true);
    try {
      await register(name, email, password);
      toast.success('Account created successfully!');
      navigate('/dashboard');
    } catch (err) {
      toast.error(apiError(err, 'Registration failed'));
    } finally {
      setLoading(false);
    }
  };

  const inputClass = 'w-full px-4 py-2.5 bg-surface border border-border rounded-xl text-white placeholder-muted text-sm font-sans outline-none focus:ring-2 focus:ring-accent/50 focus:border-accent/50 transition-all';

  return (
    <div className="min-h-screen flex bg-base">
      <AuthPanel
        kicker="Start free"
        title={<>Any subject. <br />A real course <em className="italic text-signal">by tonight.</em></>}
        sub="Create your free account. No credit card required."
        points={['10 free courses','PDF export','Certificates','AI quizzes','AI tutor','23 languages']}
      />

      {/* Right side — register form */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-8 bg-base">
        <div className="w-full max-w-sm">
          {/* Mobile logo */}
          <div className="lg:hidden flex items-center gap-2 mb-8 justify-center">
            <BookMark className="h-5 w-6" />
            <span className="font-serif text-2xl text-white">Coursbit</span>
          </div>

          <div className="text-center lg:text-left mb-8">
            <h1 className="mb-2 font-serif text-[34px] font-medium leading-tight text-white">Create your account</h1>
            <p className="text-prose text-sm">
              Start generating courses with AI for free
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-prose mb-1.5 font-sans">
                Full Name
              </label>
              <input
                id="name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={inputClass}
                placeholder="John Doe"
                required
              />
            </div>

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-prose mb-1.5 font-sans">
                Email
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputClass}
                placeholder="you@example.com"
                required
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-prose mb-1.5 font-sans">
                Password
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={inputClass}
                placeholder="Minimum 8 characters"
                required
                minLength={8}
              />
            </div>

            <div>
              <label htmlFor="confirmPassword" className="block text-sm font-medium text-prose mb-1.5 font-sans">
                Confirm Password
              </label>
              <input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className={inputClass}
                placeholder="Repeat your password"
                required
                minLength={8}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-accent text-white font-sans font-semibold text-sm rounded-xl hover:bg-accent-glow transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_0_20px_rgba(255,90,31,0.25)] hover:shadow-[0_0_28px_rgba(255,90,31,0.4)]"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Creating account...
                </span>
              ) : (
                'Create Account'
              )}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-muted font-sans">
            Already have an account?{' '}
            <Link
              to="/login"
              className="text-accent hover:text-accent-glow font-medium transition-colors"
            >
              Sign in
            </Link>
          </p>

          <p className="mt-8 text-center text-[11px] text-muted/60 font-sans">
            By creating an account, you agree to our{' '}
            <Link to="/terms" className="underline hover:text-prose transition-colors">Terms</Link>
            {' '}and{' '}
            <Link to="/privacy" className="underline hover:text-prose transition-colors">Privacy Policy</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
