import { signIn } from "next-auth/react"
import { useState } from "react"
import { useRouter } from "next/router"
import Head from "next/head"

export default function SignIn() {
  const router = useRouter()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    
    const result = await signIn('credentials', {
      redirect: false,
      username,
      password,
    })

    if (result.error) {
      setError('Invalid credentials')
    } else {
      router.push('/')
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-white">
      <Head>
        <title>Login - Sayfani Admin</title>
      </Head>
      <div className="w-full max-w-sm p-6">
        <h2 className="text-2xl font-bold text-center mb-8 text-black">Login</h2>
        
        {error && (
          <div className="bg-red-50 text-red-500 text-sm p-3 rounded mb-6 text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-black mb-1" htmlFor="username">
              Username
            </label>
            <input
              id="username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded focus:outline-none focus:border-black text-black transition-colors"
              required
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-black mb-1" htmlFor="password">
              Password
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded focus:outline-none focus:border-black text-black transition-colors"
              required
            />
          </div>

          <button
            type="submit"
            className="w-full bg-black text-white font-medium py-2 rounded hover:bg-gray-800 transition-colors mt-2"
          >
            Sign In
          </button>
        </form>
      </div>
    </div>
  )
}
