import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { signOut, useSession } from "next-auth/react"
import { useRouter } from "next/router"
import { useState, useEffect } from "react"
import Image from "next/image"
import Head from "next/head"

export default function Home() {
  const { data: session } = useSession()
  const router = useRouter()
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [showActiveOnly, setShowActiveOnly] = useState(false)
  const [selectedTag, setSelectedTag] = useState('All')

  // Extract unique tags/categories
  const categories = ['All', ...new Set(products.map(p => p.category_name).filter(Boolean))]

  useEffect(() => {
    if (session) {
      fetch('/api/products')
        .then(res => res.json())
        .then(data => {
          setProducts(data)
          setLoading(false)
        })
    }
  }, [session])

  const toggleProduct = async (id, currentStatus) => {
    // Optimistic update
    setProducts(products.map(p => 
      p.id === id ? { ...p, enabled: !currentStatus } : p
    ))

    try {
      await fetch('/api/products', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, updates: { enabled: !currentStatus } }),
      })
    } catch (error) {
      console.error('Failed to update product', error)
      // Revert on error
      setProducts(products.map(p => 
        p.id === id ? { ...p, enabled: currentStatus } : p
      ))
    }
  }

  const handleImageUpload = async (id, file, isAddon = false) => {
    if (!file) return

    const formData = new FormData()
    formData.append('file', file)
    formData.append('productId', id)
    formData.append('isAddon', isAddon)

    try {
      const res = await fetch('/api/products/upload', {
        method: 'POST',
        body: formData,
      })
      const data = await res.json()
      
      if (data.url) {
        setProducts(products.map(p => {
          if (p.id === id) {
             if (isAddon) {
               return { ...p, images: [...(p.images || []), data.url] }
             } else {
               return { ...p, image: data.url }
             }
          }
          return p
        }))
      }
    } catch (error) {
      console.error('Upload failed', error)
    }
  }

  if (!session) {
    if (typeof window !== 'undefined') {
      router.push('/auth/signin')
    }
    return null
  }

  return (
    <div className="min-h-screen bg-white text-black font-sans">
      <Head>
        <title>Sayfani Admin</title>
      </Head>
      <nav className="border-b border-gray-100 py-4 px-8 flex justify-between items-center sticky top-0 bg-white z-10">
        <h1 className="text-xl font-bold tracking-tight">SAYFANI ADMIN</h1>
        <div className="flex items-center gap-4">
          <button 
            onClick={() => signOut()}
            className="text-sm uppercase tracking-wider hover:text-gray-600 transition-colors"
          >
            Logout
          </button>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-8 py-12">
        <div className="mb-12">
          <h2 className="text-4xl font-light mb-2">Products</h2>
          <p className="text-gray-400 font-light mb-8">Manage your inventory visibility and imagery.</p>
          
          <div className="flex flex-col gap-4">
             <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide flex-wrap">
              <button
                onClick={() => setShowActiveOnly(!showActiveOnly)}
                className={`px-3 py-1.5 text-[10px] uppercase tracking-wider border transition-colors whitespace-nowrap flex-shrink-0 ${
                  showActiveOnly 
                    ? 'bg-black text-white border-black' 
                    : 'bg-white text-gray-500 border-gray-200 hover:border-black hover:text-black'
                }`}
              >
                {showActiveOnly ? 'Showing Active' : 'Show All'}
              </button>
              <div className="w-px bg-gray-200 mx-2 h-6 self-center"></div>
              {categories.map(cat => (
                <button
                  key={cat}
                  onClick={() => setSelectedTag(cat)}
                  className={`px-3 py-1.5 text-[10px] uppercase tracking-wider border transition-colors whitespace-nowrap flex-shrink-0 ${
                    selectedTag === cat
                      ? 'bg-black text-white border-black' 
                      : 'bg-white text-gray-500 border-gray-200 hover:border-black hover:text-black'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-20 text-gray-400">Loading products...</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {products
              .filter(p => !showActiveOnly || p.enabled)
              .filter(p => selectedTag === 'All' || p.category_name === selectedTag)
              .map((product) => (
              <div key={product.id} className="group relative border border-gray-100 hover:border-black transition-colors duration-300 p-6 flex flex-col h-full">
                {/* Header: Name and Toggle */}
                <div className="flex justify-between items-start mb-6">
                  <div className="flex-1 pr-4">
                    <h3 className="font-bold text-lg">{product.name}</h3>
                    <div className="flex flex-col gap-1 mt-1">
                      <p className="text-sm text-gray-500 font-mono">
                        {new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(product.price / 100)}
                      </p>
                      
                      {/* Modifier Groups */}
                      {product.modifierGroups?.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {product.modifierGroups.map((group, idx) => (
                             <span key={idx} className="text-[9px] uppercase tracking-wider text-gray-500 bg-gray-50 px-1.5 py-0.5 rounded">
                               {group.name}
                             </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() => toggleProduct(product.id, product.enabled)}
                    className={`w-12 h-6 rounded-full transition-colors duration-300 relative flex-shrink-0 ${
                      product.enabled ? 'bg-black' : 'bg-gray-200'
                    }`}
                  >
                    <span 
                      className={`absolute top-1 left-1 bg-white w-4 h-4 rounded-full transition-transform duration-300 ${
                        product.enabled ? 'translate-x-6' : ''
                      }`}
                    />
                  </button>
                </div>

                {/* Main Image */}
                <div className="aspect-square bg-gray-50 mb-6 relative overflow-hidden group-hover:bg-gray-100 transition-colors">
                  {product.image ? (
                    <Image 
                      src={product.image} 
                      alt={product.name} 
                      fill 
                      className="object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-300 text-xs uppercase tracking-widest">
                      No Image
                    </div>
                  )}
                  
                  {/* Upload Overlay */}
                  <label className="absolute inset-0 flex items-center justify-center bg-black/0 group-hover:bg-black/5 transition-colors cursor-pointer opacity-0 group-hover:opacity-100">
                    <span className="bg-white px-4 py-2 text-xs uppercase font-bold shadow-sm">
                      {product.image ? 'Change Main' : 'Upload Main'}
                    </span>
                    <input 
                      type="file" 
                      className="hidden" 
                      accept="image/*"
                      onChange={(e) => handleImageUpload(product.id, e.target.files[0])}
                    />
                  </label>
                </div>

                {/* Side Images */}
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-xs uppercase tracking-wider text-gray-400">Side Images</span>
                    <label className="cursor-pointer text-xs hover:underline">
                      + Add
                      <input 
                        type="file" 
                        className="hidden" 
                        accept="image/*"
                        onChange={(e) => handleImageUpload(product.id, e.target.files[0], true)}
                      />
                    </label>
                  </div>
                  
                  <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
                    {product.images?.map((img, idx) => (
                      <div key={idx} className="w-16 h-16 relative flex-shrink-0 bg-gray-50 border border-gray-100">
                        <Image 
                          src={img} 
                          alt="" 
                          fill 
                          className="object-cover"
                        />
                      </div>
                    ))}
                    {(!product.images || product.images.length === 0) && (
                      <span className="text-xs text-gray-300 italic py-2">None added</span>
                    )}
                  </div>
                </div>

                {/* Footer Info */}
                <div className="mt-6 pt-4 border-t border-gray-50 flex justify-between text-[10px] text-gray-400 uppercase tracking-widest">
                  <span>ID: {product.id}</span>
                  <span>{product.stockCount || 0} in stock</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}

export async function getServerSideProps(context) {
  const session = await getServerSession(context.req, context.res, authOptions)

  if (!session) {
    return {
      redirect: {
        destination: '/auth/signin',
        permanent: false,
      },
    }
  }

  // Pass session to component, data will be fetched client-side to keep it fresh
  // or we could fetch here but client-side is easier for now with the list
  return {
    props: {
      session: JSON.parse(JSON.stringify(session)),
    },
  }
}
